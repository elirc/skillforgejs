import { createHash, randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import type { CourseSeed, ProblemSeed } from "../../src/lib/content-schema";

export function catalogVersion(courses: CourseSeed[], problems: ProblemSeed[]) {
  // Preserve the existing JSON hash format without allocating a string as large
  // as the entire catalog. One course or problem is serialized at a time.
  const hash = createHash("sha256").update('{"courses":[');
  courses.forEach((course, index) => { if (index) hash.update(","); hash.update(JSON.stringify(course)); });
  hash.update('],"problems":[');
  problems.forEach((problem, index) => { if (index) hash.update(","); hash.update(JSON.stringify(problem)); });
  return hash.update("]}").digest("hex").slice(0, 16);
}

type SqlValue = string | number | boolean | Date | null;
type ContentTable = "Course" | "Module" | "Lesson" | "KnowledgeItem" | "Problem";

/** Keep each statement below SQLite's conservative 999-parameter limit. */
async function upsertRows(tx: Prisma.TransactionClient, table: ContentTable, columns: string[], rows: Iterable<SqlValue[]>) {
  const batchSize = Math.floor(900 / (columns.length + 2));
  const timestamp = new Date();
  // Identifiers come exclusively from the fixed calls below; all authored values
  // are bound parameters, including JSON and text containing SQL punctuation.
  const names = [...columns, "createdAt", "updatedAt"];
  const insertColumns = Prisma.raw(names.map(column => `"${column}"`).join(", "));
  const updates = Prisma.raw([...columns.filter(column => column !== "id"), "updatedAt"].map(column => `"${column}" = excluded."${column}"`).join(", "));
  const writeBatch = async (batch: SqlValue[][]) => {
    const values = batch.map(row => Prisma.sql`(${Prisma.join([...row, timestamp, timestamp])})`);
    await tx.$executeRaw(Prisma.sql`INSERT INTO ${Prisma.raw(`"${table}"`)} (${insertColumns}) VALUES ${Prisma.join(values)} ON CONFLICT("id") DO UPDATE SET ${updates}`);
  };
  let batch: SqlValue[][] = [];
  for (const row of rows) {
    batch.push(row);
    if (batch.length === batchSize) {
      await writeBatch(batch);
      batch = [];
    }
  }
  if (batch.length) await writeBatch(batch);
}

function indexBy<T>(rows: T[], key: (row: T) => string | null) {
  return new Map(rows.flatMap(row => {
    const value = key(row);
    return value === null ? [] : [[value, row] as const];
  }));
}

/** Legacy rows have no authored identity; adoption consumes each match once. */
function legacyIndex<T extends { contentKey: string | null }>(rows: T[], key: (row: T) => string) {
  const result = new Map<string, T[]>();
  for (const row of rows) {
    if (row.contentKey) continue;
    const value = key(row);
    const matches = result.get(value) ?? [];
    matches.push(row);
    result.set(value, matches);
  }
  for (const matches of result.values()) matches.reverse();
  return result;
}

/** A matching source hash alone cannot detect accidentally archived/missing rows. */
export async function inspectInstalledCatalog(client: Pick<Prisma.TransactionClient, "appMetadata" | "$queryRaw">, courses: CourseSeed[], problems: ProblemSeed[], version = catalogVersion(courses, problems)) {
  const metadata = await client.appMetadata.findMany({ where: { key: { in: ["content-version", "backup-legacy-positions"] } } });
  const hasLegacySnapshot = metadata.some(row => row.key === "backup-legacy-positions");
  if (!hasLegacySnapshot || metadata.find(row => row.key === "content-version")?.value !== version) return { unchanged: false, hasLegacySnapshot };
  const [actual] = await client.$queryRaw<Array<{ courses: bigint; modules: bigint; lessons: bigint; items: bigint; problems: bigint; missingIdentities: bigint }>>(Prisma.sql`
    SELECT (SELECT COUNT(*) FROM "Course" WHERE "archived" = 0) AS courses,
      (SELECT COUNT(*) FROM "Module" WHERE "archived" = 0) AS modules,
      (SELECT COUNT(*) FROM "Lesson" WHERE "archived" = 0) AS lessons,
      (SELECT COUNT(*) FROM "KnowledgeItem" WHERE "archived" = 0) AS items,
      (SELECT COUNT(*) FROM "Problem" WHERE "archived" = 0) AS problems,
      ((SELECT COUNT(*) FROM "Module" WHERE "archived" = 0 AND "contentKey" IS NULL)
        + (SELECT COUNT(*) FROM "Lesson" WHERE "archived" = 0 AND "contentKey" IS NULL)
        + (SELECT COUNT(*) FROM "KnowledgeItem" WHERE "archived" = 0 AND "contentKey" IS NULL)) AS missingIdentities
  `);
  let modules = 0, lessons = 0, items = 0;
  for (const course of courses) {
    modules += course.modules.length;
    for (const courseModule of course.modules) {
      lessons += courseModule.lessons.length;
      for (const lesson of courseModule.lessons) items += lesson.knowledgeItems.length;
    }
  }
  const unchanged = Number(actual.courses) === courses.length && Number(actual.modules) === modules
    && Number(actual.lessons) === lessons && Number(actual.items) === items && Number(actual.problems) === problems.length
    && Number(actual.missingIdentities) === 0;
  return { unchanged, hasLegacySnapshot };
}

/** Reordering never changes identity; retired content retains all learner data. */
export async function syncContent(client: PrismaClient, courses: CourseSeed[], problems: ProblemSeed[]) {
  const keys = courses.flatMap(c => c.modules.flatMap(m => [m.id, ...m.lessons.flatMap(l => [l.id, ...l.knowledgeItems.map(k => k.id)])]));
  if (keys.some(key => !key) || new Set(keys).size !== keys.length) throw new Error("Every module, lesson and knowledge item needs a unique authored id. Run npm run content:ids.");
  if (new Set(courses.map(course => course.slug)).size !== courses.length || new Set(problems.map(problem => problem.slug)).size !== problems.length) throw new Error("Course and problem slugs must be unique.");
  const version = catalogVersion(courses, problems);
  const summary = { version, courses: courses.length, lessons: courses.reduce((sum, c) => sum + c.modules.reduce((n, m) => n + m.lessons.length, 0), 0), problems: problems.length };
  return client.$transaction(async tx => {
    const legacyKey = "backup-legacy-positions";
    const installed = await inspectInstalledCatalog(tx, courses, problems, version);
    if (installed.unchanged) return { ...summary, unchanged: true };

    // Identity matching does not need to deserialize old exercise payloads.
    const oldCourses = await tx.course.findMany({ select: { id: true, slug: true } });
    const oldModules = await tx.module.findMany({ select: { id: true, contentKey: true, courseId: true, title: true, order: true } });
    const oldLessons = await tx.lesson.findMany({ select: { id: true, contentKey: true, moduleId: true, title: true, order: true } });
    const oldItems = await tx.knowledgeItem.findMany({ select: { id: true, contentKey: true, lessonId: true, type: true, prompt: true, order: true } });
    const oldProblems = await tx.problem.findMany({ select: { id: true, slug: true } });
    const courseBySlug = indexBy(oldCourses, row => row.slug);
    const courseById = indexBy(oldCourses, row => row.id);
    const moduleById = indexBy(oldModules, row => row.id);
    const moduleByKey = indexBy(oldModules, row => row.contentKey);
    const lessonByKey = indexBy(oldLessons, row => row.contentKey);
    const itemByKey = indexBy(oldItems, row => row.contentKey);
    const problemBySlug = indexBy(oldProblems, row => row.slug);
    const legacyModules = legacyIndex(oldModules, row => JSON.stringify([row.courseId, row.title]));
    const legacyLessons = legacyIndex(oldLessons, row => JSON.stringify([row.moduleId, row.title]));
    const legacyItems = legacyIndex(oldItems, row => JSON.stringify([row.lessonId, row.type, row.prompt]));

    if (!installed.hasLegacySnapshot) {
      const lessonKeys: Record<string, string> = {};
      const itemKeys: Record<string, string> = {};
      const legacyLessonKeys = new Map<string, string>();
      for (const lesson of oldLessons) {
        const legacyModule = moduleById.get(lesson.moduleId);
        const course = legacyModule && courseById.get(legacyModule.courseId);
        if (!legacyModule || !course) continue;
        const key = `${course.slug}/${legacyModule.order}/${lesson.order}`;
        lessonKeys[key] = lesson.id;
        legacyLessonKeys.set(lesson.id, key);
      }
      for (const item of oldItems) {
        const key = legacyLessonKeys.get(item.lessonId);
        if (key) itemKeys[`${key}/${item.order}`] = item.id;
      }
      await tx.appMetadata.create({ data: { key: legacyKey, value: JSON.stringify({ lessons: lessonKeys, items: itemKeys }) } });
    }

    // Move old positions below the previous minimum in one statement per table.
    // Distinct rowids prevent collisions even when content changes its parent.
    for (const table of ["Module", "Lesson", "KnowledgeItem"] as const) {
      await tx.$executeRawUnsafe(`UPDATE "${table}" SET "order" = (SELECT COALESCE(MIN("order"), 0) - 1 FROM "${table}") - rowid, "archived" = 1`);
    }
    await tx.course.updateMany({ where: { archived: false }, data: { archived: true } });
    await tx.problem.updateMany({ where: { archived: false }, data: { archived: true } });

    const courseIds = new Map<string, string>();
    const moduleIds = new Map<string, string>();
    const lessonIds = new Map<string, string>();
    for (const course of courses) {
      const courseId = courseBySlug.get(course.slug)?.id ?? randomUUID();
      courseIds.set(course.slug, courseId);
      for (const courseModule of course.modules) {
        const previousModule = moduleByKey.get(courseModule.id!) ?? legacyModules.get(JSON.stringify([courseId, courseModule.title]))?.pop();
        const moduleId = previousModule?.id ?? randomUUID();
        moduleIds.set(courseModule.id!, moduleId);
        for (const lesson of courseModule.lessons) {
          const previousLesson = lessonByKey.get(lesson.id!) ?? legacyLessons.get(JSON.stringify([moduleId, lesson.title]))?.pop();
          const lessonId = previousLesson?.id ?? randomUUID();
          lessonIds.set(lesson.id!, lessonId);
        }
      }
    }
    // Serialize only the next SQL batch, not a second in-memory copy of every
    // content body. These passes also insert parents before their children.
    function* courseRows(): Generator<SqlValue[]> {
      for (const course of courses) yield [courseIds.get(course.slug)!, course.slug, course.title, course.description, course.language, JSON.stringify(course.topicTags), course.difficulty, course.order, JSON.stringify(course.outcomes), JSON.stringify(course.prerequisites), course.version, false];
    }
    function* moduleRows(): Generator<SqlValue[]> {
      for (const course of courses) for (const courseModule of course.modules) yield [moduleIds.get(courseModule.id!)!, courseModule.id!, courseIds.get(course.slug)!, courseModule.title, courseModule.order, false];
    }
    function* lessonRows(): Generator<SqlValue[]> {
      for (const course of courses) for (const courseModule of course.modules) for (const lesson of courseModule.lessons) yield [lessonIds.get(lesson.id!)!, lesson.id!, moduleIds.get(courseModule.id!)!, lesson.title, lesson.order, JSON.stringify(lesson.contentBlocks), lesson.estimatedMinutes, JSON.stringify(lesson.prerequisites), false];
    }
    function* itemRows(): Generator<SqlValue[]> {
      for (const course of courses) for (const courseModule of course.modules) for (const lesson of courseModule.lessons) {
        const lessonId = lessonIds.get(lesson.id!)!;
        for (const [order, item] of lesson.knowledgeItems.entries()) {
          const previousItem = itemByKey.get(item.id!) ?? legacyItems.get(JSON.stringify([lessonId, item.type, item.prompt]))?.pop();
          yield [previousItem?.id ?? randomUUID(), item.id!, lessonId, order, item.type, item.prompt, JSON.stringify(item.payload), JSON.stringify(item.conceptTags), false];
        }
      }
    }
    function* problemRows(): Generator<SqlValue[]> {
      for (const problem of problems) yield [problemBySlug.get(problem.slug)?.id ?? randomUUID(), problem.slug, problem.title, problem.prompt, JSON.stringify(problem.explanation), problem.language, problem.runtime, problem.difficulty, JSON.stringify(problem.conceptTags), problem.starterCode, problem.functionName, JSON.stringify(problem.tests), problem.referenceSolution, problem.order, false];
    }
    await upsertRows(tx, "Course", ["id", "slug", "title", "description", "language", "topicTags", "difficulty", "order", "outcomes", "prerequisites", "version", "archived"], courseRows());
    await upsertRows(tx, "Module", ["id", "contentKey", "courseId", "title", "order", "archived"], moduleRows());
    await upsertRows(tx, "Lesson", ["id", "contentKey", "moduleId", "title", "order", "contentBlocks", "estimatedMinutes", "prerequisites", "archived"], lessonRows());
    await upsertRows(tx, "KnowledgeItem", ["id", "contentKey", "lessonId", "order", "type", "prompt", "payload", "conceptTags", "archived"], itemRows());
    await upsertRows(tx, "Problem", ["id", "slug", "title", "prompt", "explanation", "language", "runtime", "difficulty", "conceptTags", "starterCode", "functionName", "tests", "referenceSolution", "order", "archived"], problemRows());

    // Retired legacy rows also receive a stable identity for progress backups.
    for (const table of ["Module", "Lesson", "KnowledgeItem"] as const) {
      await tx.$executeRawUnsafe(`UPDATE "${table}" SET "contentKey" = 'legacy_' || "id" WHERE "contentKey" IS NULL`);
    }
    await tx.appMetadata.upsert({ where: { key: "content-version" }, create: { key: "content-version", value: version }, update: { value: version } });
    return { ...summary, unchanged: false };
  }, { maxWait: 30_000, timeout: 300_000 });
}
