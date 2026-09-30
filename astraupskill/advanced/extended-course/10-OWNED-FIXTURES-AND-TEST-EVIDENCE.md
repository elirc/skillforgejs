# 10 - Choose tests by ownership, scope, and observable evidence

A useful test command does two things: it exercises the intended boundary and makes the data it can change explicit. Skillforge includes pure helpers, mocked service tests, a disposable database launcher, and broader runtime or browser checks. This chapter teaches you to choose among them and report the result accurately. It is a workflow chapter grounded in actual scripts, not a request to run every available command.

Read [the completion test launcher](../../../scripts/test-completion-local.mjs), [completion tests](../../../tests/unit/completion.test.ts), [review tests](../../../tests/unit/review-grading.test.ts), [content reliability tests](../../../tests/unit/content-reliability.test.ts), [Vitest configuration](../../../vitest.config.ts), and [package scripts](../../../package.json). All commands below assume the original Skillforge root and already installed dependencies. Do not replace a missing dependency with an unreviewed installation as part of a prediction exercise.

## Fixture ownership is a concrete contract

The completion launcher creates a uniquely named directory beneath the operating system temporary directory. It creates a SQLite file there, sets DATABASE_URL to that file for child processes, and sets the ownership marker SKILLFORGE_COMPLETION_TEST_DB to the same path. It resolves the installed Prisma and Vitest entry points from the project. It then pushes the schema into the temporary database and runs the selected suites with one worker.

Each guarded database suite independently checks the marker, exact URL agreement, temporary-directory ancestry, and expected directory-name prefix. Without those conditions, the suite is skipped. This is defense against accidentally running destructive fixture setup against the real learner database. The beforeEach functions delete fixture users, courses, and other relevant rows; those are appropriate only because the launcher owns the database they target.

The cleanup also verifies the resolved temporary directory before recursive removal. The point is not that any path containing the word test is safe. Ownership follows from creation, explicit propagation, and a bounded cleanup target. A proposed new helper should preserve that chain rather than accepting an arbitrary database path from a convenient environment variable and trusting its name.

The launcher uses child-process environment overrides instead of asking you to edit the application's environment file. Its children run with the project root as working directory. This limits configuration drift and makes reproduction easier. Never copy the fixture marker into a normal development shell merely to make a skipped test run; doing so bypasses the intent of the ownership gate without establishing that the selected database is disposable.

## A command matrix prevents category mistakes

| Evidence needed | Suitable existing entry point | What it does not establish |
| --- | --- | --- |
| Pure grading and scheduling | Selected grading and SRS Vitest files | SQLite persistence or browser behavior |
| Quest refresh call behavior | Quest-refresh Vitest file | Real lock scheduling or SQL constraints |
| Retry classification | Existing retry-helper lab | Actual database contention timing |
| Transaction concept demonstration | Existing transaction model | Production award values or Prisma behavior |
| Completion, review, content persistence | Owned completion launcher | Complete browser recovery or every runtime |

From the project root, a bounded pure run can select the relevant files explicitly:

```powershell
node node_modules/vitest/vitest.mjs run tests/unit/grading.test.ts tests/unit/srs.test.ts tests/unit/gamification.test.ts tests/unit/quests-refresh.test.ts --maxWorkers=1 --minWorkers=1
```

The existing course labs provide small demonstrations without a database:

```powershell
node node_modules/tsx/dist/cli.mjs astraupskill/advanced/labs/retry-lab.ts
node astraupskill/advanced/labs/transaction-model.mjs
```

The owned integration launcher is a separate command:

```powershell
node scripts/test-completion-local.mjs
```

This chapter documents the integration command for deliberate later use. A report must say whether it was actually executed. Reading its source and naming its selected suites do not constitute a passing integration run. The package's test:db script also invokes the backup helper after completion-related checks; selecting the narrower launcher avoids claiming or requiring that additional scope when investigating only these operations.

## Exit zero is not enough

An ordinary Vitest run may discover the guarded integration suites and skip their tests because no owned database marker exists. The process can exit zero. That result means the selected execution did not fail; it does not mean those database assertions passed. A report should include pass, fail, and skip counts and name the relevant suites. This is especially important when a large test output makes skipped files easy to overlook.

Likewise, the transaction model's deliberate escape mode should fail its invariant. The expected nonzero exit shows that the model detects a write outside the staged transaction. Calling that a production regression would be incorrect, because the model intentionally introduces the defect and uses illustrative values. Calling it a passing application transaction test would be equally incorrect. Expected failure is meaningful only when the failure location and reason match the designed experiment.

For a timeout, distinguish test-runner timeout, transaction timeout, and worker or runtime timeout. Increasing the wrong budget can hide a symptom while leaving the failing boundary unchanged. The completion launcher supplies explicit test and hook limits, while the completion service supplies transaction options. Those settings belong to different layers. A clear evidence card records which limit was reached and the observed message without flattening everything into the phrase test timed out.

## The fixture must make the claim observable

A rollback test needs writes that would reveal partial persistence. An empty operation that throws before any mutation proves little about atomicity. The existing late seams occur after scheduling or award work so the tests can check that those effects disappear. A uniqueness test needs the relevant unique key and a repeated or concurrent operation. A content-preservation test needs existing history before reordering, not only a fresh seed afterward.

Choose values that activate the branch under study. A daily goal of one makes quest bonuses easy to trigger in a small fixture. A missing achievement catalog avoids accidental bonus assumptions in another fixture. A default Prisma client in the slow completion case tests the operation's own timeout override rather than relying only on a generous fixture client. Each choice should appear in the explanation of why the test would catch the intended defect.

Avoid overloading one fixture with every possible feature. If a wrong-answer review test also installs many achievements and several precompleted quests, a failed total may be difficult to diagnose. A small fixture can establish the base correctness rule, while another deliberately rich fixture tests bonus reconciliation. The learning objective is not minimalism for its own sake; it is a controlled relationship between the changed premise and the observed result.

## Mock boundaries should be honest

The quest-refresh tests use a fake client and mock the global Prisma export. They can observe whether upsert is called, which metadata fields are updated, whether deletion is scoped, and whether an unchanged board avoids redundant operations. They do not execute SQLite. Their value is precise service-level behavior and dependency use, not a simulation of all database concurrency or transaction semantics.

A fake can also contain mistakes. If its upsert silently behaves differently from Prisma, a test can confirm the fake's behavior rather than the real contract. Keep mocks small, inspect the arguments they receive, and use real integration evidence for constraints or atomicity. In a curriculum, label an in-memory teaching model separately from a mock of a production dependency; both are useful, but they support different claims.

The pure prediction runner introduced earlier imports actual grading and scheduling helpers. Its expectations are hand-derived constants, not values calculated by calling the same function a second time. That makes it capable of detecting a disagreement with the stated contract. An assertion that compares a function's output with a transformation copied from the implementation can merely duplicate the same mistake unless the independent contract is clear.

## Diagnose a failed run before widening scope

When a selected pure test fails, preserve the assertion name and inputs. Check whether the source changed, the fixture assumption changed, or the expected result was wrong. When the owned launcher fails before Vitest starts, inspect the initialization stage rather than declaring the service assertions failed. A schema push error, missing installed entry point, or unavailable node:sqlite support can block execution without producing evidence about completion behavior.

When a test passes, stop broadening the run unless another unresolved question requires it. A documentation-only change does not need an application database reset or a full runtime build merely because those scripts exist. Conversely, if a future code change alters transaction propagation, pure arithmetic tests are insufficient; choose the owned integration path that observes the affected writes. Test selection follows the claim, not a fixed habit of running either everything or almost nothing.

Do not use formatting, seed, setup, reset, or content-authoring scripts as casual verification. Their names in package.json describe mutations, and some act on configured application storage. A command that rebuilds content can alter the very baseline you intended to inspect. Reading its source and operating on an explicitly owned fixture are separate steps that should occur before any such experiment.

## Independent practice

Exercise EC10-A, command selection, is worth six points. Choose a command for a cloze normalization change, a quest metadata refresh change, and a completion rollback change. For each, state the required fixture ownership and one untested boundary. A correct answer can select different scopes for the three changes; it should not claim the same pure suite proves all of them.

Exercise EC10-B, evidence card, is worth six points. Write reports for three outcomes: a pure suite with eight passing tests, an ordinary run that skips guarded completion tests, and the deliberate transaction escape model failing its invariant. Include command, working directory, observed status, supported claim, and limitation. Make the expected failing case distinguishable from an unexpected production failure.

Exercise EC10-C, fixture critique, is worth eight points. Review a proposed test that points DATABASE_URL at a developer database, deletes all users in beforeEach, and calls that safe because the file is named test.db. Replace it with an ownership design that creates its own directory, propagates a matching marker, checks the path in the suite, and bounds cleanup. Explain why the filename alone provides no ownership evidence.

At the end of this chapter, you should be able to defend both why a test is relevant and why its setup is appropriate. The next installment will move outward to drafts, runtime boundaries, and interface evidence. Use [the solution guide](SOLUTIONS-05-10.md) to assess your command choices without treating unexecuted commands as completed verification.
