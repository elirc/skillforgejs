# Solutions and review notes for chapters 05-10

This guide assesses eighteen exercises worth one hundred twenty points. Save your ledgers, predictions, and command choices before reading the answers. Full credit requires both a correct outcome and a defensible explanation of the source boundary. A test report that overstates its evidence loses credit even when its arithmetic happens to be right.

## Hints before full solutions

For chapter five, annotate the final summary reads as carefully as the writes. Inspect the default client in every helper signature and the actual argument at each call site. Count the first attempt as part of the total budget. Keep the busy classifier separate from completion's unique-conflict interpretation.

For chapter six, calculate the resulting streak before multiplying the activity award. Distinguish the eligibility of an achievement key from the presence of its database definition. Read the count query behind reviewReps before treating the name as a sum. For chapter seven, derive completed from its stored marker and compare the metadata-only update fields with the historical fields that remain untouched.

For chapter eight, identify which Date is passed explicitly and which timestamp comes from a schema default. Carry the entire scheduling result into the second transition. For chapter nine, distinguish an incorrect answer that commits from a correct answer whose transaction rejects. For chapter ten, ask who created the database and what evidence the selected command can actually produce.

## EC05-A: the client ledger

awardActivity receives a client and uses it for the initial progress upsert, the progress update, and the base XP event. It passes that client to ensureTodaysQuests and advanceQuests. Each bonus call receives the same client; addBonusXp uses it for both progress updates and its event insertion. unlockAvailableAchievements receives the client, passes it to collectAchievementStats, and uses it for definition lookup, earned-relation lookup, and relation creation.

collectAchievementStats uses the client for progress, reviewed-card count, completion count, distinct solved problems, distinct hard solved problems, and completed quests. The final progress read and daily XP sum also use the supplied client. A complete ledger therefore includes decision reads and final projections rather than only mutation calls. Omitting the client from a helper with a global default changes the ownership of that helper's operations.

Award four points for the main award edges, two for nested bonus and achievement queries, and two for summary reads plus a plausible omission. The answer should not claim that indentation or an imported global automatically joins an interactive transaction. A diagram without client expressions is a useful outline but not a completed ownership audit.

## EC05-B: attempt counts and preserved failures

Busy followed by success calls the operation twice, waits once for ten milliseconds, and returns the successful value. Two busy failures followed by success call it three times and wait ten then twenty milliseconds. An unrelated failure after one busy failure calls it twice, waits only after the first failure, and throws the second error object unchanged. A plain Error containing lock words is not a recognized Prisma known request error and fails on its first call without waiting.

The default budget includes the initial attempt. If the third call is still busy, its error is rethrown; there is no fourth call. None of these retry decisions alone produces newlyCompleted false. That response belongs to completion's separate recognized uniqueness catch. Allocate one point for each of the four sequence predictions and two for error identity and classifier separation.

A particularly good answer notes that a fake operation can prove this helper's behavior without proving the timing of a real SQLite lock. The operation function is the boundary under test. To test database contention itself, a separate fixture would need controlled competing transactions and observations of actual engine behavior.

## EC05-C: a deliberately escaped operation

One acceptable mutation removes the supplied transaction client from a nested quest helper. In a teaching model, route that helper's write into the outer committed store while other writes use a staged copy. Throw after that write and discard the staged copy. The expected failing assertion compares the full store with its baseline and detects the escaped quest or XP effect despite absent completion rows.

A real service regression test should use the actual late-failure seam and owned database rather than claim the model reproduces SQLite. The model proves that independent storage ownership defeats the intended rollback construction. It does not establish whether a real escaped client would commit, block, or time out under a particular SQLite schedule. A missing read-client argument can instead base a decision on another visibility boundary even when writes remain staged.

Allocate two points for a clear mutation, two for a comprehensive late-failure assertion, and two for the model limitation and read/write distinction. Merely throwing before the broken helper runs does not expose the defect and should not receive the assertion points.

## EC06-A: arithmetic at the boundaries

A correct lesson awards thirty-five at streak four, thirty-nine at streak five, forty-two at streak ten, and fifty-three at streak thirty. The last case uses the one-and-a-half cap and rounds fifty-two point five. At seventy-four XP the level is one; seventy-five is level two; two hundred ninety-nine remains level two; three hundred is level three. The level curve begins at zero for level one and seventy-five for level two.

The current activity first computes its streak outcome, so extending four to five applies the multiplier for five to that same activity. This is why a previous-state-only worksheet produces the wrong base amount. Award three points for award calculations, two for levels, and one for ordering. A correct final level with an incorrect XP calculation is not full credit because another starting balance could expose the hidden error.

## EC06-B: catalog assumptions change the total

Without installed achievements, the first successful exercise gives twelve base XP, twenty from hands-on, and twenty from the daily goal reached during reconciliation. The total and daily total are fifty-two from a zero baseline, and bonusXp is forty. This is the behavior represented by the existing content reliability fixture after its achievement cleanup.

With only First Forge installed and otherwise the same conditions, the first two events reach thirty-two. The daily goal bonus brings the total to fifty-two. The next achievement check can then create First Forge and pay ten. Total and daily XP become sixty-two, while bonusXp becomes fifty. This is a prediction derived from the inspected orchestration and stated catalog, not a claim that the existing fixture installs that achievement.

Award three points for each complete ledger and two for distinguishing existing test evidence from the derived scenario. Do not omit the installed-row condition: pure eligibility does not itself create an Achievement definition. The evidence should also state that no earlier activity or streak multiplier changes the baseline.

## EC06-C: count the right population

One card reviewed fifty times contributes one to the service's reviewed-card statistic because it counts ReviewState rows with reps at least one. Fifty different reviewed cards contribute fifty. One problem with ten passing submissions contributes one distinct solved problem, while ten different passed problems contribute ten. The hard-problem subset additionally depends on each problem's difficulty filter.

An apparently eligible achievement may be unpaid because its definition row is absent, because it was already earned, or because the statistic was misunderstood. Inspect eligibility, installed definition, and earned relation as separate facts. Award two points for review population, two for problem population, and two for the missing-definition diagnosis. The exercise is designed to prevent a variable name from overriding the query that actually computes it.

## EC07-A: preserve the earlier completion decision

The completed clear-reviews row changes title and target from the five-review template to the ten-review template. Its progress remains five and its completedAt remains the original timestamp. The view remains completed true because it derives that Boolean from the timestamp. The incomplete daily-XP row changes title and target to the new goal while preserving progress thirty-seven and its null completion marker.

The exact metadata update fields are title, target, and xpReward. History fields are absent from that update. This explains why the board can contain a completed row whose progress is below its newly displayed target. Award three points for each transition and two for the field set and policy explanation. An answer that clears completedAt may describe a possible alternative product policy, but it is not the current behavior asked for here.

A useful design discussion recognizes a presentation consequence: learners may need copy that explains preserved completion. That discussion should not rewrite the answer into an unsupported claim that progress is silently increased to meet the new target. The code preserves both the earned marker and the existing count.

## EC07-B: display and advancement populations

The displayed keys after switching from CRUD to interview are daily-xp, clear-reviews, build-something, hands-on, drill, and deep-read. The two new interview keys are added; earlier same-day rows remain. The current interview template set includes daily-xp, clear-reviews, drill, and deep-read. For an exercise activity, drill advances incrementally and daily-xp is considered from the ledger; the other current tracking kinds do not match that exercise.

The old hands-on row is preserved as history and was already completed in the scenario. The old build-something row is also retained, but it is not a current template for future interview-mode lesson advancement. Completed rows are skipped for repayment. Award two points for the six keys, two for the active exercise rules, and two for distinguishing history retention from ongoing rule participation.

## EC07-C: strict cutoff and learner scope

Today's row remains. A row exactly at the computed cutoff remains because the predicate uses strictly less than. The earlier row for this learner is deleted. The equally old row for another learner remains because userId is part of the predicate. The first refresh performs one delete call when it finds expired history; the next unchanged refresh finds none and adds no second deletion.

The mock test proves selected call arguments, conditional deletion, and the fake client's resulting rows. A real integration check would exercise Prisma query translation and actual stored constraints or transaction participation. Allocate three points for the row outcomes, one for deletion count, and two for that evidence distinction. Do not claim that a fake client's filtering alone certifies database concurrency.

## EC08-A: identify the time source

Review dueAt is derived by the scheduler from injected logical now and the effective recall. Attempt createdAt is explicitly set to that same logical now. XP day is derived from dayKey(now). In the inspected award insertion, XP createdAt is left to the schema default, so it should not be assumed equal to a historical injected now. durationMs is a separately supplied duration normalized at the action boundary.

A test asserting that every XP createdAt equals an old injected activity timestamp would encode a guarantee the current insertion does not provide. A correct deterministic daily-grouping assertion compares XP day to the expected local day key instead. Award one point for each of the five classifications and one for the invalid-assertion explanation. The exercise separates sources of time without declaring the current choice universally right or wrong.

## EC08-B: carry the state forward

Fresh hard recall produces difficulty five point eight, stability two point zero five four, interval one, one repetition, zero lapses, and learning state. Fresh good produces difficulty four point eighty-five, stability two point seven one eight, interval three, one repetition, zero lapses, and review state. Those are separate predictions from the same fresh baseline.

Applying again to the good result gives difficulty five point sixty-five within floating representation tolerance. Stability becomes two point seven one eight times zero point forty-five, or one point two two three one. Repetitions become two, lapses one, interval zero, and state relearning. The next due date is ten minutes after the second event's supplied now, not necessarily ten minutes after the original event if the caller advanced time.

Allocate two points for each fresh row, three for the second transition, and one for time and tolerance handling. Resetting stability to one before the second transition is wrong because the previous positive stability is part of the input. Exact equality is appropriate for integer counters and the lifecycle label; a small numerical tolerance is appropriate for the floating calculations.

## EC08-C: calendar policy under a controlled timezone

With America/Los_Angeles explicitly selected, noon on March seventh, twenty twenty-six plus one local calendar day is noon on March eighth. The spring clock transition makes the elapsed duration twenty-three hours. Adding twenty-four elapsed hours instead reaches one in the afternoon locally. A UTC process would not demonstrate the same offset change, which is why timezone belongs in the recorded experiment.

For streaks, a two-day gap with one freeze extends the current streak by one, consumes that freeze, and reports freezeUsed true. A longer gap resets the current streak to one while retaining unused freezes and the historical longest streak. Award two points for controlled calendar predictions, two for the fixed-duration comparison, and two for the streak outcomes. The chapter's experiment remains proposed until an actual run is recorded; the companion time lab provides a bounded executable version.

## EC09-A: outcome classification

A wrong answer with easy commits an incorrect Attempt with effective AGAIN and the corresponding schedule and reduced award when persistence succeeds. A right answer with again also commits an incorrect review outcome by the explicit again rule. A correct answer followed by a late exception commits no new Attempt and leaves the prior schedule and reward state intact. Another learner's state is rejected by the scoped lookup before a valid attempt can be recorded.

Use the service's derived correct result and Attempt fields for correctness, not the mere existence of XP or an action response. Award one point for each scenario's persistence prediction and two for correctly separating correctness from successful saving. A saved wrong answer is useful history, while a failed save requires recovery or diagnosis rather than a fabricated historical attempt.

## EC09-B: a full rollback projection

Capture the review row's id, user and item links, due date, stability, difficulty, interval, lapses, repetitions, last-reviewed timestamp, and lifecycle. Include timestamps if the chosen all-fields-unchanged invariant requires them. Capture attempts, progress, XP events, quests, and earned achievements in deterministic order for the relevant learner. Inject the failure after the award path and compare the normalized projection with the baseline.

A count-only assertion can miss an updated due date, changed progress XP, or altered quest completion marker because no extra row is required for those defects. The existing test already checks several state fields, dueAt, and XP, so describe your stronger projection as additional coverage rather than pretending the current test only counts rows. Allocate four points for the projection, two for ordering and timestamp choices, and two for a plausible missed mutation with an accurate reading of existing coverage.

## EC09-C: a proposed idempotent review command

One acceptable proposal generates a command identifier before submission, persists it with the committed review outcome, and enforces uniqueness for that command under the intended learner scope. A repeated call retrieves the prior outcome rather than scheduling and awarding again. The identifier must remain stable across a response-loss retry; generating a fresh identifier on every button click would not solve the specified uncertainty.

This would change the caller payload, action validation, persistence model, service transaction, and tests. reviewStateId alone is not a command identifier because genuine future reviews of the same card must remain possible. Test by committing the first operation, withholding its response, and repeating the same command id. Allocate two points for identity lifecycle, two for atomic storage and result retrieval, and two for changed contracts and the experiment. This is a design answer, not implemented product behavior.

## EC10-A: select the smallest sufficient boundary

For cloze normalization, select the pure grading suite and relevant prediction cases; no database is required. For quest metadata refresh, select quests-refresh, whose fake client exposes update arguments and retained fields. For completion rollback, select the owned completion launcher so the assertions execute against its disposable SQLite database. A pure test cannot establish the last claim, and a mock refresh test cannot establish real lock behavior.

Award two points for each command choice with ownership and limitation. Alternative commands receive credit if they truly select the needed evidence without mutating application storage. A broad command can be valid but still requires reporting which relevant suites ran and which skipped. Command length is not a measure of test quality.

## EC10-B: report outcomes without inflation

The eight-test pure run supports the selected grading and scheduling assertions in its environment; it does not establish SQLite rollback or browser behavior. An ordinary run that skips guarded completion tests supports the observation that the ownership gate prevented their execution; it provides no passing completion assertions. The deliberate escape model's expected failure supports the claim that its invariant detects the injected outer-store write.

Each card should include the exact project-root command, observed exit and counts, the boundary exercised, and the key limitation. Allocate two points per card. An expected failure report must name the assertion or mismatch that was intended; an unrelated syntax error would not satisfy the experiment merely because it also exits nonzero.

## EC10-C: ownership cannot come from a filename

A developer database named test.db can still contain valuable learner work. Deleting users there without proven ownership is inappropriate. The replacement design creates a unique temporary directory, constructs the database path within it, overrides child environment values, and supplies a matching ownership marker. The suites independently check the URL, marker, parent directory, and prefix before destructive fixture setup.

Cleanup verifies the resolved directory remains within the expected temporary parent before removing it. The setup and cleanup operate on the same known-owned resource. Allocate two points each for creation, environment propagation, suite checks, and bounded cleanup with the filename critique. The design should be concrete enough that a reviewer can identify the exact path being created and later removed without exposing unrelated environment values.

## Synthesis assessment

For an oral review, choose one changed premise from each chapter: a dropped client argument, a newly installed achievement, a higher quest target, a historical logical time, a lost review response, and a skipped integration suite. Explain how the conclusion changes and which source or experiment would settle the question. This transfer exercise is more valuable than memorizing the worked totals.

Keep the source claims, proposals, and observed runs in separate parts of your evidence notebook. A future implementation can change one of these contracts, but your recorded assumptions will make the resulting update understandable. The goal of this installment is a reliable method for tracing state and evidence across boundaries, not an impression that every behavior has already been exhaustively tested.
