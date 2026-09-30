# 06 - Reconcile XP as a ledger and a state projection

A reward summary is easy to display and surprisingly easy to misinterpret. Its base award, bonus award, total XP, level, and daily XP describe different quantities. This chapter reconstructs them from the current formulas and server writes, then asks what a mismatch would mean. You need arithmetic, the transaction boundary from chapter five, and the ability to read a query that counts distinct rows.

Read [pure gamification rules](../../../src/lib/gamification.ts), [server award orchestration](../../../src/server/gamification.ts), [the schema](../../../prisma/schema.prisma), and [gamification tests](../../../tests/unit/gamification.test.ts). Numerical examples explicitly state their starting state and installed achievement catalog. Do not transplant a fixture total into a real learner profile with different history, streaks, or available achievement rows.

## Base XP is computed after the streak decision

The current base values are thirty-five for a lesson, eight for a correct review, and twelve for an exercise. Quest and achievement kinds have zero base values in the pure map because their payouts are handled as bonuses. Incorrect reviews receive a token award of two before applying the streak multiplier; other incorrect activity kinds receive zero. That token award recognizes practice without equating a wrong response with a correct one.

The multiplier grows in steps: one plus one tenth for every complete group of five streak days, capped at one and a half. Rounding occurs after multiplication. A streak of four has multiplier one; five has one point one; ten has one point two; sufficiently long streaks reach the cap. A missed review at multiplier one point five rounds three exactly. A correct lesson at one point one rounds thirty-eight point five to thirty-nine under JavaScript's rounding rule.

applyActivityProgress first calculates the resulting streak and then passes that new streak count to xpForActivity. Therefore an activity that extends a streak from four to five already receives the five-day multiplier. A worksheet that uses the previous streak for the award will be off at precisely the milestone where the learner is likely to notice the celebration. This order is a concrete implementation detail to test, not an aesthetic choice in a diagram.

Consider a learner with forty XP, level one, a four-day current streak, and a last activity yesterday. Completing a lesson today extends the streak to five. The base award becomes thirty-nine, bringing XP to seventy-nine before any bonuses. Level two begins at seventy-five, so the pure activity result reports level two and a level-up. If you instead assumed a thirty-five-point award, you would reach seventy-five; that still crosses the threshold but hides an incorrect calculation behind a superficially correct level assertion.

## Levels are a projection, not another award

Level N begins at seventy-five times the square of N minus one. The inverse clamps negative XP to zero for its square-root calculation and returns at least level one. LevelInfo calculates the current floor, the next floor, XP within the level, the span to the next level, and a rounded percentage capped above at one hundred. These values explain progress through the current interval; they are not independent balances to add together.

At seventy-four XP the learner is level one. At seventy-five the learner is level two with zero XP into that level. At two hundred ninety-nine the learner remains level two; three hundred begins level three. Boundary tables are more revealing than a random large XP value because they expose off-by-one mistakes in both the curve and its inverse. The existing tests check several exact level thresholds and a within-level example.

Do not infer a complete invalid-data policy from the inverse's defensive clamp. LevelInfo also computes values using the supplied XP, and the domain normally expects a nonnegative accumulated balance. If you propose an import validator for corrupted negative progress, specify that validation explicitly. A formula returning a plausible level does not establish that every related field is meaningful for arbitrary input.

## One operation can create several ledger entries

The server first upserts progress, applies the pure activity outcome, updates progress fields, and appends a base XP event. It ensures today's quests, advances matching quests, and pays each newly completed quest through addBonusXp. It then identifies and creates newly earned achievements and pays their bonuses. Finally, bounded reconciliation considers conditions crossed by those bonuses. Each bonus updates progress XP, updates its level, and appends a ledger event with a kind and detail key.

Use a deliberately small fixture: a fresh CRUD beginner, daily goal thirty, no installed achievement rows, and a first successful coding exercise. The base exercise contributes twelve. The hands-on quest needs one exercise and contributes twenty. The daily total is now thirty-two, so the XP-only reconciliation completes the daily goal quest and adds twenty. Final XP and daily XP are fifty-two, base xpEarned is twelve, and bonusXp is forty. The content reliability test includes this no-achievement fixture behavior.

Now install the First Forge achievement row with reward ten while keeping the same starting conditions. After the first quest bonus the total is thirty-two, below its fifty-point rule. After the daily-goal bonus the total becomes fifty-two. The reconciliation's achievement check can now unlock First Forge and pay ten, giving sixty-two. This second trace is a source-derived exercise prediction, not the exact fixture assertion in the existing test. The explicit catalog assumption explains the different total.

| Event in the second trace | Amount | Running XP | Why it exists |
| --- | --- | --- | --- |
| Exercise | Twelve | Twelve | First successful solve |
| Hands-on quest | Twenty | Thirty-two | One exercise target reached |
| Daily XP quest | Twenty | Fifty-two | Bonus crossed daily goal |
| First Forge achievement | Ten | Sixty-two | Total XP crossed fifty |

The event order is relevant to explanation, but do not assume database timestamps uniquely identify that order. Some XP event creation calls rely on database timestamp defaults while their day key is derived from the supplied logical now. A later time chapter examines that distinction. For ledger reconciliation, use the operation's known sequence and stable identifiers rather than sorting tied timestamps and treating the resulting order as causal proof.

## Achievements count specific evidence

collectAchievementStats counts review states whose reps are at least one. Despite the name reviewReps, this statistic is the number of different reviewed cards, not the sum of every repetition on every card. One card reviewed fifty times contributes one to this count. Fifty different cards reviewed once contribute fifty. The higher memory achievements explicitly describe different cards, so this distinction is essential when explaining a learner's progress bar.

Solved problems count distinct problem identifiers among passed submissions. Repeating one problem successfully does not increase that statistic. Hard problems count distinct passed problem identifiers filtered through the problem's HARD difficulty. Completing lessons counts completion rows. Completed quests counts quest rows with a nonnull completion timestamp. Those queries encode the evidence used by achievement predicates; titles and descriptions alone are not enough to reconstruct the count.

The pure achievement definitions determine which keys are eligible from statistics, but the server also loads matching Achievement rows from the database and checks already-earned relations. An eligible key with no installed definition row cannot be paid by that query. This explains why a fixture that clears achievements can still run the award pipeline without producing achievement bonuses. When diagnosing a missing badge, inspect both eligibility statistics and the installed definition row before assuming the predicate is wrong.

The per-row creation catch prevents a recognized Prisma uniqueness race from producing two newly won achievement relations in that helper's context. Only newly won achievements are returned for bonus payout and display. This behavior is distinct from whether an achievement is eligible in general. A board can show an already-earned achievement while an action's summary correctly contains no newly earned achievements.

## Reconcile without inventing accounting guarantees

In a controlled fixture starting at zero with no unrelated operations, the sum of newly appended XP amounts should explain the progress delta produced by the award. In a real installation, use a captured baseline and an operation boundary. Comparing all-time Progress.xp with only today's events is invalid. Comparing a restored balance with a partial exported ledger may also require understanding the backup contract first. State the population and time window for every sum.

A mismatch can have several causes: a missing event, a duplicated bonus, a progress update outside the transaction, a different local-day key, or an incorrect test assumption about installed achievements. Begin by partitioning events by kind and detail. Then compare the operation's base and bonus components. Do not immediately repair a displayed total by manually adjusting XP; that can erase evidence and introduce another discrepancy.

The summary's leveledUp compares final level with the initial level, so a bonus can cause it even when the base activity alone did not. freezeUsed comes from the streak decision. dailyXpGoal comes from final progress. A return object mixes newly caused facts with current state projections for a reason. An interface should use newly earned fields for celebrations and current totals for the display, while avoiding the inference that every nonzero total represents a fresh award.

## Independent practice

Exercise EC06-A, arithmetic boundaries, is worth six points. Calculate a correct lesson award at streaks four, five, ten, and thirty, then compute levels for seventy-four, seventy-five, two hundred ninety-nine, and three hundred XP. Explain why an activity extending a streak to five uses the new count. Provide intermediate calculations so a reviewer can distinguish rounding mistakes from threshold mistakes.

Exercise EC06-B, reward reconciliation, is worth eight points. Reconstruct both first-exercise traces: one without installed achievements and one with only First Forge available. Give base XP, each bonus event, final total, daily total, and the summary's bonusXp. State which trace is directly represented by the existing content reliability fixture and which is a prediction from the inspected orchestration.

Exercise EC06-C, evidence populations, is worth six points. Compare one card reviewed fifty times with fifty cards reviewed once, and one problem solved ten times with ten problems solved once. Predict the relevant achievement statistics and explain which query establishes each result. Include a missing installed Achievement row in your diagnosis of a seemingly eligible but unpaid badge.

Your final artifact is an accounting worksheet with an explicit baseline and catalog assumptions. Continue with [daily quest state](07-QUEST-REFRESH-AND-PRESERVED-HISTORY.md), where profile changes complicate the relationship between targets, progress, and completion markers. Check the separated [solutions](SOLUTIONS-05-10.md) only after calculating your own totals.
