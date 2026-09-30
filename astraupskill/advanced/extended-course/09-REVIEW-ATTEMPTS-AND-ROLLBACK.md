# 09 - Preserve the difference between a wrong answer and a failed save

A review can be educationally unsuccessful yet successfully persisted. It can also be graded correctly and then fail to save. Those outcomes require different learner feedback and different database assertions. This chapter follows the ReviewState, Attempt, Progress, Quest, and XP projections together, with particular attention to rejection, rollback, and repeat invocations. It builds on the grading rules without reusing them as a substitute for persistence evidence.

The main sources are [review.ts](../../../src/server/review.ts), [review integration tests](../../../tests/unit/review-grading.test.ts), [actions.ts](../../../src/server/actions.ts), [the schema](../../../prisma/schema.prisma), and [the scheduler](../../../src/lib/srs/scheduler.ts). The integration scenarios described here exist in the repository, but a description of their assertions is not a claim that you ran them. Use the owned helper from the next chapter when you need fresh database evidence.

## Begin with a state, not just an answer

A ReviewState belongs to a learner and a knowledge item. It includes dueAt, stability, difficulty, interval, lapses, repetitions, lastReviewedAt, and lifecycle state. An Attempt records a response, derived correctness, effective recall, duration, and timestamp. Progress and XP events record reward consequences. These are different representations of one review event: current scheduling state, historical evidence, and reward accounting.

Suppose the initial review row is new, with zero repetitions and lapses, no lastReviewedAt, and a due date from yesterday. The stored MCQ answer is const. A response of let with requested recall good is wrong under the pure comparison. The service changes the effective recall to again, schedules the near-term retry, writes an incorrect Attempt with AGAIN, and calls the award pipeline with false correctness. The operation can commit successfully even though the answer was incorrect.

That committed wrong answer has positive educational evidence: the learner attempted retrieval and needs another review. The current base reward is two at the fixture's initial streak, rather than the full eight. A sufficiently low daily target can still produce a quest bonus. Therefore neither nonzero total XP nor a successful HTTP-like action return proves that the answer was correct. Use the explicit correct result and the stored Attempt fields for that claim.

## Trace the three versions of recall

The browser submits a requested recall rating. The grading service derives correctness from the stored item and appropriate grading path. It then chooses an effective recall: requested recall for a verified correct response, or again for an incorrect one. The scheduler consumes that effective recall, and the Attempt stores its uppercase form. Naming these stages prevents a report from suggesting that an easy button overrides a wrong answer.

The returned result includes updated state, summary, correct, and expected. The action returns a different projection: the summary spread together with correct and expected. It does not forward the full scheduling row. If a proposed browser feature needs the next dueAt immediately, inspect whether another query supplies it or change the action contract deliberately. Do not silently assume that all fields available inside the service are available to the component.

A correct response with requested again becomes an incorrect review outcome by the explicit rule. That can look surprising if you focus only on the answer string. It reflects the product's choice that again communicates unsuccessful recall even when the provided response text matches. Tests should include both a wrong answer with a confident rating and a right answer with again, because they exercise different reasons for the same effective rating.

## Compare success and rollback projections

In the existing late-failure fixture, the test calls the service with a correct answer and easy rating, then throws from beforeCommit. The promise rejects. The state remains at its original due date with zero reps and lapses, NEW lifecycle, and null lastReviewedAt. Attempt, XP, and quest counts remain zero, and progress XP remains zero. Those assertions show that the reschedule, attempt history, and award work belong to one transaction.

A stronger proposed regression projection can capture every relevant state field, including stability, difficulty, interval, and timestamps, before invoking the failure. Comparing the complete normalized projection afterward reduces the chance that a future field mutation escapes a narrow assertion. However, do not include nondeterministic ordering in a deep equality check accidentally. Sort row collections by stable identifiers and decide whether exact timestamps are part of the invariant being tested.

| Outcome | Attempt row | Scheduling change | Base review XP | Service result |
| --- | --- | --- | --- | --- |
| Wrong answer saved | Incorrect, effective AGAIN | Near-term review | Reduced practice award | Returned correct false |
| Correct answer saved | Correct, requested successful rating | Future schedule | Full review award | Returned correct true |
| Late transaction failure | No new row | Baseline retained | No new committed award | Rejected promise |
| Unknown or other learner's state | No new row | No target mutation | No new award | Rejected promise |

The last row depends on the scoped lookup. The initial source query includes both state id and user id. The transaction rereads by those identifiers as well. The existing test supplies someone-else against the fixture's review row and expects rejection with no attempt. This is a service-level ownership check in a local-learner product. It should not be inflated into a claim that the whole application implements multi-user authentication or a remote authorization system.

## Response representation affects history

The service stores null or undefined response input as Prisma.JsonNull. Other inputs are passed as JSON values under the input type assertion. This records what the service received rather than replacing every response with an answer string. A later history viewer or export therefore needs to understand that responses can have different shapes, including strings, arrays, or objects. The grading helper's compatibility support is one reason those shapes exist.

A proposed audit tool should preserve the original response while showing the derived verdict and effective recall separately. Rewriting old responses into a normalized correct-answer string would destroy evidence of the learner's mistake. Likewise, changing historical effective recall to the originally requested rating would misrepresent the scheduling decision that actually occurred. Data cleaning requires a declared semantic goal, not merely a desire to make every row look uniform.

The duration field also comes from the input. Through the server action it is normalized by durationMsSchema; direct service tests can supply their own value. It is useful for describing the submitted event but not proof of uninterrupted attention. A review history report that ranks learners by this value would be an entirely different product decision and would need a stronger interpretation of the measurement than the local trainer currently establishes.

## Repeated review calls are repeated events

Unlike LessonCompletion, Attempt does not use a unique learner-and-item pair to forbid another attempt. Repeating an accepted review call can increment repetitions again, create another history row, and award another review activity. That is appropriate for genuine repeated learning events. It also means a proposed browser retry after an uncertain response cannot borrow completion's same-key semantics without further design.

Separate an internal busy retry from an external repeated invocation. The internal helper repeats a failed transaction operation, which should have rolled back its writes. An external repeat after an unobserved successful commit is another call and can represent another event. To make an uncertain-response recovery idempotent for review submissions, a proposed design might introduce a command identity and persist its result. Such a change would require schema, caller, storage, and compatibility work; it is not already supplied by the reviewStateId.

A good proposed test records the first commit, drops its response, and repeats with the same proposed command identity. The desired future invariant might be one Attempt and one scheduling transition. Without that new identity mechanism, describe the existing behavior honestly and design the interface to avoid pretending an unknown outcome is definitely a failed save. Uncertainty is a state to represent, not a reason to manufacture confidence.

## Code grading adds a pretransaction phase

For eligible CODE responses, executable grading occurs before the write transaction and its Boolean result is captured. A compile exception or runtime infrastructure exception at that stage can stop the operation before scheduling writes begin. An ordinary returned failing verdict can instead proceed as an incorrect review with effective again. This distinction is essential when deciding whether the learner should correct their program, try again later, or inspect an infrastructure problem.

The stored item is read again inside the transaction. The implementation does not bind the earlier executable verdict to an explicit immutable content version in the reviewed path. A concurrent authoring update is consequently a separate consistency scenario, already identified in chapter three. A proposed test could change the item between pregrading and persistence under a controlled seam, but it would need an intentional test mechanism and a clearly stated desired contract.

Do not move expensive execution under a write transaction simply to eliminate one uncertainty without considering lock time and failure isolation. Alternative designs include checking a version after execution or refusing to persist a verdict when the item changed. Each has tradeoffs. The engineering exercise is to write down what an Attempt is evidence of: an answer to which item version, graded by which tests, at what logical time.

## Independent practice

Exercise EC09-A, outcome classification, is worth six points. Classify a wrong answer with easy, a right answer with again, a correct answer followed by a late exception, and a request for another learner's state. For each, predict whether an Attempt is committed, whether scheduling changes, and what correctness evidence a caller can use. Do not treat all red interface states as the same backend outcome.

Exercise EC09-B, rollback projection, is worth eight points. Design a full before-and-after snapshot for a late review failure. Include scheduling fields, attempt history, progress, XP events, quests, and earned achievements if your fixture installs them. Explain sorting and timestamp choices. Identify one regression that the existing narrow row-count assertions alone would fail to detect, while acknowledging the additional state assertions already present in the actual test.

Exercise EC09-C, uncertain response, is worth six points. Draft a proposed command-identity design for review recovery. State where identity originates, what is persisted, how duplicate calls retrieve a prior result, and which source contracts would change. Contrast this proposal with the current use of reviewStateId. No application edit is required; the deliverable is a precise design and a commit-then-response-loss experiment.

Finish with a short incident note that distinguishes a saved incorrect review from a failed persistence attempt. Continue with [fixture ownership and command selection](10-OWNED-FIXTURES-AND-TEST-EVIDENCE.md). Compare your answers with [the separated solutions](SOLUTIONS-05-10.md) after writing the state projections yourself.
