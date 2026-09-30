import { cache } from "react";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseTags, type Difficulty } from "@/lib/enums";
import { getCurrentUser } from "@/server/user";
import { CATALOG_PAGE_SIZE, OUTLINE_PAGE_SIZE, filterCourses, pageNumber, progressStatus, type CatalogCourse, type CatalogData, type CatalogFilters } from "./catalog-model";

function decodeCourse<T extends { topicTags: string; outcomes: string; prerequisites: string; difficulty: string }>(course: T) {
  return { ...course, topicTags: parseTags(course.topicTags), outcomes: parseTags(course.outcomes), prerequisites: parseTags(course.prerequisites), difficulty: course.difficulty as Difficulty };
}

type CourseRow = {
  id: string; slug: string; title: string; description: string; language: string;
  topicTags: string; outcomes: string; difficulty: string;
  total: bigint; done: bigint; minutes: bigint;
};

/** SQLite does the counting; no lesson arrays or content payloads enter the catalog. */
export async function getCatalogData(filters: CatalogFilters = {}): Promise<CatalogData> {
  const user = await getCurrentUser();
  const query = filters.query?.trim().toLowerCase() ?? "";
  const [rows, matchedCourses] = await Promise.all([
    prisma.$queryRaw<CourseRow[]>(Prisma.sql`
      SELECT c.id, c.slug, c.title, c.description, c.language, c.topicTags, c.outcomes, c.difficulty,
        COUNT(l.id) AS total, COALESCE(SUM(l.estimatedMinutes), 0) AS minutes,
        COUNT(lc.id) AS done
      FROM Course c
      LEFT JOIN Module m ON m.courseId = c.id AND m.archived = 0
      LEFT JOIN Lesson l ON l.moduleId = m.id AND l.archived = 0
      LEFT JOIN LessonCompletion lc ON lc.lessonId = l.id AND lc.userId = ${user.id}
      WHERE c.archived = 0 GROUP BY c.id ORDER BY c."order", c.id
    `),
    query ? prisma.$queryRaw<{ courseId: string }[]>(Prisma.sql`
      SELECT DISTINCT m.courseId FROM Lesson l JOIN Module m ON m.id = l.moduleId
      WHERE l.archived = 0 AND m.archived = 0 AND INSTR(LOWER(l.title), ${query}) > 0
    `) : Promise.resolve([]),
  ]);
  const all: CatalogCourse[] = rows.map(row => ({
    ...row, topicTags: parseTags(row.topicTags), outcomes: parseTags(row.outcomes),
    total: Number(row.total), minutes: Number(row.minutes), done: Number(row.done),
    status: progressStatus(Number(row.done), Number(row.total)), matches: [],
  }));
  const filtered = filterCourses(all, filters, new Set(matchedCourses.map(row => row.courseId)));
  const pages = Math.max(1, Math.ceil(filtered.length / CATALOG_PAGE_SIZE));
  const page = pageNumber(filters.page, pages);
  const courses = filtered.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE);
  const startedCourses = all.filter(course => course.status === "in-progress");
  const [matches, started] = await Promise.all([
    query && courses.length ? prisma.$queryRaw<{ id: string; title: string; courseId: string }[]>(Prisma.sql`
      SELECT id, title, courseId FROM (
        SELECT l.id, l.title, m.courseId,
          ROW_NUMBER() OVER (PARTITION BY m.courseId ORDER BY m."order", l."order", l.id) AS position
        FROM Lesson l JOIN Module m ON m.id = l.moduleId
        WHERE l.archived = 0 AND m.archived = 0
          AND m.courseId IN (${Prisma.join(courses.map(course => course.id))})
          AND INSTR(LOWER(l.title), ${query}) > 0
      ) WHERE position <= 2
    `) : Promise.resolve([]),
    Promise.all(startedCourses.slice(0, 3).map(async course => ({
      ...course,
      next: await prisma.lesson.findFirst({
        where: { archived: false, module: { archived: false, courseId: course.id }, completions: { none: { userId: user.id } } },
        select: { id: true, title: true }, orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
      }) ?? undefined,
    }))),
  ]);
  for (const course of courses) course.matches = matches.filter(lesson => lesson.courseId === course.id).map(({ id, title }) => ({ id, title }));
  return {
    courses, started: started.filter(course => course.next), startedCount: startedCourses.length,
    languages: [...new Set(all.map(course => course.language))].sort(),
    tags: [...new Set(all.flatMap(course => course.topicTags))].sort(),
    overview: { courses: all.length, lessons: all.reduce((sum, course) => sum + course.total, 0), completed: all.reduce((sum, course) => sum + course.done, 0) },
    results: { courses: filtered.length, lessons: filtered.reduce((sum, course) => sum + course.total, 0), page, pages },
  };
}

export const getCourseMetadata = cache(async (slug: string) => prisma.course.findUnique({
  where: { slug, archived: false }, select: { title: true, description: true },
}));

export async function getCourseBySlug(slug: string, filters: { query?: string; unfinished?: boolean; page?: string } = {}) {
  const [user, course] = await Promise.all([getCurrentUser(), prisma.course.findUnique({ where: { slug, archived: false } })]);
  if (!course) return null;
  const active: Prisma.LessonWhereInput = { archived: false, module: { archived: false, courseId: course.id } };
  const query = filters.query?.trim() ?? "";
  const outlineQuery = Prisma.sql`
    FROM Lesson l JOIN Module m ON m.id = l.moduleId
    WHERE l.archived = 0 AND m.archived = 0 AND m.courseId = ${course.id}
      ${filters.unfinished ? Prisma.sql`AND NOT EXISTS (SELECT 1 FROM LessonCompletion lc WHERE lc.lessonId = l.id AND lc.userId = ${user.id})` : Prisma.empty}
      ${query ? Prisma.sql`AND (INSTR(LOWER(l.title), ${query.toLowerCase()}) > 0 OR INSTR(LOWER(m.title), ${query.toLowerCase()}) > 0)` : Prisma.empty}
  `;
  const [aggregate, done, modulesCount, matchCount, resume] = await Promise.all([
    prisma.lesson.aggregate({ where: active, _count: true, _sum: { estimatedMinutes: true } }),
    prisma.lesson.count({ where: { ...active, completions: { some: { userId: user.id } } } }),
    prisma.module.count({ where: { archived: false, courseId: course.id } }),
    prisma.$queryRaw<{ total: bigint }[]>(Prisma.sql`SELECT COUNT(l.id) AS total ${outlineQuery}`),
    prisma.lesson.findFirst({ where: { ...active, completions: { none: { userId: user.id } } }, select: { id: true }, orderBy: [{ module: { order: "asc" } }, { order: "asc" }] }),
  ]);
  const matched = Number(matchCount[0].total);
  const pages = Math.max(1, Math.ceil(matched / OUTLINE_PAGE_SIZE));
  const page = pageNumber(filters.page, pages);
  const lessons = await prisma.$queryRaw<{ id: string; title: string; estimatedMinutes: number; moduleId: string; checks: bigint; completed: bigint }[]>(Prisma.sql`
    SELECT l.id, l.title, l.estimatedMinutes, l.moduleId,
      (SELECT COUNT(*) FROM KnowledgeItem ki WHERE ki.lessonId = l.id AND ki.archived = 0) AS checks,
      EXISTS (SELECT 1 FROM LessonCompletion lc WHERE lc.lessonId = l.id AND lc.userId = ${user.id}) AS completed
    ${outlineQuery}
    ORDER BY m."order", l."order" LIMIT ${OUTLINE_PAGE_SIZE} OFFSET ${(page - 1) * OUTLINE_PAGE_SIZE}
  `);
  const modules = await prisma.module.findMany({
    where: { id: { in: [...new Set(lessons.map(lesson => lesson.moduleId))] } }, orderBy: { order: "asc" },
    select: { id: true, title: true, _count: { select: { lessons: { where: { archived: false } } } } },
  });
  const first = resume ?? await prisma.lesson.findFirst({ where: active, select: { id: true }, orderBy: [{ module: { order: "asc" } }, { order: "asc" }] });
  return {
    ...decodeCourse(course), total: aggregate._count, done, minutes: aggregate._sum.estimatedMinutes ?? 0,
    modulesCount, resume: first, matched, page, pages,
    modules: modules.map(module => ({ id: module.id, title: module.title, total: module._count.lessons,
      lessons: lessons.filter(lesson => lesson.moduleId === module.id).map(lesson => ({ id: lesson.id, title: lesson.title, estimatedMinutes: lesson.estimatedMinutes, completed: Number(lesson.completed) > 0, checks: Number(lesson.checks) })),
    })),
  };
}
