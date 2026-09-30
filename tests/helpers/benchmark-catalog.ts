import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { prisma } from "../../src/lib/prisma";
import { getCatalogData, getCourseBySlug } from "../../src/features/catalog/queries";
import { parseTags } from "../../src/lib/enums";
import { getCurrentUser } from "../../src/server/user";
import { CATALOG_PAGE_SIZE, OUTLINE_PAGE_SIZE, type CatalogFilters } from "../../src/features/catalog/catalog-model";

async function legacyCatalog() {
  const user = await getCurrentUser();
  const [courses, completions] = await Promise.all([
    prisma.course.findMany({
      where: { archived: false },
      include: { modules: { where: { archived: false }, select: { lessons: { where: { archived: false }, select: { id: true, title: true, estimatedMinutes: true }, orderBy: { order: "asc" } } }, orderBy: { order: "asc" } } },
      orderBy: [{ order: "asc" }, { id: "asc" }],
    }),
    prisma.lessonCompletion.findMany({ where: { userId: user.id }, select: { lessonId: true } }),
  ]);
  return { courses: courses.map(course => ({ ...course, topicTags: parseTags(course.topicTags), outcomes: parseTags(course.outcomes), prerequisites: parseTags(course.prerequisites) })), completedLessonIds: completions.map(item => item.lessonId) };
}

async function main() {
  const legacy = await legacyCatalog();
  const current = await getCatalogData();
  const done = new Set(legacy.completedLessonIds);
  const baseline = legacy.courses.map(course => {
    const lessons = course.modules.flatMap(module => module.lessons);
    const completed = lessons.filter(lesson => done.has(lesson.id)).length;
    return { ...course, lessons, total: lessons.length, done: completed, minutes: lessons.reduce((sum, lesson) => sum + lesson.estimatedMinutes, 0), status: completed === 0 ? "not-started" : completed === lessons.length ? "completed" : "in-progress" };
  });
  assert.equal(current.overview.courses, baseline.length);
  assert.equal(current.overview.lessons, baseline.reduce((sum, course) => sum + course.total, 0));
  assert.ok(current.courses.length <= CATALOG_PAGE_SIZE);
  for (const course of current.courses) {
    const before = baseline.find(item => item.id === course.id)!;
    for (const field of ["total", "done", "minutes", "status"] as const) assert.equal(course[field], before[field]);
    assert.equal("modules" in course, false);
  }

  const filters: CatalogFilters[] = [
    { query: "Repair and Protect", collection: "workshops" },
    { query: "  rePAIR and PROTECT  ", language: "javascript" },
    { collection: "practice", page: "2" },
    { status: "in-progress" }, { tag: "arrays", sort: "shortest" },
    { collection: "foundations", sort: "title" },
    { collection: "fundamentals", sort: "title" }, { collection: "system-design", sort: "title" },
    { query: "definitely-missing-lesson-title" },
  ];
  for (const filter of filters) {
    const result = await getCatalogData(filter);
    const q = filter.query?.trim().toLowerCase() ?? "";
    const expected = baseline.filter(course => {
      const collection = course.slug.startsWith("practice-") || course.topicTags.includes("practice-variants") ? "practice"
        : course.topicTags.includes("workshops") ? "workshops"
        : course.topicTags.includes("system-design") ? "system-design"
        : course.topicTags.includes("fundamentals-deep-dive") ? "fundamentals" : "foundations";
      return (!q || [course.title, course.description, ...course.topicTags, ...course.outcomes, ...course.lessons.map(lesson => lesson.title)].join(" ").toLowerCase().includes(q)) &&
        (!filter.collection || filter.collection === collection) &&
        (!filter.language || filter.language === course.language) &&
        (!filter.status || filter.status === course.status) &&
        (!filter.tag || course.topicTags.includes(filter.tag));
    });
    if (filter.sort === "title") expected.sort((a, b) => a.title.localeCompare(b.title));
    if (filter.sort === "shortest") expected.sort((a, b) => a.minutes - b.minutes);
    assert.equal(result.results.courses, expected.length);
    assert.deepEqual(result.courses.map(course => course.id), expected.slice((result.results.page - 1) * CATALOG_PAGE_SIZE, result.results.page * CATALOG_PAGE_SIZE).map(course => course.id));
    assert.ok(result.courses.every(course => course.matches.length <= 2));
    for (const course of result.courses) {
      assert.ok(course.matches.every(lesson => lesson.title.toLowerCase().includes(q)));
    }
  }

  const large = baseline.find(course => course.total > OUTLINE_PAGE_SIZE)!;
  if (large) {
    const outline = await getCourseBySlug(large.slug, { page: "2" });
    assert.ok(outline);
    assert.equal(outline.total, large.total);
    assert.equal(outline.done, large.done);
    assert.equal(outline.minutes, large.minutes);
    assert.deepEqual(outline.modules.flatMap(module => module.lessons).map(lesson => lesson.id), large.lessons.slice(OUTLINE_PAGE_SIZE, 2 * OUTLINE_PAGE_SIZE).map(lesson => lesson.id));
    const absent = await getCourseBySlug(large.slug, { query: "definitely-missing-lesson-title" });
    assert.equal(absent?.matched, 0);
    assert.deepEqual(absent?.modules, []);
    const unfinished = await getCourseBySlug(large.slug, { unfinished: true });
    assert.equal(unfinished?.matched, large.total - large.done);
  }

  const beforeMs: number[] = [], afterMs: number[] = [];
  for (let i = 0; i < 5; i++) {
    let start = performance.now(); await legacyCatalog(); beforeMs.push(performance.now() - start);
    start = performance.now(); await getCatalogData(); afterMs.push(performance.now() - start);
  }
  const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const beforeBytes = Buffer.byteLength(JSON.stringify(legacy));
  const afterBytes = Buffer.byteLength(JSON.stringify(current));
  console.log(JSON.stringify({
    validated: { catalogCases: filters.length + 1, outlinePagination: Boolean(large), courses: current.overview.courses, lessons: current.overview.lessons },
    serializedCatalogBytes: { before: beforeBytes, after: afterBytes, reductionPercent: Math.round((1 - afterBytes / beforeBytes) * 1000) / 10 },
    warmQueryMedianMs: { before: Math.round(median(beforeMs) * 10) / 10, after: Math.round(median(afterMs) * 10) / 10 },
    bounds: { cards: CATALOG_PAGE_SIZE, matchesPerCard: 2, outlineLessons: OUTLINE_PAGE_SIZE },
  }, null, 2));
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
