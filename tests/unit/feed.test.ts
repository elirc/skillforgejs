import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  user: { findUniqueOrThrow: vi.fn() },
  lesson: { findFirst: vi.fn() },
  problem: { findMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
import { getNextLesson, getRecommendedProblem, getTrackProgress } from "@/server/feed";

function course(id: string, extra = {}) {
  return { id, slug: id, title: id, language: "javascript", difficulty: "BEGINNER", topicTags: "[]", prerequisites: "[]", order: 1, total: BigInt(4), completed: BigInt(0), ...extra };
}

beforeEach(() => {
  vi.resetAllMocks();
  db.user.findUniqueOrThrow.mockResolvedValue({ experience: "beginner", focusTags: "[]" });
  db.lesson.findFirst.mockResolvedValue({ id: "next", title: "Next lesson", estimatedMinutes: 5, module: { title: "Next module" } });
});

describe("bounded learning feed", () => {
  it("keeps prerequisite tracks locked until their active lessons are complete", async () => {
    db.$queryRaw.mockResolvedValue([
      course("advanced", { order: 0, prerequisites: '["foundation"]' }),
      course("foundation", { completed: BigInt(3) }),
    ]);
    expect((await getNextLesson("local", "fundamentals"))?.courseSlug).toBe("foundation");
    db.$queryRaw.mockResolvedValue([
      course("advanced", { order: 0, prerequisites: '["foundation"]' }),
      course("foundation", { completed: BigInt(4) }),
    ]);
    expect((await getNextLesson("local", "fundamentals"))?.courseSlug).toBe("advanced");
    expect(db.lesson.findFirst).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { archived: false, module: { courseId: "advanced", archived: false }, completions: { none: { userId: "local" } } },
      orderBy: [{ module: { order: "asc" } }, { order: "asc" }],
    }));
  });

  it("preserves focus weighting and the beginner difficulty penalty", async () => {
    db.user.findUniqueOrThrow.mockResolvedValue({ experience: "beginner", focusTags: '["arrays","iteration"]' });
    db.$queryRaw.mockResolvedValue([
      course("advanced-focus", { difficulty: "ADVANCED", topicTags: '["arrays","iteration"]' }),
      course("foundation"),
      course("typescript-focus", { language: "typescript", topicTags: '["arrays","iteration"]' }),
    ]);
    expect((await getNextLesson("local", "fundamentals"))?.courseSlug).toBe("typescript-focus");
  });

  it("does not fetch a lesson when every available course is complete", async () => {
    db.$queryRaw.mockResolvedValue([course("complete", { total: BigInt(8), completed: BigInt(8) }), course("empty", { total: BigInt(0) })]);
    expect(await getNextLesson("local", "fundamentals")).toBeNull();
    expect(db.lesson.findFirst).not.toHaveBeenCalled();
  });

  it("converts SQLite counts and orders started tracks first, including empty tracks", async () => {
    db.$queryRaw.mockResolvedValue([
      course("empty", { total: BigInt(0) }),
      course("started", { language: "sql", total: BigInt(8), completed: BigInt(3) }),
      course("javascript"),
    ]);
    const tracks = await getTrackProgress("local", "fundamentals");
    expect(tracks.map(track => track.slug)).toEqual(["started", "empty", "javascript"]);
    expect(tracks[0]).toMatchObject({ total: 8, completed: 3, pct: 38, started: true });
    expect(tracks[1]).toMatchObject({ total: 0, completed: 0, pct: 0, started: false });
  });

  it("keeps recommendation weighting while querying only unsolved summaries", async () => {
    db.problem.findMany.mockResolvedValue([
      { slug: "easy", title: "Easy", language: "javascript", difficulty: "EASY", conceptTags: "[]" },
      { slug: "target", title: "Target", language: "javascript", difficulty: "EASY", conceptTags: '["arrays"]' },
      { slug: "hard", title: "Hard", language: "javascript", difficulty: "HARD", conceptTags: '["arrays"]' },
    ]);
    expect(await getRecommendedProblem("local", ["arrays"], "fundamentals")).toMatchObject({ slug: "target", targetsWeakness: true });
    expect(db.problem.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { archived: false, submissions: { none: { userId: "local", passed: true } } },
      select: { slug: true, title: true, difficulty: true, language: true, conceptTags: true },
    }));
  });
});
