# Before/after worksheets for completion and XP

Use the [schema](../../prisma/schema.prisma) to identify keys before reading assertions. `LessonCompletion` is unique on user and lesson; `ReviewState` is unique on user and knowledge item; `Quest` is unique on user, day, and key; `UserAchievement` is unique on user and achievement. `Progress` has one row per user. The XP ledger is a sequence of activity and bonus events, so the proof of one award cannot be reduced to a uniqueness constraint on `XpEvent` alone.

The current fixture creates one learner with progress XP zero, a daily goal of one, an active lesson with two knowledge items, and a `first-forge` achievement definition worth ten. The definition is setup data, not an earned user-achievement row. Keep those two tables separate. Read the live reward definitions to calculate amounts; do not import the teaching model's convenient twenty-XP constant into a production assertion.

## Worksheet A: first completion

| Persistence surface | Before fixture action | After accepted completion | Evidence to capture |
|---|---|---|---|
| LessonCompletion for learner/lesson | 0 | 1, with captured creation time and assisted flag | Unique key and stored row |
| ReviewState for two active items | 0 | 2, both due at captured now | Item IDs, due dates, initial state |
| Progress | Existing row, XP 0 | Updated XP, level and activity state | Full relevant projection, not XP alone |
| XpEvent | 0 | One lesson event; qualifying quest/achievement events | Kind, amount, day, detail |
| Quest | 0 fixture rows | Today's templates with appropriate progress | Key, target, progress, completedAt |
| UserAchievement | 0 | Qualifying earned link | Achievement ID and learner ID |
| Achievement definition | 1 | Same definition | No accidental duplication |

Before seeing the solution, fill the amount column for each XP event from the code. Reconcile the sum against `Progress.xp` for this zero-XP fixture. For an already active user, compare deltas against the initial progress and initial event set; an unconditional equality with the sum of only today's events is wrong because lifetime XP and daily XP are different quantities.

## Worksheet B: duplicate and concurrent calls

Start from Worksheet A's committed state. A duplicate returns `newlyCompleted=false`, zero newly earned/bonus XP, and empty newly completed quest/achievement arrays. Capture the entire relevant row projection again. Completion count stays one; review rows stay two; no second lesson event appears. The existing test races two calls and checks one true and one false result, then repeats once more. It proves those outcomes for the fixture, not a guarantee about how every database adapter schedules every possible race.

## Worksheet C: late rejection

Reset to the seeded pre-action state. Throw in `beforeCommit`, after the nested award path has run. Completion, review states, XP events, quest rows, and earned achievements return to their pre-action state. The seeded progress row remains with XP zero, and seeded content/achievement definitions remain. "Everything is empty" is not the right assertion: setup data predates the transaction and must survive.

Exercise **SF-04**: copy the three worksheets into a notebook and add a column for a pre-existing quest with progress one. Specify what rollback should preserve without assuming an empty database. Exercise **SF-05**: design a normalized projection that ignores nondeterministic generated IDs but preserves relationships, bonus detail, and all counters. Explain why comparing only row counts can miss a double award balanced by an unrelated deletion.

For the assisted flag, distinguish storage from policy. Completion stores it, but the current completion call still awards the lesson activity. A proposal to reduce assisted rewards is a new product rule and needs its own specification; do not quietly assume that behavior exists.

[Advanced index](README.md)
