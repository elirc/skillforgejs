# Independent practice: demonstrate the invariant before changing it

Work in a disposable learner copy if you decide to implement exercises. This documentation expansion does not change completion behavior or add production features. First write a prediction, then the smallest observation that could disprove it, and only then an implementation idea. You may read source, but keep the solution guide closed for the first attempt.

## SF-08: Recover a failed reward decision

Create a fixture with pre-existing progress, one already earned achievement, and a partially advanced quest. Inject an ordinary error after nested reward writes using the existing `beforeCommit` seam. Your acceptance criterion is equality with the before snapshot for every completion-owned persistence surface, including bonus events and existing quest fields. A zero row count is not acceptable when setup data exists. Submit the setup table, intended transaction sequence, normalized projection, and a failing variant that would be caught if one helper used the global client.

The stretch question is about observability: if an error reports a failure after the client lost its response, what information does the browser actually have about commit state? Do not answer by simply calling every exception a rollback. A database rejection and a network failure after commit are different events.

## SF-09: Classify conflicts precisely

Construct three known-request errors: an expected completion pair conflict, a `LessonCompletion` conflict with unrelated target fields, and a different model's uniqueness violation. Propose a test seam for observing service behavior without exporting a private classifier solely for a test. Require the unrelated errors to retain their identity rather than becoming a zero-award result. Add missing model metadata and string-versus-array target cases as table rows. Explain the tradeoff between matching adapter metadata and making a fragile string assumption.

## SF-10: Propagate a transaction through a new helper

Propose a helper that writes a completion audit row. Do not add it to the real schema during this lesson. Draft its type signature, caller, and one test proving a late rejection removes the audit row with the completion. Include the risk of a default global client and describe when an injected client should be mandatory. Your review must also distinguish an audit row inside the transaction from an external analytics request, which cannot be rolled back by Prisma.

## SF-11: Retry without duplicating external effects

Suppose a future completion sends a congratulations message. Place that side effect incorrectly inside the retry callback, then draw two attempts: first writes and sends but later encounters contention; second succeeds. Explain why the database transaction alone cannot prevent two external messages. Design an outbox-style proposal or a post-commit idempotent delivery contract. This is a design exercise, not a claim that an outbox exists here. Identify a stable delivery key and the test needed for replay.

## SF-12: Specify browser recovery as future work

Write acceptance cases for a lost successful response, two tabs completing one lesson, a repeat after refresh, and an error that occurs before commit. Specify which view reloads authoritative progress, which controls remain disabled, how focus returns, and whether an award celebration appears once or again. Use the server's distinction between newly completed state and current totals. The action currently returns the award summary; it does not expose every service field unchanged. Do not invent a client API contract without inspecting that action.

Deliver a test plan with network interception timing and explicit server-state assertions. A UI retry test that checks only a toast can pass while XP doubles. Conversely, a service test with correct XP cannot certify accessible browser recovery. Keep proposed browser coverage labeled unimplemented until it is actually built and run.

[Advanced index](README.md)
