# 04 - Treat completion as one durable award decision

A completion button hides a coordinated change across several tables. The useful engineering question is not whether a row appears after a click. It is whether all required effects appear together, whether a late failure removes them together, and whether repetition creates a second award. This chapter develops those questions through the real completion service and its database tests. You need the earlier identity and grading distinctions, basic SQL uniqueness, and an understanding of an awaited callback.

Keep [completion.ts](../../../src/server/completion.ts), [gamification.ts](../../../src/server/gamification.ts), [review.ts](../../../src/server/review.ts), [db-retry.ts](../../../src/server/db-retry.ts), and [completion tests](../../../tests/unit/completion.test.ts) open. The numerical row counts below belong to the named test fixture. They are not promises that every lesson, achievement catalog, or learner profile produces the same number of bonus events.

## Define the decision before the writes

completeLessonForUser selects an injected Prisma client or the shared default and captures one now value before entering the retry operation. Within the transaction it finds the requested lesson only when the lesson, its module, and its course are active. It also counts active knowledge items. Missing content or an active-item count of zero causes an eligibility error before the completion insert. This is a business precondition, not a database connectivity failure to retry blindly.

The eligibility query does not prove that the learner answered every exercise correctly. It establishes the active content conditions shown in the source. The service records the optional assisted flag on the completion. If you propose stricter prerequisites or a proof of successful lesson exercises, write that as a new requirement and trace which caller would supply trustworthy evidence. Do not reinterpret a completion record as an examination certificate stronger than the implemented check.

After eligibility, the transaction inserts the unique learner-and-lesson completion. It seeds active knowledge items into review state using the same transaction client. Then it calls the award pipeline, again passing that client, and finally invokes the optional beforeCommit seam. A returned result from the callback does not become durable until the transaction commits. The seam exists to demonstrate that even a failure after award writes can roll back the entire decision.

## Follow the transaction client through every helper

A helper that accepts a client with a global default is convenient in several contexts, but the caller must pass the transaction client when coordinating writes. In this flow both seedLessonReviewStates and awardActivity receive tx explicitly. Their nested calls also use the supplied client. A missing argument can make code look visually nested inside a transaction callback while a write actually uses a separate client. Lexical indentation is not an atomicity guarantee.

Draw a call graph with the client next to each edge. Completion calls the review seeder with tx. The seeder upserts each learner-and-item pair with an empty update and initializes new states due at the captured time. Existing review history is therefore preserved by that upsert. Completion calls awardActivity with tx. The award pipeline updates Progress, appends base XP, refreshes and advances quests, unlocks achievements, and records bonuses through that same client.

```text
transaction client tx
  +-- LessonCompletion.create
  +-- seedLessonReviewStates(..., tx)
  |     +-- ReviewState.upsert for each active item
  +-- awardActivity(..., tx)
        +-- Progress changes and base XpEvent
        +-- Quest changes and bonus XpEvent
        +-- UserAchievement and bonus XpEvent
        +-- bounded bonus reconciliation
  +-- beforeCommit test seam
commit all participating writes, or roll them back
```

The word participating is important. Database rollback cannot undo arbitrary external side effects performed in a callback. The current seam is for tests; a proposed notification or file export added there would need its own design. A transaction coordinates its database operations, not every effect that happens to occur during the same period of wall-clock time.

## Work the fixture as a ledger

The existing completion fixture starts with one learner and a progress row whose daily XP goal is one. It creates an eligible lesson with two active knowledge items and installs a First Forge achievement with a reward of ten. Before completion, there are no completion, review, XP, quest, or earned-achievement rows for this clean fixture. The successful test checks one completion, two reviews due at the injected timestamp, one lesson XP event, one quest XP event, one achievement XP event, and one earned achievement.

| Projection | Baseline fixture | Successful completion | Late rejected completion |
| --- | --- | --- | --- |
| Completion rows for learner and lesson | Zero | One | Zero |
| Review rows for learner | Zero | Two | Zero |
| Base lesson XP events | Zero | One | Zero |
| Quest XP events | Zero | One | Zero |
| Achievement XP events | Zero | One | Zero |
| Earned achievement rows | Zero | One | Zero |
| Progress XP | Zero | Award total | Zero |

The successful test also checks build-something quest progress equals one. It does not say that this particular quest is the one paying the observed quest bonus. Keep those assertions separate. A daily XP goal of one can influence another quest. A careless worksheet that joins every nearby assertion into a causal story can teach the wrong reason for a passing test.

For an independent calculation, distinguish base XP, bonus XP, total accumulated XP, and daily XP. The AwardSummary contains all of them because they answer different questions. The base amount is the activity's award. Bonus XP totals newly paid quests and achievements during the call. Total XP is the final progress value. Daily XP comes from summing the current local-day ledger. A learner with prior history can have a total much larger than the current action's award.

## Bonuses can unlock further bonuses

The award pipeline first applies the base activity, then advances quests and awards newly unlocked achievements. Bonuses can themselves push XP over a daily goal or an achievement threshold. The implementation therefore performs bounded reconciliation passes for XP quests and new achievements. The XP-only quest mode avoids incrementing activity counts again during those passes. Otherwise one completion could masquerade as several completed activities merely because bonuses were being reconciled.

This is a small dependency system. An activity changes progress; progress can satisfy a quest; a quest payout changes progress; that may satisfy another condition. The loop has an explicit bound related to the achievement definition count and breaks early when nothing new is found. When reviewing a new reward rule, ask whether it creates a cycle, whether the completion marker prevents repayment, and whether the chosen bound still matches the intended dependency depth.

Do not generalize completion's uniqueness classifier to every helper. The earned-achievement creation catch handles Prisma P2002 in its own narrower call context, whereas completion examines model and target metadata to recognize its specific duplicate decision. Both use a database uniqueness error, but they do not implement identical classification logic. A proposed shared error utility would need to preserve the distinct guarantees required by each operation.

## Repetition is settled by identity

LessonCompletion has a unique pair of userId and lessonId. The completion service catches a Prisma P2002 only when metadata is compatible with the completion model and a target containing both identity fields. An unrelated unique conflict remains an error. This prevents a failure somewhere else in the transaction from being mistaken for an already completed lesson.

For a recognized repeat, the service returns newlyCompleted false and noAwardSummary. That helper does not reenter the award pipeline. It returns zero new base and bonus XP, no newly completed quests or achievements, and the current progress totals. It does use a progress upsert, so a pathological fixture missing its progress row may receive a default progress row. The precise claim is no repeated award, not absolutely no possible database write under every inconsistent starting state.

The concurrency test invokes two completions together and expects one new decision and one repeated decision, followed by another repeated call. Counts remain at one completion and one set of award effects. That is stronger than sequentially invoking the function twice, but it is still a particular test on a particular database environment. It does not establish every possible scheduling interleaving or the behavior of future changes without continued testing.

## Retry a recognized whole operation

withSqliteBusyRetry recognizes Prisma known request errors with P1008 or P2034 and a message indicating timeout, lock contention, or write conflict. It retries the supplied operation up to the default three attempts, waiting ten then twenty milliseconds before later attempts. The supplied operation here is the whole transaction. An arbitrary Error containing the words database is locked does not qualify, nor does an unrelated P2002.

P2028 is not retried by this classifier. The completion tests inject an expired-transaction error at the late seam and assert that the same error is returned and the seam runs once. This establishes that the service does not treat an expired transaction as ordinary recognized contention. The ordinary late-error case makes the same rollback assertion. Preserving the original error object also helps diagnose what actually failed instead of replacing every problem with a generic completion message.

The service gives this transaction explicit maximum wait and timeout values. The slow test uses a default Prisma client and a deliberate delay just over five seconds before commit to check that the operation supplies its own larger bound. That test is about atomicity on a slow host; it is not a user-experience performance target. A successful slow test cannot justify an interface that appears frozen for the same duration without feedback.

## Independent practice

Exercise EC04-A, ledger reconstruction, is worth eight points. Recreate the fixture table without looking at the worked version, then add columns for the first successful completion, an identical repeated request, and a failure at beforeCommit in a fresh fixture. Include review due times, quest progress, event counts by kind, and newlyCompleted where a result exists. Use a symbolic award total unless you have independently traced every active reward definition.

Exercise EC04-B, escaped write, is worth eight points. In a disposable teaching model, intentionally make the base XP event use storage outside the staged transaction while keeping all other writes staged. Inject a late error. Predict the remaining mismatch and explain why checking only LessonCompletion would miss it. The existing [transaction model lab](../labs/transaction-model.mjs) demonstrates this class of failure without touching the learner database; its escape mode is expected to fail an invariant.

Exercise EC04-C, error classification, is worth six points. Classify a real Prisma P1008 with a lock message, a plain Error with the same message, a Prisma P2028 expiration, and a Prisma P2002 targeting an unrelated unique field. State whether the retry helper repeats the operation and whether completion should convert the error into a repeated-completion response. Keep these two decisions in separate columns.

Exercise EC04-D, proof boundary, is worth eight points. Design a browser experiment for a lost completion response after commit. Specify the server event you need to observe, the repeated request, the stored invariants, and the interface assertion. Label the experiment as proposed and explain why the existing service test alone does not prove the interface recovers. Your design must preserve the learner database by using an owned fixture or an explicitly isolated test environment.

Your final explanation should name the unique decision, all participating write families, the transaction client propagation, the classified repetition path, and one unresolved interface question. Use [the solution guide](SOLUTIONS-01-04.md) to check the boundary cases. Later installments will deepen deterministic time, fixture ownership, review scheduling, and recovery design rather than treating this one successful path as the whole application.
