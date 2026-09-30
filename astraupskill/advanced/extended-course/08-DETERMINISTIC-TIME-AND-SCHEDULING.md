# 08 - Make time assumptions explicit and reproducible

Time-related failures often look random because the test never specified which meaning of time it intended. Skillforge uses an injected logical activity time, local calendar days, elapsed milliseconds, and database-generated timestamps in different places. This chapter separates those meanings, calculates scheduling outcomes, and designs reproducible boundary experiments. You need basic Date operations and the XP and quest distinctions from the preceding chapters.

Read [the scheduler](../../../src/lib/srs/scheduler.ts), [local-day and streak rules](../../../src/lib/gamification.ts), [review persistence](../../../src/server/review.ts), [award persistence](../../../src/server/gamification.ts), [duration normalization](../../../src/lib/activity-duration.ts), and [scheduler tests](../../../tests/unit/srs.test.ts). An installed scheduling library in package metadata does not establish which algorithm this source executes. The inspected scheduleReview function contains its own explicit formulas.

## Four clocks, four questions

Logical activity time answers when this learning event should count. Completion and review capture now once before their transaction retries and pass it into related helpers. Wall-clock execution time answers how long processing actually took. A timer waiting during contention measures that second quantity, but it need not change the logical date of the activity. Database default timestamps answer when a particular row was inserted according to the database's default expression. Local calendar keys answer which learner day groups an event.

These values can agree in an ordinary run and differ in a deterministic test. Review attempts and completion rows explicitly use the injected now for createdAt. XP events in the inspected award code use the derived day key but rely on the schema's default createdAt instead of passing now. Therefore a fixture with a historical injected date can produce a day field in the past and a createdAt timestamp at test execution time. This is a current source detail, not a recommendation to infer one from the other.

A test should assert the field that represents its requirement. For deterministic review seeding, compare dueAt with injected now. For daily reward grouping, compare day with dayKey(now). For a claim that every event timestamp exactly equals the logical activity time, first inspect whether that is actually implemented. Otherwise the test will encode a stronger guarantee than the code and its design currently provide.

## Calendar days are not fixed durations

dayKey reads local year, month, and date components. A timestamp near UTC midnight can belong to the previous or following local date depending on timezone. The function deliberately does not slice an ISO string. A portable fixture can construct a local date using numeric components when testing a local-day rule, or use an explicit timestamp together with a controlled timezone when testing the conversion itself.

daysBetween takes local midnights, subtracts their timestamps, divides by a fixed day duration, and rounds. Around a daylight-saving transition, adjacent local midnights can be twenty-three or twenty-five hours apart. Rounding maps those ordinary differences to one calendar-day step. This describes the implementation; it is not a proof for every historical timezone transition or extreme date input. Bound your tests to the environments and assumptions you intend to support.

The scheduler's successful recall path copies now and advances its local date by the chosen interval using setDate. Its failed recall path adds exactly ten minutes in milliseconds. These represent different policies: successful reviews are placed a number of local calendar days ahead, while a failed review returns after a short elapsed duration. Replacing one with the other during refactoring can shift an appointment's local clock time around daylight-saving boundaries.

For an optional controlled experiment, run a fresh Node process with timezone America/Los_Angeles and choose noon on March seventh, twenty twenty-six. Adding one local day crosses the spring transition and yields noon the following day after twenty-three elapsed hours. Adding exactly twenty-four hours yields a different local clock time. The proposed experiment must record the timezone and process environment; otherwise a UTC machine can produce a different observation without any defect in the helper.

## Derive one scheduling row completely

Start from stability zero, difficulty five, zero repetitions, zero lapses, and new state. For good recall, the score weight is two. Difficulty decreases by zero point fifteen to four point eighty-five. Since the previous stability is not positive, the formula uses a base of one. Stability becomes one times two point one, plus five point fifteen times zero point twelve, which totals two point seven one eight. The interval rounds to three days, repetitions become one, and the lifecycle becomes review.

For hard recall from the same baseline, difficulty increases to five point eight. Stability becomes one point five five plus zero point five zero four, or two point zero five four. The interval rounds stability times zero point seven to one day. The lifecycle is learning because the successful interval is at most one. Hard is not the same as incorrect: it still follows the successful scheduling path when the service verified a correct response.

For again, difficulty also becomes five point eight, stability shrinks to zero point four five, lapses increase, interval becomes zero, and dueAt is exactly ten minutes after now. The lifecycle is relearning. The initial state label does not prevent that transition. For easy, difficulty becomes four point five five, stability becomes three point three zero four, and multiplying by one point five five rounds to a five-day interval.

| Recall from the fresh state | Stability | Difficulty | Interval | Lifecycle |
| --- | --- | --- | --- | --- |
| Again | 0.45 | 5.8 | Zero | Relearning |
| Hard | 2.054 | 5.8 | One | Learning |
| Good | 2.718 | 4.85 | Three | Review |
| Easy | 3.304 | 4.55 | Five | Review |

The first installment's real-helper prediction runner checks these values. They are not an assertion that the interval sequence stays constant after repeated reviews. The next call starts from the updated stability, difficulty, repetitions, and lapse history. A learning worksheet should carry the state forward instead of repeatedly calculating every event from the fresh baseline.

## Clamps and strength projections

Difficulty is clamped between one and ten. Successful stability is clamped between one and three thousand six hundred fifty, while failed stability has a lower floor of zero point four. The interval formulas also impose minimums for successful recalls. These bounds prevent certain runaway or degenerate results, but they do not replace validation of every possible malformed persisted state. An input containing nonfinite numbers raises a separate data-quality question.

conceptStrength computes a normalized projection from time until due and stability, clamps it between zero and one, and rounds to a percentage. At due time, positive stability of at least one gives a midpoint value of fifty under the formula. Far enough overdue it approaches zero; sufficiently far before due it reaches one hundred. This is an application heuristic, not a directly measured probability that a human will remember an answer.

When explaining mastery to a learner, distinguish the stored scheduling state from this derived display value. The same stored row can produce a different strength tomorrow because now changed, even without another review. A snapshot test that expects a fixed percentage while allowing the real clock to advance will eventually become misleading or fail. Supply the observation time explicitly.

## Streaks have their own transition system

applyStreak compares the last active local day with now. A missing prior activity starts at at least one. The same day does not increment an existing streak. A one-day gap extends it. A two-day gap can consume one freeze to cover one missed day and extend the streak. A longer gap resets the current streak to one even when freezes remain. The longest streak remains the maximum of its prior value and the new current value.

A negative gap receives a defensive branch that preserves at least one and does not mark a normal extension. applyActivityProgress then records now as lastActiveDate in its returned outcome. This behavior deserves explicit investigation if clocks move backward or imported data lies in the future. Do not describe it as a complete clock-skew correction policy merely because the branch avoids a negative streak.

The order of operations connects this chapter to XP accounting. The resulting streak determines the multiplier for the current activity. Multiple activities on the same day can each receive that day's multiplier without incrementing the streak repeatedly. A repeat completion bypasses the award pipeline through noAwardSummary, so its handling differs from another genuine activity on the same day.

## Recorded duration is a separate input

durationMsSchema accepts finite nonnegative numbers, rounds them, and caps the stored duration at one day. This protects ordinary long-lived or idle tabs from making an otherwise valid answer impossible to save through an oversized duration. It does not prove that the learner actively worked for the reported duration. The number comes through a client-facing input boundary and should not be presented as an independently verified measure of attention.

The server action applies this schema before invoking the review service. A direct service call in a test bypasses that action-level validation unless the test applies it itself. This is a recurring lesson about layer-specific guarantees: the existence of a validation helper does not mean every possible call site automatically receives its protection. A proposed service-level invariant would need enforcement at that service boundary.

## Independent practice

Exercise EC08-A, clock inventory, is worth six points. Classify review dueAt, attempt createdAt, XP day, XP createdAt, and durationMs by their source of time. Explain which values should match an injected historical now in the inspected code and which should not be assumed to match. Include one assertion that would be invalid because it compares different meanings of time.

Exercise EC08-B, scheduler derivation, is worth eight points. Recalculate hard and good from a fresh state, then calculate one again transition starting from the good result. Track repetitions and lapses as well as stability and difficulty. Use a tolerance for floating-point comparisons but exact integer and lifecycle assertions. Explain why the second transition must not reset to the original baseline.

Exercise EC08-C, calendar experiment, is worth six points. Specify a timezone-controlled spring-transition experiment comparing setDate with fixed-millisecond addition. Record initial and resulting local timestamps and elapsed hours. Label it proposed until executed. Add a streak case for exactly one missed day with one freeze and another for a longer gap with two freezes.

Continue with [review persistence](09-REVIEW-ATTEMPTS-AND-ROLLBACK.md). The [solutions](SOLUTIONS-05-10.md) explain the calculations separately from the interface interpretations, so you can assess both numerical accuracy and honest claims about what the values mean.
