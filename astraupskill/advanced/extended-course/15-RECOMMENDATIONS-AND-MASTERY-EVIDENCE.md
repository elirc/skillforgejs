# 15 - Explain recommendations without turning heuristics into certainty

A recommended lesson is a ranking decision, not proof that the learner has mastered every prerequisite. A mastery percentage is a projection of selected review evidence, not a direct measurement of understanding. This chapter reconstructs both mechanisms from [feed.ts](../../../src/server/feed.ts), [pure mastery aggregation](../../../src/lib/mastery.ts), [server mastery queries](../../../src/server/mastery.ts), and [mastery tests](../../../tests/unit/mastery.test.ts). The objective is to explain what the system knows, how it ranks, and where its claims should stop.

## Course selection has explicit priorities

The feed loads one small learning summary per active course, counting active lessons and the learner's completions. It does not need lesson bodies or check payloads for that aggregate. getNextLesson obtains focus tags and experience, identifies courses considered complete by their totals, filters unfinished courses by course prerequisite slugs, and ranks eligible courses. The selected lesson is then the first active unfinished lesson in module and lesson order.

The ranking penalizes nonbeginner courses for a beginner, weights language priority, and rewards focus-tag matches. For the CRUD goal, C# and SQL lead the language preference. Fundamentals gives JavaScript and TypeScript earlier priority. These are product rules encoded in the source, not a learned model whose behavior requires guessing. An explanation can show the contributing terms directly.

Be precise about prerequisites. The inspected getNextLesson path checks course prerequisite slugs. Its later lesson query selects by active content, course, and missing completion, ordered by curriculum position. It does not independently parse each lesson's prerequisite list in that query. A comment saying respects prerequisites should not be inflated into a claim that every possible lesson-level dependency is enforced here. If stricter lesson gating is desired, specify that new requirement explicitly.

## Work a ranking example

Consider a beginner pursuing CRUD with focus tag transactions. Candidate A is beginner C# with no focus match. Its language penalty is zero and its experience penalty is zero. Candidate B is beginner SQL with one matching focus tag. Its language term is ten, offset by twelve for the focus match, yielding minus two. Under these simplified stated candidates, B ranks before A despite C# leading the base language preference.

Candidate C is an advanced C# course with one focus match. Its beginner penalty is one hundred, offset by twelve, so it remains behind the easier candidates. Course order breaks equal scores. These arithmetic examples make clear that a priority list is one input rather than an absolute sorting rule. A learner-facing explanation should avoid saying always C# first when another term can change the result.

Problem recommendations use another score: weak-tag hits and focus-tag hits add points, language rank and difficulty penalties subtract points. Unsolved means no passed submission for that learner, not no attempt of any kind. A failed attempt can leave the problem eligible. The targetsWeakness flag is based on the final score threshold, so it is not simply a Boolean indicating any weak-tag overlap. Explain the implemented threshold rather than inferring it from the property name.

## Dashboard ordering is a second ranking layer

The next-up list can contain onboarding, due reviews, a lesson, and a problem. Onboarding receives the highest stated weight. Due reviews receive a high weight with a bounded contribution from count. A problem judged to target weakness can rank above the lesson, while another problem ranks below it. The final list sorts descending by weight.

A course selection score and a dashboard card weight operate at different levels. One selects a lesson candidate; the other chooses where that candidate appears among activity kinds. Mixing them into one unexplained number makes debugging harder. A good incident note first asks whether the wrong lesson was selected or whether the selected lesson was placed unexpectedly relative to reviews and problems.

The due-review count checks review states due at the supplied now with active knowledge items. A dashboard card is a snapshot of that query, not a reservation of exactly those cards for the next session. Another action can change scheduling before the learner opens reviews. A proposed real-time refresh feature should define its own update policy rather than assume a count remains current indefinitely.

## Mastery aggregates evidence at two granularities

aggregateConcepts consumes samples with tags, course context, and optional review state. Untagged samples contribute under general. Duplicate tags within one sample are deduplicated. A reviewed sample requires a nonnull state with reps at least one. Never-reviewed samples do not lower the mean as zero; when no reviewed samples exist, strength is null and the band is new.

Due counts can include seeded states with zero repetitions if their due time has arrived. Thus a concept can be new and due at the same time. This is coherent: the learner has material waiting for its first review but no graded recall evidence yet. A UI that labels null strength as zero percent weak would erase that distinction and suggest demonstrated failure where none exists.

Grouping by course separates the same tag in different courses. Grouping by tag combines it and labels the summary with the first encountered course. Course grouping later calculates an average across reviewed concept summaries, not necessarily a direct average over all underlying cards. A tag with many samples and a tag with one sample can therefore contribute equally to that course-level concept mean. State the aggregation level before interpreting the number.

## Multi-tag cards must not inflate card counts

One due card tagged transactions and concurrency contributes to both concept due counts. The course's dueCount is calculated separately from the original samples so that the multi-tag card counts once at the course level. Summing concept due values would double-count it. This is an instructive distinction between counting evidence memberships and counting distinct learning objects.

Mastery bands use explicit thresholds: null is new, values below forty weak, below sixty-five shaky, below eighty-five solid, and the remainder strong. Boundary tests should include exactly forty, sixty-five, and eighty-five. A percentage changing with time can cross a band without a new review because conceptStrength depends on now. Record observation time when comparing screenshots or exported summaries.

These heuristics are useful for practice planning, but they do not prove job readiness or independent skill. A capstone that requires an unseen rule extension, failure diagnosis, and test design provides another kind of evidence. The course intentionally combines those assessments with the trainer's progress signals rather than treating one badge as a complete qualification.

## Worked mastery arithmetic: averages answer different questions

Imagine concept A has ten reviewed samples whose individual strength values average eighty, while concept B has one reviewed sample at twenty. The course's mean across reviewed concept summaries is fifty: eighty plus twenty divided by two. A card-weighted mean would instead be approximately seventy-five, because the ten A samples dominate. Neither arithmetic expression is inherently meaningless, but they answer different questions. The inspected course aggregation uses the concept-level mean.

Now add a third concept with only an unreviewed seeded card. Its strength is null, so it does not enter that reviewed-concept average. If the seed is due, it still contributes due work. Replacing null with zero would lower the displayed mean and conflate missing evidence with demonstrated weakness. The model deliberately preserves that distinction, and the interface explanation should preserve it too.

For a multi-tag sample, calculate both membership counts and distinct sample counts. One card tagged A and B can influence both concept means and due values while remaining one card in course dueCount. This is not duplicate database history; it is one evidence object participating in two conceptual groups. A proposed analytics export should label which quantity it emits so downstream charts do not add overlapping populations accidentally.

The independent assessment is to defend a metric choice. If you propose a card-weighted course average, explain why that better serves the learner, how it changes interpretation for sparse concepts, and which existing views and tests need updating. Do not silently change the formula under the same label and assume a numerically smoother dashboard is automatically more truthful.

When comparing two mastery exports, use the same observation time and grouping mode. Otherwise a difference may reflect changed measurement conditions rather than newly learned or forgotten material.

## Independent practice

Exercise EC15-A, ranking explanation, is worth six points. Calculate the three simplified course scores above and add a prerequisite that excludes the winning candidate. Explain the new winner and distinguish course filtering from lesson ordering. Do not claim a lesson-level prerequisite check that the inspected query does not contain.

Exercise EC15-B, mastery populations, is worth eight points. Create one due multi-tag reviewed card, one due unreviewed seed, and one reviewed card from another course. Predict tag and course grouping, null-strength behavior, and the course due count. State why adding concept due values can overcount cards.

Exercise EC15-C, interpretation, is worth six points. Write learner-facing explanations for a new-but-due concept and a recommended problem with prior failed attempts. Include one sentence describing the limitation of the mastery percentage and one independent assessment that would add useful evidence.

Continue with [portable backups and content updates](16-BACKUPS-AND-CONTENT-UPDATE-PLANS.md). The [solutions](SOLUTIONS-11-20.md) emphasize populations and assumptions rather than memorizing a single recommendation order.
