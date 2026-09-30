# Route: from one click to a defensible persistence claim

This extension begins where the original completion course stops. Your deliverable is an evidence packet explaining why a lesson completion and its rewards behave as one decision, including what happens when the operation fails after several writes. You will distinguish production behavior, a small teaching model, an executable test of the real retry helper, and the guarded SQLite suite. These evidence levels answer different questions; they are not interchangeable.

Prerequisites are asynchronous TypeScript, relational uniqueness, promise rejection, and the difference between a database connection and a transaction client. Before beginning, explain what `await` orders and why awaiting two independent database writes does not make them atomic. You should also be comfortable reading a test fixture without treating fixture values as universal product requirements. The useful unit of study here is one learner, one lesson, one captured timestamp, and every persistence effect attributable to that completion.

## A route with concrete outputs

| Session | Read and inspect | Produce before proceeding |
|---|---|---|
| 1, 30 minutes | Current completion, retry and action code | Annotated call chain and ownership of each input |
| 2, 40 minutes | Trace and state worksheet | Before/after rows for success, repeat and late failure |
| 3, 45 minutes | Failure laboratory and real helper | Predictions, observed attempt counts, explanation of one deliberate failure |
| 4, 60 minutes | Independent exercises | Two test designs written without the solution guide |
| 5, 60-90 minutes | Solutions and capstone | Reviewable invariant argument with honest evidence limits |

Start with [completion.ts](../../src/server/completion.ts), [actions.ts](../../src/server/actions.ts), [db-retry.ts](../../src/server/db-retry.ts), and the [current database fixture](../../tests/unit/completion.test.ts). These links point to the original application, not exported backup copies.

**Current-source correction:** the older course embeds a historical version with its retry loop inside completion. Today `completeLessonForUser` calls `withSqliteBusyRetry`, rejects archived lessons/modules/courses, accepts an `assisted` option, and supplies explicit transaction limits. Use the current source as the authority. The preserved earlier excerpt is historical evidence, not the exact implementation of this extension.

The authenticated action supplies the learner identity; its lesson identifier and optional assisted flag are parsed before the service runs. The service captures `now` once, opens an interactive transaction, checks eligibility, inserts completion, seeds review state, awards activity, and invokes the late-failure seam. The transaction returns before the action revalidates progress surfaces. Browser cache invalidation is downstream of persistence; it cannot roll back a database commit that already succeeded.

Define your proof vocabulary before running commands. "Model passed" means an intentionally reduced state machine maintained its assertions. "Helper passed" means actual retry source classified the supplied error objects correctly. "Owned SQLite suite passed" means the selected integration cases ran against the helper-created database. None of these alone proves a user saw the right toast, retained focus, or recovered from a lost network response. Those browser questions appear as a proposed capstone extension, not claimed coverage.

Exercise **SF-01**: draw your own boundary diagram and label every claim with its evidence level. Include one plausible claim that the current suite cannot prove. Keep this answer; the final rubric asks whether your conclusion grew stronger than your evidence.

[Advanced index](README.md)
