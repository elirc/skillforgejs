# 07 - Refresh daily quests without rewriting earned history

A quest board combines current profile preferences with historical learning events. Changing a goal or experience level during a day raises a real modeling question: should the application rewrite what the learner already earned? The current implementation preserves progress and completion markers while refreshing selected metadata. This chapter follows that decision through read optimization, goal changes, daily rollover, and payout prevention.

Use [quest templates](../../../src/lib/gamification.ts), [the quest service](../../../src/server/quests.ts), [quest refresh tests](../../../tests/unit/quests-refresh.test.ts), and [the Quest model](../../../prisma/schema.prisma). The worked rows reflect current behavior. Proposed alternative policies are clearly labeled and should not be implemented merely to make the board look more aesthetically consistent.

## Separate template, stored row, and view

A QuestTemplate contains a key, title, target, reward, and tracking kind. The templates depend on goal, experience, and daily XP target. Every goal includes daily XP and clear-reviews quests. Beginners receive a five-review target; other experience values receive ten. The CRUD goal adds two lessons and one coding exercise. The interview goal adds three exercises and one lesson. Other supported goal choices use their own lesson and exercise templates.

A stored Quest adds learner identity, local day, current progress, completion time, and timestamps. Its unique identity is learner plus day plus key. A QuestView returns selected display fields and a completed Boolean derived from completedAt. The view does not derive completion from progress greater than or equal to target. That distinction becomes visible after profile changes: the completion marker represents a past earned decision that is intentionally preserved.

A template is not a row waiting to overwrite the database wholesale. It provides the current metadata for a selected key. A stored row also contains history that should not be reset by a dashboard refresh. When reviewing code that maps one representation to another, inspect the exact update object. Copying an entire template or constructing a fresh row can accidentally erase data whose ownership belongs to earlier activity transactions.

## Why an unchanged board avoids writes

ensureTodaysQuests derives the current local day and a history cutoff. It concurrently obtains templates, today's selected quest rows, and the existence of an expired row. It builds a map by key, then compares title, target, and reward for each current template. When those three metadata fields already match, it skips the upsert. If nothing has expired, it also skips deletion. The resulting board comes from the read and upsert snapshots rather than another full read.

This matters because a page load need not compete with award transactions merely to write the same metadata again. Avoiding redundant writes can reduce SQLite contention while preserving the same visible board. The existing mock-client test checks no upsert, no deletion, and only one findMany for an unchanged board. That is evidence about the service's calls under the fixture, not a direct measurement of database lock duration in a browser session.

The method is not universally read-only. A missing template, changed metadata, or expired history causes writes. Its comment describes an unchanged board as read-only, which is the condition your explanation must retain. A troubleshooting note that labels the entire function a pure query would be misleading, particularly on the first visit of a day or after onboarding settings change.

## A target change can preserve a completed row

Begin with a beginner's clear-reviews row: target five, progress five, and a completion timestamp from the morning. Later the learner changes experience to junior. The current template now requests ten reviews. Refresh updates the title and target to ten while preserving progress five and the completion timestamp. The view therefore says completed true even though progress is below the new target. This exact scenario appears in the quest-refresh tests.

The result is coherent with a history-preservation policy: the learner completed the quest that was assigned when the award was earned. It would be incoherent only if the product promised that completed always means progress meets the latest mutable target. The implementation chooses the former interpretation. Documentation and interface copy should make that policy understandable rather than silently clearing completion to force the numbers into the latter interpretation.

Now consider an incomplete daily-XP quest at progress thirty-seven and target sixty. The learner raises the target to one hundred twenty. Refresh updates metadata and preserves progress thirty-seven and a null completion marker. It does not recompute progress from the XP ledger during refresh. The next appropriate advance step can update the XP-tracked progress from recorded daily XP. Refresh and advancement are separate responsibilities, even though both operate on Quest rows.

| Row field | Before experience change | After refresh |
| --- | --- | --- |
| Key | clear-reviews | clear-reviews |
| Target | Five | Ten |
| Progress | Five | Five |
| Completion timestamp | Morning timestamp | Same timestamp |
| View completed | True | True |
| Title | Clear five reviews | Clear ten reviews |

A proposed alternative could retain the original title and target for completed quests, or create a new assignment version. Either choice would be a product change with migration and display consequences. The exercise is to articulate those consequences, not to declare the current preserved-history rule a bug because two numbers no longer line up as a simple fraction.

## Goal changes add rather than erase same-day rows

Suppose the learner completes hands-on under the CRUD goal and then switches to interview preparation. The shared daily-XP and clear-reviews keys remain. New drill and deep-read templates are added. Earlier build-something and hands-on rows remain in today's map. The existing test expects six rows after this change and retains the completed hands-on row. This preserves evidence of earlier same-day work.

advanceQuests uses the current profile's templates when deciding what to advance. Preserving an old goal's row in the board does not imply that every later activity continues advancing every preserved row. The loop considers current templates, filters by tracking kind, and then looks up their stored rows. An old row may remain visible as history without participating in current template advancement. That is a subtle but important distinction between display population and active rule population.

The service sorts the returned board by key. Do not infer a pedagogical priority from that order. A proposed personalized ranking would need a separate ordering contract and tests. Similarly, the absence of a current template from the initial read is repaired with an upsert; it is not a reason to rebuild and reset every row. The partial-board test checks that only the missing hands-on quest is created while existing progress remains intact.

## Advancement uses two different kinds of progress

Activity quests increment by one for a matching activity and cap at the stored target. XP quests set progress from the sum of today's ledger amounts, also capped at the stored target. Incrementing the daily-XP quest by the base award would miss bonuses; incrementing an activity quest during bonus reconciliation would count one activity repeatedly. The distinction between absolute and incremental progress is central to the design.

The onlyXp flag restricts the reconciliation pass to XP-tracked templates. Completed rows are skipped by their completion timestamp. When a row first reaches its target, the service writes the completion time and returns a descriptor for payout. A later pass sees the marker and does not return it again. The caller pays the returned descriptors within the same award transaction, so the marker and its reward are coordinated by that owner.

A failed review still calls awardActivity with review kind and false correctness. The base XP is reduced, but the quest advancement matches the activity kind. The clear-reviews target counts processed review activity in this path, not only correct answers. If a proposed policy requires only correct reviews, that policy would need an explicit parameter or different condition; a title saying clear reviews does not implement a correctness filter by itself.

## Local-day rollover and retention

The quest identity includes the local day, so a new day creates a new set of rows even if the keys and profile are unchanged. Recent earlier days remain. The service looks for history whose day string is strictly less than the computed cutoff and deletes it only when such a row exists. A row exactly at the cutoff is retained. Deletion is scoped to the supplied learner, and the tests include another learner's expired-looking row to check that boundary.

The cutoff is constructed by subtracting thirty fixed twenty-four-hour durations from now and then deriving a local date key. That is the current algorithm. Do not paraphrase it as a formally specified calendar-month policy or assume it is identical to subtracting thirty local calendar dates at every timezone boundary. The next chapter explores why milliseconds and local dates can differ near clock changes.

The view's completion Boolean is derived from a nonnull timestamp, and the returned snapshots avoid a redundant reread. In a concurrent environment, another operation can still change rows after those snapshots are obtained. The method does not return a magical permanently current board. A UI can refresh or invalidate views when relevant actions finish, but the freshness guarantee must be expressed in terms of actual reads and update events.

## Independent practice

Exercise EC07-A, profile transition, is worth eight points. Draw the beginner-to-junior review quest transition and a daily XP target increase in the same board. Identify exactly which metadata fields change and which history fields remain. Explain why completed true at progress five and target ten is consistent with the implemented rule. Include the exact update-field set in your evidence.

Exercise EC07-B, population split, is worth six points. Start with four CRUD quests, complete hands-on, and switch to interview. List the six displayed keys and identify which current templates can advance for the next exercise. Explain why display retention is not equivalent to continued advancement under every former goal. Keep this reasoning separate from whether a completed row can pay again.

Exercise EC07-C, retention boundary, is worth six points. Design four rows: today's row, a row exactly at the cutoff, a row before the cutoff for this learner, and an equally old row for another learner. Predict which is removed and the number of delete calls across two unchanged refreshes after cleanup. Explain what the mock test proves and what a real database integration check would add.

A strong submission accounts for both performance and history semantics. Continue with [deterministic time](08-DETERMINISTIC-TIME-AND-SCHEDULING.md), then consult [the separated answers](SOLUTIONS-05-10.md). Do not replace a preserved completion marker with a recomputed Boolean merely to simplify your worksheet.
