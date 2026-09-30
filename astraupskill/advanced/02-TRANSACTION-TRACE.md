# Trace the transaction client, not merely the call order

Follow [completion](../../src/server/completion.ts) alongside [gamification](../../src/server/gamification.ts), [review seeding](../../src/server/review.ts), and [quest helpers](../../src/server/quests.ts). At each call, write the client argument in the margin. Several helpers default their client to the global Prisma instance. That default is convenient for independent reads, but an omitted argument inside the completion operation can move a write outside its intended transaction.

```mermaid
sequenceDiagram
    participant A as Authenticated action
    participant C as Completion service
    participant T as Transaction client tx
    participant H as Review/reward helpers
    A->>C: learner ID, lesson ID, assisted
    C->>C: capture now once
    C->>T: begin transaction
    C->>T: eligible active lesson lookup
    C->>T: unique LessonCompletion insert
    C->>H: seedLessonReviewStates(..., now, tx)
    H->>T: ReviewState upserts
    C->>H: awardActivity(..., now, tx)
    H->>T: Progress, XpEvent, Quest, UserAchievement
    C->>C: beforeCommit seam
    T-->>C: commit or reject all transaction writes
    C-->>A: completion result / error
    A->>A: revalidate progress surfaces after success
```

The first write is a useful ordering decision. The completion row has a learner-and-lesson unique key. A repeated request normally loses at that insert before review or reward helpers run. The catch outside the transaction recognizes only the expected completion conflict and obtains a no-award summary. The transaction failure has already rolled back its writes. Returning the no-award summary must not call the award pipeline again.

A more subtle point: `noAwardSummary` calls `progress.upsert` with an empty update and a default create. For an existing learner progress row, the repeat does not award XP or advance quests. In a pathological fixture that has a completion but no progress, the summary may create that missing default row. Therefore "the duplicate path performs literally zero database writes under every possible state" overstates the source. State your invariant as no second award and no repeated activity progression, with the expected progress-row precondition made explicit.

Within `awardActivity`, a progress upsert is followed by the activity calculation and update, an XP event, quest preparation and advancement, achievement discovery, and bonus payments. Bonus XP can itself satisfy an XP quest. The reconciliation loop uses `onlyXp=true` when rechecking quests, so it does not increment activity-count quests a second time. It can also discover achievements enabled by the bonuses. A worksheet that assumes exactly one progress update misses this nested chain even though the final result is correct.

Now inspect a hypothetical mistake: a learner passes `tx` to `awardActivity` but forgets it when `addBonusXp` is called. Sequential `await` statements still look tidy. Yet a late rejection can no longer guarantee that the bonus and completion disappear together. On SQLite the escaped write may instead contend with the open transaction; either outcome refutes the assumption that control-flow ordering supplies atomicity. Do not predict that every escape necessarily persists a row on every adapter.

Exercise **SF-02**: annotate every call from completion through quest and achievement helpers with the supplied client. Highlight defaults and identify two places where a future refactor could accidentally fall back to the global client. Exercise **SF-03**: explain why capturing `now` once matters during retry across a day boundary. Separate deterministic classification of this activity from database-generated timestamps such as XP event creation time.

[Advanced index](README.md)
