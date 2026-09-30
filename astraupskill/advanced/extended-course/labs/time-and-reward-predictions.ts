import assert from "node:assert/strict";
import { applyActivityProgress, applyStreak, dayKey, daysBetween, earnedAchievementKeys, levelForXp, questsForDay, xpForActivity, type ProgressSnapshot } from "../../../../src/lib/gamification";
import { conceptStrength, scheduleReview } from "../../../../src/lib/srs/scheduler";
import { durationMsSchema } from "../../../../src/lib/activity-duration";

// This process owns its timezone setting. No shell environment or database is changed.
process.env.TZ = "America/Los_Angeles";
let assertions = 0;
const equal = (name: string, actual: unknown, expected: unknown) => {
  assert.deepEqual(actual, expected, name); assertions++;
};
const close = (name: string, actual: number, expected: number) => {
  assert.ok(Math.abs(actual - expected) < 1e-10, name); assertions++;
};
const baseline = (overrides: Partial<ProgressSnapshot> = {}): ProgressSnapshot => ({ xp: 0, level: 1, streakCurrent: 0, streakLongest: 0, lastActiveDate: null, streakFreezes: 2, dailyXpGoal: 60, ...overrides });
for (const [streak, expected] of [[4, 35], [5, 39], [10, 42], [30, 53]]) {
  equal(`lesson award at streak ${streak}`, xpForActivity("lesson", true, streak), expected);
}
for (const [xp, expected] of [[74, 1], [75, 2], [299, 2], [300, 3]]) {
  equal(`level at ${xp}`, levelForXp(xp), expected);
}
const previous = baseline({ xp: 40, streakCurrent: 4, streakLongest: 4, lastActiveDate: new Date(2026, 0, 14, 12) });
const savedPrevious = structuredClone(previous);
const awarded = applyActivityProgress(previous, "lesson", new Date(2026, 0, 15, 12));
equal("new streak determines award", { streak: awarded.streakCurrent, xpEarned: awarded.xpEarned, xp: awarded.xp, level: awarded.level }, { streak: 5, xpEarned: 39, xp: 79, level: 2 });
equal("activity input preserved", previous, savedPrevious);
const sameDay = applyStreak(baseline({ streakCurrent: 4, streakLongest: 4, lastActiveDate: new Date(2026, 0, 15, 8) }), new Date(2026, 0, 15, 20));
equal("same local day does not extend", [sameDay.streakCurrent, sameDay.extended, sameDay.freezeUsed], [4, false, false]);
const freeze = applyStreak(baseline({ streakCurrent: 4, streakLongest: 4, streakFreezes: 1, lastActiveDate: new Date(2026, 0, 13, 12) }), new Date(2026, 0, 15, 12));
equal("one missed day consumes one freeze", [freeze.streakCurrent, freeze.streakFreezes, freeze.freezeUsed], [5, 0, true]);
const reset = applyStreak(baseline({ streakCurrent: 9, streakLongest: 9, streakFreezes: 2, lastActiveDate: new Date(2026, 0, 10, 12) }), new Date(2026, 0, 15, 12));
equal("long gap retains unused freezes and longest", [reset.streakCurrent, reset.streakLongest, reset.streakFreezes], [1, 9, 2]);
const spring = new Date(2026, 2, 7, 12);
const calendar = new Date(spring); calendar.setDate(calendar.getDate() + 1);
const elapsed = new Date(spring.getTime() + 86_400_000);
equal("calendar day across spring transition", [calendar.getHours(), (calendar.getTime() - spring.getTime()) / 3_600_000], [12, 23]);
equal("fixed elapsed day changes local hour", [elapsed.getHours(), (elapsed.getTime() - spring.getTime()) / 3_600_000], [13, 24]);
equal("local midnight rounding counts one day", daysBetween(spring, calendar), 1);
equal("UTC timestamp can have prior local date", dayKey(new Date("2026-01-16T01:00:00.000Z")), "2026-01-15");
const now = new Date(2026, 0, 15, 12);
const initial = { dueAt: now, stability: 0, difficulty: 5, interval: 0, lapses: 0, reps: 0, lastReviewedAt: null, state: "new" as const };
const good = scheduleReview(initial, "good", now);
const secondTime = new Date(2026, 0, 18, 12);
const again = scheduleReview(good, "again", secondTime);
close("carry prior positive stability", again.stability, 1.2231);
close("carry difficulty into failure", again.difficulty, 5.65);
equal("second review counters and elapsed due", [again.reps, again.lapses, again.interval, again.state, again.dueAt.getTime() - secondTime.getTime()], [2, 1, 0, "relearning", 600_000]);
equal("strength at due", conceptStrength({ dueAt: now, stability: 4 }, now), 50);
equal("strength far overdue", conceptStrength({ dueAt: new Date(now.getTime() - 10 * 86_400_000), stability: 4 }, now), 0);
equal("strength well before due", conceptStrength({ dueAt: new Date(now.getTime() + 10 * 86_400_000), stability: 4 }, now), 100);
equal("duration rounds", durationMsSchema.parse(12.6), 13);
equal("duration caps", durationMsSchema.parse(200_000_000), 86_400_000);
equal("duration rejects negative", durationMsSchema.safeParse(-1).success, false);
equal("duration rejects infinity", durationMsSchema.safeParse(Infinity).success, false);
const beginner = questsForDay("crud-dev", "beginner", 60);
const junior = questsForDay("interview", "junior", 120);
equal("beginner review target", beginner.find(q => q.key === "clear-reviews")?.target, 5);
equal("junior review target", junior.find(q => q.key === "clear-reviews")?.target, 10);
equal("interview current keys", junior.map(q => q.key).sort(), ["clear-reviews", "daily-xp", "deep-read", "drill"]);
const stats = { xp: 49, level: 1, streakCurrent: 1, reviewReps: 0, completedLessons: 0, solvedProblems: 0, hardProblemsSolved: 0, questsCompleted: 0 };
equal("first forge below threshold", earnedAchievementKeys(stats).includes("first-forge"), false);
equal("first forge at threshold", earnedAchievementKeys({ ...stats, xp: 50 }).includes("first-forge"), true);
console.log(`PASS: ${assertions} real pure-helper assertions; controlled timezone America/Los_Angeles; no database or browser.`);
