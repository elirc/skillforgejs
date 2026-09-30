import assert from "node:assert/strict";
import { knowledgeItemSchema } from "../../../../src/lib/content-schema";
import { gradeResponse } from "../../../../src/lib/grading";
import { scheduleReview, type RecallScore } from "../../../../src/lib/srs/scheduler";

// Pure helpers only: no Prisma client, learner database, browser, or server action.
const mcq = knowledgeItemSchema.parse({ type: "MCQ", prompt: "Choose the keyword", conceptTags: [], payload: { choices: ["const", "let"], answer: "const", explanation: "Fixture" } });
const cloze = knowledgeItemSchema.parse({ type: "CLOZE", prompt: "Join terms", conceptTags: [], payload: { text: "___ keeps ___ rows", blanks: ["Left Outer", "unmatched"] } });
const comma = knowledgeItemSchema.parse({ type: "CLOZE", prompt: "Name and status", conceptTags: [], payload: { text: "___ is ___", blanks: ["Smith, Jane", "active"] } });
const code = knowledgeItemSchema.parse({ type: "CODE", prompt: "Return one", conceptTags: [], payload: { starterCode: "function run() {}", functionName: "run", tests: [{ name: "one", args: [], expected: 1 }], referenceSolution: "function run() { return 1; }" } });
const cases = [
  { name: "MCQ trims", item: mcq, response: " const ", recall: "good", expected: true },
  { name: "MCQ keeps case", item: mcq, response: "CONST", recall: "good", expected: false },
  { name: "MCQ rejects array", item: mcq, response: ["const"], recall: "good", expected: false },
  { name: "MCQ ignores recall at pure layer", item: mcq, response: "const", recall: "again", expected: true },
  { name: "Cloze normalizes array", item: cloze, response: [" LEFT  OUTER ", "Unmatched"], recall: "hard", expected: true },
  { name: "Cloze accepts split string", item: cloze, response: "left outer,unmatched", recall: "good", expected: true },
  { name: "Cloze keeps order", item: cloze, response: ["unmatched", "left outer"], recall: "easy", expected: false },
  { name: "Cloze checks length", item: cloze, response: "left outer,unmatched,extra", recall: "good", expected: false },
  { name: "Cloze rejects mixed array", item: cloze, response: ["left outer", 1], recall: "good", expected: false },
  { name: "Comma preserved in array", item: comma, response: ["Smith, Jane", "active"], recall: "good", expected: true },
  { name: "Comma string is ambiguous", item: comma, response: "Smith, Jane, active", recall: "good", expected: false },
  { name: "CODE has no pure verdict", item: code, response: { code: "function run() { return 1; }" }, recall: "easy", expected: false },
  { name: "Nested historical answer", item: mcq, response: { answer: { answer: "const" } }, recall: "good", expected: true },
] as const;
for (const entry of cases) {
  assert.equal(gradeResponse(entry.item, entry.response, entry.recall).correct, entry.expected, entry.name);
}
const now = new Date("2026-01-15T12:00:00.000Z");
const initial = { dueAt: now, stability: 0, difficulty: 5, interval: 0, lapses: 0, reps: 0, lastReviewedAt: null, state: "new" as const };
const scheduled: { score: RecallScore; difficulty: number; stability: number; interval: number; lapses: number; state: string; due: string }[] = [
  { score: "again", difficulty: 5.8, stability: 0.45, interval: 0, lapses: 1, state: "relearning", due: "2026-01-15T12:10:00.000Z" },
  { score: "hard", difficulty: 5.8, stability: 2.054, interval: 1, lapses: 0, state: "learning", due: "2026-01-16T12:00:00.000Z" },
  { score: "good", difficulty: 4.85, stability: 2.718, interval: 3, lapses: 0, state: "review", due: "2026-01-18T12:00:00.000Z" },
  { score: "easy", difficulty: 4.55, stability: 3.304, interval: 5, lapses: 0, state: "review", due: "2026-01-20T12:00:00.000Z" },
];
for (const expected of scheduled) {
  const actual = scheduleReview(initial, expected.score, now);
  assert.ok(Math.abs(actual.stability - expected.stability) < 1e-10, expected.score + " stability");
  assert.ok(Math.abs(actual.difficulty - expected.difficulty) < 1e-10, expected.score + " difficulty");
  assert.deepEqual({ interval: actual.interval, lapses: actual.lapses, state: actual.state, due: actual.dueAt.toISOString(), reps: actual.reps, last: actual.lastReviewedAt?.toISOString() }, { interval: expected.interval, lapses: expected.lapses, state: expected.state, due: expected.due, reps: 1, last: now.toISOString() }, expected.score);
}
assert.deepEqual(initial, { dueAt: now, stability: 0, difficulty: 5, interval: 0, lapses: 0, reps: 0, lastReviewedAt: null, state: "new" });
console.log(`PASS: ${cases.length} real grading predictions; ${scheduled.length} real scheduler predictions; input unchanged.`);
