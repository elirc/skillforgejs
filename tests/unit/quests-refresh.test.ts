import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@prisma/client";
import { dayKey, questsForDay, type QuestTemplate } from "@/lib/gamification";
import type { Experience, Goal } from "@/lib/enums";

// Every test supplies a client; accessing the global database would fail.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { ensureTodaysQuests } from "@/server/quests";

const now = new Date("2026-09-29T12:00:00.000Z");
const userId = "quest-learner";
type Metadata = Pick<QuestTemplate, "title" | "target" | "xpReward">;
type Row = Metadata & { id: string; userId: string; day: string; key: string; progress: number; completedAt: Date | null };
type Profile = { goal: Goal; experience: Experience; progress: { dailyXpGoal: number } };
const defaultProfile: Profile = { goal: "crud-dev", experience: "beginner", progress: { dailyXpGoal: 60 } };

function row(template: QuestTemplate, day = dayKey(now)): Row {
  return { id: day + ":" + template.key, userId, day, key: template.key, title: template.title, target: template.target, xpReward: template.xpReward, progress: 0, completedAt: null };
}
function board(profile = defaultProfile, day = dayKey(now)) {
  return questsForDay(profile.goal, profile.experience, profile.progress.dailyXpGoal).map(template => row(template, day));
}
function fixture(initial: Row[], profile = defaultProfile) {
  const state = { rows: initial.map(value => ({ ...value })) };
  const db = {
    user: { findUniqueOrThrow: vi.fn(async () => profile) },
    quest: {
      findMany: vi.fn(async ({ where }: { where: { userId: string; day: string } }) => state.rows.filter(value => value.userId === where.userId && value.day === where.day).map(value => ({ ...value }))),
      findFirst: vi.fn(async ({ where }: { where: { userId: string; day: { lt: string } } }) => {
        const value = state.rows.find(value => value.userId === where.userId && value.day < where.day.lt);
        return value ? { id: value.id } : null;
      }),
      upsert: vi.fn(async (args: {
        where: { userId_day_key: { userId: string; day: string; key: string } };
        update: Metadata;
        create: Metadata & { userId: string; day: string; key: string };
      }) => {
        const key = args.where.userId_day_key;
        let value = state.rows.find(value => value.userId === key.userId && value.day === key.day && value.key === key.key);
        if (value) Object.assign(value, args.update);
        else {
          value = { ...args.create, id: key.day + ":" + key.key, progress: 0, completedAt: null };
          state.rows.push(value);
        }
        return { ...value };
      }),
      deleteMany: vi.fn(async ({ where }: { where: { userId: string; day: { lt: string } } }) => {
        const length = state.rows.length;
        state.rows = state.rows.filter(value => value.userId !== where.userId || value.day >= where.day.lt);
        return { count: length - state.rows.length };
      }),
    },
  };
  return { db, state, client: db as unknown as Prisma.TransactionClient };
}

describe("read-only daily quest refresh", () => {
  it("does not write or reread an unchanged board", async () => {
    const rows = board();
    rows[0].progress = rows[0].target;
    rows[0].completedAt = now;
    rows[2].progress = 1;
    const { db, client } = fixture(rows);
    const result = await ensureTodaysQuests(userId, now, client);
    expect(db.quest.upsert).not.toHaveBeenCalled();
    expect(db.quest.deleteMany).not.toHaveBeenCalled();
    expect(db.quest.findMany).toHaveBeenCalledTimes(1);
    expect(result.map(value => value.key)).toEqual([...rows.map(value => value.key)].sort());
    expect(result.find(value => value.key === "daily-xp")).toMatchObject({ progress: 60, completed: true });
    expect(result.find(value => value.key === "build-something")).toMatchObject({ progress: 1, completed: false });
  });

  it("updates changed profile templates without resetting progress or completed history", async () => {
    const rows = board();
    rows.find(value => value.key === "clear-reviews")!.progress = 5;
    rows.find(value => value.key === "clear-reviews")!.completedAt = now;
    rows.find(value => value.key === "daily-xp")!.progress = 37;
    const profile: Profile = { goal: "crud-dev", experience: "junior", progress: { dailyXpGoal: 120 } };
    const { db, client, state } = fixture(rows, profile);
    const result = await ensureTodaysQuests(userId, now, client);
    expect(db.quest.upsert.mock.calls.map(([args]) => args.where.userId_day_key.key).sort()).toEqual(["clear-reviews", "daily-xp"]);
    expect(result.find(value => value.key === "clear-reviews")).toMatchObject({ title: "Clear 10 review cards", target: 10, progress: 5, completed: true });
    expect(result.find(value => value.key === "daily-xp")).toMatchObject({ title: "Earn 120 XP today", target: 120, progress: 37, completed: false });
    expect(state.rows.find(value => value.key === "clear-reviews")!.completedAt).toEqual(now);
    for (const [args] of db.quest.upsert.mock.calls) {
      expect(Object.keys(args.update).sort()).toEqual(["target", "title", "xpReward"]);
    }
    expect(db.quest.deleteMany).not.toHaveBeenCalled();
  });

  it("repairs only a missing template on a partially populated board", async () => {
    const rows = board().filter(value => value.key !== "hands-on");
    rows[0].progress = 12;
    const { db, client } = fixture(rows);
    const result = await ensureTodaysQuests(userId, now, client);
    expect(db.quest.upsert).toHaveBeenCalledTimes(1);
    expect(result.find(value => value.key === "hands-on")).toMatchObject({ progress: 0, completed: false, target: 1 });
    expect(result.find(value => value.key === rows[0].key)).toMatchObject({ progress: 12 });
  });

  it("creates a fresh board after the local day flips while retaining recent days", async () => {
    const yesterday = dayKey(new Date(now.getTime() - 86_400_000));
    const rows = board(defaultProfile, yesterday);
    rows[0].progress = 60;
    rows[0].completedAt = now;
    const { db, client, state } = fixture(rows);
    const result = await ensureTodaysQuests(userId, now, client);
    expect(db.quest.upsert).toHaveBeenCalledTimes(4);
    expect(result).toHaveLength(4);
    expect(result.every(value => value.progress === 0 && !value.completed)).toBe(true);
    expect(state.rows.filter(value => value.day === yesterday)).toEqual(rows);
    expect(db.quest.deleteMany).not.toHaveBeenCalled();
  });

  it("adds new goal quests without deleting earlier same-day achievements", async () => {
    const rows = board();
    rows.find(value => value.key === "hands-on")!.progress = 1;
    rows.find(value => value.key === "hands-on")!.completedAt = now;
    const { db, client } = fixture(rows, { ...defaultProfile, goal: "interview" });
    const result = await ensureTodaysQuests(userId, now, client);
    expect(db.quest.upsert.mock.calls.map(([args]) => args.where.userId_day_key.key).sort()).toEqual(["deep-read", "drill"]);
    expect(result).toHaveLength(6);
    expect(result.find(value => value.key === "hands-on")).toMatchObject({ progress: 1, completed: true });
    expect(result.find(value => value.key === "drill")).toMatchObject({ progress: 0, target: 3 });
    expect(db.quest.deleteMany).not.toHaveBeenCalled();
  });

  it("deletes expired history only when an expired row exists, scoped to this learner", async () => {
    const cutoff = dayKey(new Date(now.getTime() - 30 * 86_400_000));
    const expiredDay = dayKey(new Date(now.getTime() - 31 * 86_400_000));
    const expired = { ...board()[0], day: expiredDay, id: "expired" };
    const boundary = { ...board()[0], day: cutoff, id: "boundary" };
    const otherLearner = { ...expired, id: "other", userId: "another-learner" };
    const { db, client, state } = fixture([...board(), expired, boundary, otherLearner]);
    await ensureTodaysQuests(userId, now, client);
    expect(db.quest.upsert).not.toHaveBeenCalled();
    expect(db.quest.deleteMany).toHaveBeenCalledTimes(1);
    expect(db.quest.deleteMany).toHaveBeenCalledWith({ where: { userId, day: { lt: cutoff } } });
    expect(state.rows.some(value => value.id === "expired")).toBe(false);
    expect(state.rows).toContainEqual(boundary);
    expect(state.rows).toContainEqual(otherLearner);
    await ensureTodaysQuests(userId, now, client);
    expect(db.quest.deleteMany).toHaveBeenCalledTimes(1);
  });
});
