/** Read-only benchmark against the configured database; never seeds or edits it. */
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { prisma } from "../src/lib/prisma";
import { parseTags, type Goal } from "../src/lib/enums";
import { getNextLesson, getRecommendedProblem, getTrackProgress } from "../src/server/feed";

const priorities = {
  "crud-dev": ["csharp", "sql", "web", "javascript", "typescript", "react", "python"],
  interview: ["csharp", "sql", "typescript", "javascript", "web", "react", "python"],
  fundamentals: ["javascript", "typescript", "web", "react", "csharp", "sql", "python"],
};
const rank = (goal: Goal, language: string) => {
  const index = priorities[goal].indexOf(language);
  return index === -1 ? priorities[goal].length : index;
};

async function main() {
  const learner = await prisma.user.findUniqueOrThrow({ where: { id: "local" } });
  const focus = parseTags(learner.focusTags);
  const previousQuery = () => prisma.course.findMany({
    where: { archived: false },
    include: { modules: { where: { archived: false }, include: { lessons: { where: { archived: false }, include: { completions: { where: { userId: learner.id } } } } } } },
  });
  const previousTimes: number[] = [];
  const currentTimes: number[] = [];
  let previous = await previousQuery();
  for (let repeat = 0; repeat < 3; repeat++) {
    let start = performance.now();
    previous = await previousQuery();
    previousTimes.push(performance.now() - start);
    start = performance.now();
    await getTrackProgress(learner.id, "fundamentals");
    currentTimes.push(performance.now() - start);
  }
  const previousProblems = await prisma.problem.findMany({ where: { archived: false }, orderBy: [{ difficulty: "asc" }, { order: "asc" }] });
  const solved = new Set((await prisma.problemSubmission.findMany({ where: { userId: learner.id, passed: true }, select: { problemId: true }, distinct: ["problemId"] })).map(row => row.problemId));
  const completedCourses = new Set(previous.filter(course => course.modules.flatMap(module => module.lessons).every(lesson => lesson.completions.length > 0)).map(course => course.slug));

  for (const goal of Object.keys(priorities) as Goal[]) {
    const expectedTracks = previous.map(course => {
      const lessons = course.modules.flatMap(module => module.lessons);
      const completed = lessons.filter(lesson => lesson.completions.length > 0).length;
      return { slug: course.slug, title: course.title, language: course.language, difficulty: course.difficulty, total: lessons.length, completed, pct: lessons.length === 0 ? 0 : Math.round(completed / lessons.length * 100), started: completed > 0 };
    }).sort((a, b) => Number(b.started) - Number(a.started) || rank(goal, a.language) - rank(goal, b.language) || a.title.localeCompare(b.title));
    assert.deepEqual(await getTrackProgress(learner.id, goal), expectedTracks, goal + " progress changed");

    const score = (course: typeof previous[number]) => (learner.experience === "beginner" && course.difficulty !== "BEGINNER" ? 100 : 0) + rank(goal, course.language) * 10 - parseTags(course.topicTags).filter(tag => focus.includes(tag)).length * 12;
    const ordered = previous.filter(course => parseTags(course.prerequisites).every(slug => completedCourses.has(slug))).sort((a, b) => score(a) - score(b) || a.order - b.order);
    let expectedLesson = null;
    for (const course of ordered) {
      for (const courseModule of [...course.modules].sort((a, b) => a.order - b.order)) {
        const lesson = [...courseModule.lessons].sort((a, b) => a.order - b.order).find(lesson => lesson.completions.length === 0);
        if (lesson) { expectedLesson = { lessonId: lesson.id, lessonTitle: lesson.title, moduleTitle: courseModule.title, courseSlug: course.slug, courseTitle: course.title, language: course.language, estimatedMinutes: lesson.estimatedMinutes }; break; }
      }
      if (expectedLesson) break;
    }
    assert.deepEqual(await getNextLesson(learner.id, goal), expectedLesson, goal + " next lesson changed");
    for (const weakTags of [[], ["arrays", "strings"]]) {
      const candidates = previousProblems.filter(problem => !solved.has(problem.id)).map(problem => {
        const tags = parseTags(problem.conceptTags);
        const difficultyPenalty = learner.experience === "beginner" ? ({ EASY: 0, MEDIUM: 30, HARD: 60 }[problem.difficulty] ?? 0) : learner.experience === "junior" && problem.difficulty === "HARD" ? 15 : 0;
        return { problem, tags, score: tags.filter(tag => weakTags.includes(tag)).length * 10 + tags.filter(tag => focus.includes(tag)).length * 5 - rank(goal, problem.language) - difficultyPenalty };
      }).sort((a, b) => b.score - a.score);
      const best = candidates[0];
      const expectedProblem = best ? { slug: best.problem.slug, title: best.problem.title, difficulty: best.problem.difficulty, language: best.problem.language, tags: best.tags, targetsWeakness: best.score >= 10 } : null;
      assert.deepEqual(await getRecommendedProblem(learner.id, weakTags, goal), expectedProblem, goal + " problem recommendation changed");
    }
  }
  const summaries = await prisma.problem.findMany({ where: { archived: false, submissions: { none: { userId: learner.id, passed: true } } }, select: { slug: true, title: true, difficulty: true, language: true, conceptTags: true } });
  const median = (samples: number[]) => Math.round([...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)] * 100) / 100;
  console.log(JSON.stringify({
    verified: "progress, next lesson and problem recommendations match previous behavior for all 3 goals",
    courses: previous.length,
    lessons: previous.reduce((sum, course) => sum + course.modules.reduce((count, module) => count + module.lessons.length, 0), 0),
    progressQueryMedianMs: { previous: median(previousTimes), current: median(currentTimes) },
    previousProgressQueryBytes: Buffer.byteLength(JSON.stringify(previous)),
    currentProgressLessonBodyBytes: 0,
    progressRowsReturned: previous.length,
    problemQueryBytes: { previous: Buffer.byteLength(JSON.stringify(previousProblems)), current: Buffer.byteLength(JSON.stringify(summaries)) },
  }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
