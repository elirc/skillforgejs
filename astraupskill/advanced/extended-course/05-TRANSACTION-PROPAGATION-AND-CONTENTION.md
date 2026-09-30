# 05 - Audit transaction ownership and classify contention

Chapter four followed one completion decision. This investigation asks a different question: how can a reviewer establish that a helper graph continues to use the transaction that owns the decision? The answer requires inspecting dependencies, error classification, and retry scope. A transaction callback can contain apparently related code while one helper silently uses the global client. That mistake is easy to hide behind good names and indentation.

The source anchors are [completion](../../../src/server/completion.ts), [review](../../../src/server/review.ts), [problem submissions](../../../src/server/submissions.ts), [award helpers](../../../src/server/gamification.ts), [quests](../../../src/server/quests.ts), and [busy retry](../../../src/server/db-retry.ts). The current implementation passes transaction clients in these coordinated write paths. The deliberately broken examples in this chapter are proposed disposable exercises, not reports of defects found in those paths.

## Ownership belongs to an operation

Start an audit by naming the operation that must be atomic. For completion it is the new learner-and-lesson decision plus review seeds and rewards. For grading a review it is the reschedule, attempt record, and award. For a problem submission it is the stored attempt and, when appropriate, its first-success award. These boundaries are related but not identical. The correct helper graph depends on which operation is calling it.

A helper accepting either PrismaClient or TransactionClient can operate under different owners. Its default global client permits standalone calls, but the default is not magically replaced because a caller happens to be inside a transaction callback. JavaScript passes the arguments actually supplied. A reviewer therefore traces each client argument through every call, including reads that inform write decisions. Reading achievement statistics outside the transaction while writing awards inside it would introduce another consistency boundary even if all the writes remained atomic.

Create a dependency ledger with columns for caller, callee, client expression, reads, writes, and failure propagation. For awardActivity, record the progress upsert, progress update, XP event insertion, quest helpers, achievement helpers, and final summary reads. For addBonusXp, record both progress updates and the event insertion. For collectAchievementStats, record the client used by every query, including the distinct solved-problem queries. This is more precise than checking only functions whose names sound like writes.

## A concrete escaped-client failure

Imagine a proposed refactor changes awardActivity's call to ensureTodaysQuests by omitting the client argument. The quest helper then selects its default global client. Several consequences are possible depending on the database and scheduling: a lock conflict, a timeout, or independently committed work. The important static finding is already visible: the quest operation no longer has the intended transaction owner. Do not claim that one particular failure mode is guaranteed without reproducing it.

In a teaching model, use two stores: a committed outer object and a staged transaction copy. Correct helpers receive the staged object. A broken helper receives the outer object. If a late exception discards the staged copy, the broken write remains. The model illustrates why client propagation matters, but it does not reproduce SQLite's locks or Prisma's exception timing. State that limitation when you show the model's output.

A useful regression test then targets the real operation with a late failure seam and checks all participating write families. The existing completion test does this after award work, while the review test does it after scheduling and recording the attempt. Neither test should be weakened to merely assert that the promise rejects. Rejection is only one half of the contract; the other half is the state that remains afterward.

## Retry scope changes the meaning of a failure

withSqliteBusyRetry receives a function representing the operation to repeat. In completion and the other inspected service paths, that function starts the transaction. Retrying the whole transaction allows the database to discard a failed attempt before another attempt begins. Retrying only the last insert would be a different design: it could reuse decisions based on stale reads and leave the earlier part of the operation outside the intended unit.

The helper's classifier first checks the error class. It then checks for P1008 or P2034 and a message matching timeout, database lock, or write conflict language. All of those conditions matter. A plain Error with identical wording does not qualify. A recognized Prisma error with an unrelated message does not qualify. An arbitrary unique constraint violation is not contention under this helper. These distinctions keep unexpected defects observable.

The default budget is three total attempts, not three retries after an initial attempt. The first recognized failure waits ten milliseconds; the second waits twenty; a third failure is rethrown. A successful second attempt returns immediately. The helper preserves the operation's successful result and rethrows the same final error rather than wrapping it. A troubleshooting report should therefore distinguish operation count from waiting count.

| Sequence under the default budget | Operation calls | Waits | Outcome |
| --- | --- | --- | --- |
| Success | One | None | Original result |
| Busy, success | Two | Ten milliseconds | Original result |
| Busy, busy, success | Three | Ten then twenty | Original result |
| Busy three times | Three | Ten then twenty | Third error |
| Unrelated error first | One | None | First error |

The wait values are implementation details of the current helper, not a universal concurrency strategy. A proposed change to backoff, jitter, or an attempt budget should explain the workload it addresses and test its bounds. More retries can increase latency and amplify work. Fewer retries can surface transient contention unnecessarily. Choose a policy through evidence about this application, not through an assumption that a larger number is safer.

## Distinguish contention from a repeated decision

Completion's duplicate handling lives outside the retry helper. It recognizes a specific P2002 target for learner and lesson identity and returns a no-award summary. This is not another attempt at the transaction. It is an interpretation of a uniqueness conflict as evidence that the durable completion decision already exists. The associated key and model checks prevent unrelated uniqueness errors from being treated as successful repetition.

Problem submissions use another pattern. The service looks for a prior passing submission, inserts the new attempt, and awards only when the current attempt passed and no prior passed submission was found. It returns null when no new award is due. The schema stores repeated submissions as history; it does not impose the completion table's same unique pair. Do not claim that copying completion's catch into this service would automatically solve every race. The correct invariant and database behavior must be analyzed for that separate operation.

Review grading represents a new learning event on each accepted call. Replaying a request after a response loss could therefore have different semantics from replaying completion. This is a reason to design request identity deliberately for any proposed review recovery feature. It is not a reason to assume the existing busy retry itself duplicates committed work: the helper surrounds failed transaction attempts, whereas an external repeat after an unknown response is a new invocation with another uncertainty boundary.

## Time and side effects across attempts

The inspected services capture their logical now before retrying. A retry can take place later in wall-clock time while still referring to the same logical activity time. This keeps scheduling and local-day calculations coherent across attempts. If each nested helper constructed its own clock value near midnight, one operation might split its effects across different days. Capturing time does not freeze database state; each transaction attempt still rereads relevant rows.

An external side effect inside a retried callback needs special attention. Sending a message, writing a file, or calling another service is not rolled back by a database transaction. If the callback performs that effect and then receives a retriable error, a second attempt might perform it again. The current beforeCommit seam is a testing tool. A proposed notification feature should use an explicit durable design, such as recording an intent within the transaction and processing it under its own deduplication contract, rather than treating the seam as a general extension hook.

Transaction timeout and retry budget answer different questions. Completion supplies a maximum wait for entry and a timeout for the transaction body. The retry helper decides whether a rejected operation is attempted again. P2028 is not among its recognized codes. Increasing a timeout can let legitimate slow work finish, but it does not establish an acceptable user-facing latency. Similarly, a passing test with a generous fixture client does not prove that an operation behaves the same under a default client; the existing slow completion test explicitly explores that distinction.

## Review a refactor without guessing

Suppose a patch extracts quest reconciliation into a new helper. Your review should locate every new call edge, verify the client and now arguments, and identify whether it introduces any global imports. Then compare the old and new write projections for success and late failure. Finally, run a bounded set of relevant tests in an owned fixture. This sequence makes the review about preserved behavior rather than the visual neatness of extracted functions.

A static audit cannot prove every runtime property, but it can identify a missing dependency argument before an expensive integration run. A mock client that throws if the global client is accessed can make that boundary executable. The existing quest-refresh tests mock the global Prisma export and supply an explicit fixture client. They establish selected dependency and query behaviors without being a substitute for the database's own transaction semantics.

## Independent practice

Exercise EC05-A, dependency ledger, is worth eight points. Trace awardActivity through addBonusXp, ensureTodaysQuests, advanceQuests, unlockAvailableAchievements, and collectAchievementStats. Mark the exact client passed at every edge and classify final summary reads as part of the audit. Name one omission that could produce an independently owned operation. Submit the ledger, not a statement that everything appears to use tx.

Exercise EC05-B, retry trace, is worth six points. Predict call count, waits, returned value, and error identity for busy then success, two busy failures then success, and an unrelated failure after one busy failure. Include one case using a plain Error with a lock-looking message. Your answer must distinguish total attempts from retries and must not convert any failure into a completion result without the completion-specific classifier.

Exercise EC05-C, disposable mutation, is worth six points. Specify a teaching mutation that drops the client argument at one nested helper and a late-failure assertion that exposes it. Explain what the model proves and which SQLite behaviors it does not model. For extra discussion, compare a missing write-client argument with a missing read-client argument: both change the operation's consistency assumptions, though their symptoms can differ.

The audit is complete when you can show who owns every relevant operation, what is repeated, and which errors escape unchanged. Continue with [XP accounting](06-XP-ACCOUNTING-AND-ACHIEVEMENTS.md). Keep [the second solution guide](SOLUTIONS-05-10.md) closed until your ledgers and traces are recorded.
