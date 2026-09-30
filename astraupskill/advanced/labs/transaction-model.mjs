// Teaching model only: real SQLite evidence belongs to the owned-database suite.
import assert from "node:assert/strict";
const escape = process.argv.includes("--escape-transaction");
const initial = () => ({ completion: [], reviews: [], xp: 0, xpEvents: [], quests: [], achievements: [] });
const now = "2026-09-19T12:34:56.789Z";
function complete(db, { failureAt = null, eligible = true } = {}) {
  if (!eligible) throw new Error("ineligible");
  if (db.completion.includes("u:l")) return { newlyCompleted: false, xpEarned: 0 };
  const tx = structuredClone(db);
  const checkpoint = name => { if (failureAt === name) throw new Error(name); };
  tx.completion.push("u:l"); checkpoint("completion");
  tx.reviews.push({ item: "k1", dueAt: now }, { item: "k2", dueAt: now }); checkpoint("reviews");
  const rewardClient = escape ? db : tx;
  rewardClient.xp += 20; rewardClient.xpEvents.push({ kind: "lesson", amount: 20 }); checkpoint("xp");
  tx.quests.push({ key: "model-quest", completedAt: now }); checkpoint("quest");
  tx.achievements.push("model-achievement"); checkpoint("achievement");
  checkpoint("beforeCommit");
  Object.assign(db, tx);
  return { newlyCompleted: true, xpEarned: 20 };
}
for (const failureAt of ["completion", "reviews", "xp", "quest", "achievement", "beforeCommit"]) {
  const db = initial(), before = structuredClone(db);
  assert.throws(() => complete(db, { failureAt }));
  assert.deepEqual(db, before, `all columns must roll back after ${failureAt}`);
  console.log(`PASS rollback after ${failureAt}`);
}
const db = initial();
assert.equal(complete(db).newlyCompleted, true);
const after = structuredClone(db);
assert.equal(complete(db).newlyCompleted, false);
assert.deepEqual(db, after);
const rejected = initial();
assert.throws(() => complete(rejected, { eligible: false }));
assert.deepEqual(rejected, initial());
console.log("PASS model success, repeat, and ineligible cases; XP=20 is a model fixture, not the application tariff");
