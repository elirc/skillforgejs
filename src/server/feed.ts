import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { parseTags, type Goal } from "@/lib/enums";
import { getCurrentUser, type LocalProfile } from "@/server/user";
import { getWeakConcepts } from "@/server/mastery";

// Re-exported so existing callers (the dashboard) keep importing it from here.
export { getWeakConcepts };

/**
 * Which languages the learner sees first, by stated goal. The C# / SQL track is
 * the point of this build, so it leads for everything except a deliberate
 * fundamentals detour.
 */
const languagePriority: Record<Goal, string[]> = {
  "crud-dev": ["csharp", "sql", "web", "javascript", "typescript", "react", "python"],
  interview: ["csharp", "sql", "typescript", "javascript", "web", "react", "python"],
  fundamentals: ["javascript", "typescript", "web", "react", "csharp", "sql", "python"],
};

function rankLanguage(goal: Goal, language: string) {
  const index = languagePriority[goal].indexOf(language);
  return index === -1 ? languagePriority[goal].length : index;
}

export interface NextUpItem {
  kind: "review" | "lesson" | "problem" | "onboarding";
  title: string;
  subtitle: string;
  href: string;
  cta: string;
  /** Higher sorts first. */
  weight: number;
  badge?: string;
}

interface CourseLearningSummary {
  id: string;
  slug: string;
  title: string;
  language: string;
  difficulty: string;
  topicTags: string;
  prerequisites: string;
  order: number;
  total: number;
  completed: number;
}

// One small row per course, shared by the dashboard's progress and next-up
// sections for this render. Lesson bodies and check payloads never leave SQLite.
const getCourseLearningSummaries = cache(async (userId: string): Promise<CourseLearningSummary[]> => {
  const rows = await prisma.$queryRaw<Array<Omit<CourseLearningSummary, "total" | "completed"> & { total: bigint; completed: bigint }>>`
    SELECT c.id, c.slug, c.title, c.language, c.difficulty, c.topicTags,
      c.prerequisites, c."order", COUNT(l.id) AS total, COUNT(lc.id) AS completed
    FROM Course c
    LEFT JOIN Module m ON m.courseId = c.id AND m.archived = false
    LEFT JOIN Lesson l ON l.moduleId = m.id AND l.archived = false
    LEFT JOIN LessonCompletion lc ON lc.lessonId = l.id AND lc.userId = ${userId}
    WHERE c.archived = false
    GROUP BY c.id
    ORDER BY c."order" ASC
  `;
  return rows.map(row => ({ ...row, total: Number(row.total), completed: Number(row.completed) }));
});

/** The next unfinished lesson, respecting prerequisites and curriculum order. */
export async function getNextLesson(userId: string, goal: Goal) {
  const [learner, courses] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { focusTags: true, experience: true } }),
    getCourseLearningSummaries(userId),
  ]);
  const focus = parseTags(learner.focusTags);
  const completedCourses = new Set(courses.filter(course => course.total === course.completed).map(course => course.slug));
  const score = (course: CourseLearningSummary) => (learner.experience === "beginner" && course.difficulty !== "BEGINNER" ? 100 : 0) + rankLanguage(goal, course.language) * 10 - parseTags(course.topicTags).filter(tag => focus.includes(tag)).length * 12;
  const course = courses
    .filter(course => course.completed < course.total && parseTags(course.prerequisites).every(slug => completedCourses.has(slug)))
    .sort((a, b) => score(a) - score(b) || a.order - b.order)[0];
  if (!course) return null;

  const lesson = await prisma.lesson.findFirst({
    where: { archived: false, module: { courseId: course.id, archived: false }, completions: { none: { userId } } },
    orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
    select: { id: true, title: true, estimatedMinutes: true, module: { select: { title: true } } },
  });
  if (!lesson) return null;
  return {
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    moduleTitle: lesson.module.title,
    courseSlug: course.slug,
    courseTitle: course.title,
    language: course.language,
    estimatedMinutes: lesson.estimatedMinutes,
  };
}

/** An unsolved problem, biased toward the learner's weakest concept tags. */
export async function getRecommendedProblem(userId: string, weakTags: string[], goal: Goal) {
  const [learner, unsolved] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { focusTags: true, experience: true } }),
    prisma.problem.findMany({
      where: { archived: false, submissions: { none: { userId, passed: true } } },
      orderBy: [{ difficulty: "asc" }, { order: "asc" }],
      select: { slug: true, title: true, difficulty: true, language: true, conceptTags: true },
    }),
  ]);
  const focus = parseTags(learner.focusTags);
  if (unsolved.length === 0) return null;

  const scored = unsolved.map((problem) => {
    const tags = parseTags(problem.conceptTags);
    const tagHits = tags.filter((tag) => weakTags.includes(tag)).length;
    const focusHits = tags.filter(tag => focus.includes(tag)).length;
    const difficultyPenalty = learner.experience === "beginner" ? ({ EASY: 0, MEDIUM: 30, HARD: 60 }[problem.difficulty] ?? 0) : learner.experience === "junior" && problem.difficulty === "HARD" ? 15 : 0;
    return { problem, tags, score: tagHits * 10 + focusHits * 5 - rankLanguage(goal, problem.language) - difficultyPenalty };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  return {
    slug: best.problem.slug,
    title: best.problem.title,
    difficulty: best.problem.difficulty,
    language: best.problem.language,
    tags: best.tags,
    targetsWeakness: best.score >= 10,
  };
}

/** The dashboard's ranked "what should I do right now" list. */
export async function getNextUp(now = new Date(), profile?: LocalProfile): Promise<NextUpItem[]> {
  const user = profile ?? await getCurrentUser();
  const items: NextUpItem[] = [];

  if (!user.onboarded) {
    items.push({
      kind: "onboarding",
      title: "Set up your path",
      subtitle: "Two questions. They decide your track, your daily quests, and how hard the reviews push.",
      href: "/onboarding",
      cta: "Start",
      weight: 1000,
      badge: "1 min",
    });
  }

  const [dueCount, nextLesson, problem] = await Promise.all([
    prisma.reviewState.count({ where: { userId: user.id, dueAt: { lte: now }, knowledgeItem: { archived: false } } }),
    getNextLesson(user.id, user.goal),
    getWeakConcepts(user.id, 6, now).then(weak => getRecommendedProblem(user.id, weak.map(entry => entry.tag), user.goal)),
  ]);
  if (dueCount > 0) {
    items.push({
      kind: "review",
      title: `${dueCount} review ${dueCount === 1 ? "card" : "cards"} due`,
      subtitle: "Clear these first — they are the concepts closest to slipping.",
      href: "/reviews",
      cta: "Review",
      weight: 900 + Math.min(dueCount, 50),
      badge: `${dueCount} due`,
    });
  }

  if (nextLesson) {
    items.push({
      kind: "lesson",
      title: nextLesson.lessonTitle,
      subtitle: `${nextLesson.courseTitle} · ${nextLesson.moduleTitle}`,
      href: `/courses/${nextLesson.courseSlug}/lessons/${nextLesson.lessonId}`,
      cta: "Continue",
      weight: 800,
      badge: nextLesson.language,
    });
  }

  if (problem) {
    items.push({
      kind: "problem",
      title: problem.title,
      subtitle: problem.targetsWeakness
        ? `Picked because ${problem.tags.slice(0, 2).join(" and ")} is one of your weaker areas.`
        : `${problem.language} · warm up with a ${problem.difficulty.toLowerCase()} problem.`,
      href: `/problems/${problem.slug}`,
      cta: "Solve",
      weight: problem.targetsWeakness ? 850 : 700,
      badge: problem.difficulty,
    });
  }

  return items.sort((a, b) => b.weight - a.weight);
}

export interface TrackProgress {
  slug: string;
  title: string;
  language: string;
  difficulty: string;
  total: number;
  completed: number;
  pct: number;
  started: boolean;
}

/** Per-course completion, ordered by the learner's goal then by how far along they are. */
export async function getTrackProgress(userId: string, goal: Goal): Promise<TrackProgress[]> {
  const courses = await getCourseLearningSummaries(userId);
  return courses
    .map(course => ({
      slug: course.slug,
      title: course.title,
      language: course.language,
      difficulty: course.difficulty,
      total: course.total,
      completed: course.completed,
      pct: course.total === 0 ? 0 : Math.round((course.completed / course.total) * 100),
      started: course.completed > 0,
    }))
    .sort(
      (a, b) =>
        Number(b.started) - Number(a.started) ||
        rankLanguage(goal, a.language) - rankLanguage(goal, b.language) ||
        a.title.localeCompare(b.title),
    );
}
