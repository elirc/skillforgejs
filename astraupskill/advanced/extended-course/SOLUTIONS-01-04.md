# Solutions and assessment notes for chapters 01-04

Read this guide after saving your independent predictions. A solution is useful when it explains the boundary that produces a result, not merely when it repeats the expected value. The hints below disclose the next source location to inspect. The full solutions then establish the minimum defensible answer and describe common overclaims. These answers refer to the current checkout; proposed interface designs remain proposals.

## Hints without answers

For EC01-A, compare settingsSchema with onboardingSchema and inspect the conditional update of Progress. For EC01-B, separate database events, action projections, and rendered feedback. For EC01-C, ask whether the browser can distinguish a server rejection from a missing response after commit. A transition that assumes every network error means rollback cannot solve the stated incident.

For EC02-A, inspect relations between properties rather than their individual types. For EC02-B, begin from the foreign keys held by completion and review rows. For EC02-C, look at the preparatory archiving and order changes before the importer finishes. An unchanged row count says nothing about whether an existing row has become archived.

For EC03-A, evaluate the pure helper and then apply the service's additional conditions. For EC03-B, distinguish an array boundary from a punctuation character inside a string. For EC03-C, identify the early return after successful type checks. For EC03-D, choose cases on both sides of each inequality before adding ordinary examples.

For EC04-A, treat bonus amounts symbolically until you have traced the specific reward definitions. For EC04-B, track the storage object used by every write. For EC04-C, error class, code, message, and uniqueness metadata answer different questions. For EC04-D, state exactly where the response is withheld so that your experiment does not accidentally test a failure before commit instead.

## EC01-A: a partial settings update

The action uses settingsSchema, which is derived from the onboarding object through partial. It parses the input, calls updateProfile, revalidates progress surfaces, and returns an object with ok true. Identity comes from getCurrentUser and the local-user constant, not from a userId in the submitted payload. The profile service performs its user update with optional fields and separately updates Progress when dailyXpGoal is not undefined.

A strong answer distinguishes omitted values from explicit reset commands. The update arguments include undefined for absent optional user fields; the code does not build a replacement default profile in this path. The six revalidated surfaces are home, tracks, reviews, profile, mastery, and problems. This answer does not establish that two underlying profile updates form one transaction, because that enclosing transaction is not present in updateProfile.

Award one point each for schema derivation, identity source, user update, conditional progress update, revalidation, and return projection. Deduct the relevant point for inventing authentication or claiming that absent settings are reset. The exercise tests a boundary trace, so naming only the action file without the service behavior is insufficient.

## EC01-B: three kinds of evidence

The persistence check should compare completion and XP event counts for a controlled learner and lesson after repeated calls. It should also inspect quest and earned-achievement effects if the celebration includes bonuses. This can establish durable duplicate behavior in that fixture but cannot show which animation the browser rendered. A service test that never renders the interface cannot prove the absence of a duplicate toast.

The action-contract check should establish that completeLessonAction returns AwardSummary rather than the entire CompletionResult. The returned new-award fields can be compared between first and repeated operations. This check cannot prove that a component interprets the fields correctly. A browser check should then execute or simulate the repeated-response scenario and assert feedback and final display. It cannot, by text alone, exclude an unobserved duplicate database event.

Award two points for each correctly scoped check and limitation. A good investigation can combine the checks in one test environment, but its report must still distinguish what each observable establishes. This is an antidote to reports that label one green browser assertion as proof of every backend invariant.

## EC01-C: proposed recovery behavior

One acceptable proposed design begins idle, becomes pending on submission, and becomes uncertain when the response is lost without a definite rejection. A retry from uncertain must reuse the same lesson identity. A confirmed response updates the displayed current totals. A repeated no-award summary should not be announced as newly earned XP. A definite validation rejection can return to an actionable error state without pretending the learner completed the lesson.

The experiment must commit the first server operation and withhold its response, then submit the same completion again. Assert one completion and one award set, followed by clear interface recovery. A design that merely aborts the request before the service runs has not tested the specified incident. Allocate two points each for states, identity-preserving retry, award messaging, and the commit-then-loss experiment. Alternative state names are acceptable if their knowledge and transitions are explicit.

## EC02-A: a syntactically valid but unusable MCQ

Choices of red and blue with answer green satisfy the individual string and minimum-choice requirements shown in the payload schema. They do not provide a listed correct choice. A proposed content validation rule could require the answer to match at least one choice under the same trimmed, case-sensitive comparison used by MCQ grading. A positive test uses an exact listed answer; a negative test uses a missing answer. A further review can flag duplicate choices, but that is an additional rule rather than an automatic consequence of answer membership.

The rule still cannot prove that the answer is true in the subject domain or that the explanation teaches the concept. Give two points for the counterexample, two for a compatible validation relation, and two for positive and negative cases with a stated limitation. A case-insensitive membership rule would not align with the current grader unless the proposal also changed and tested grading behavior.

## EC02-B: preserve meaning across editorial changes

The lesson row id and authored key remain stable through a reorder and rename. Order and title may change. Completion continues to reference the same lesson id. The item's row id and authored key remain stable, and its review state continues to point to that item with the same repetition count. If a lesson moves to another module, its parent association changes deliberately while its learning identity remains stable.

Retirement sets the relevant active content out of the installed active catalog while retaining learner history; restoration with the same keys reuses the preserved identities. The current importer uses temporary positions as part of synchronization, so do not assert that every archived row keeps its old display order. Your stable-value list must be about identity and history, not all presentation fields. Allocate four points for the identity links, two for allowed presentation changes, and two for retirement and restoration.

## EC02-C: rejection must preserve the catalog

The disposable fixture should first install a valid two-lesson course and capture a deterministic baseline projection. Give both lessons the same order within one module in the attempted update. The unique position constraint should reject the import, and the test should compare ids, content keys, parent links, titles, order, archived flags, and relevant timestamps or full row values with the baseline according to the chosen invariant.

Counting two lessons afterward misses the case where both still exist but have been archived or moved. Checking only the thrown error misses exactly the same problem. The quoted-title extension should compare the stored title with the original literal string, not with a sanitized substitute. Award two points for the controlled fixture, two for rollback projections, and two for explaining the weak row-count assertion.

## EC03-A: two layers of correctness

A correct MCQ with again has a true pure grading result, but the service makes correct false and effectiveRecall again. An incorrect cloze with easy has a false pure result and effectiveRecall again. A matching two-blank array with hard has a true pure result and retains hard at the service layer. An assisted CODE response with good is not executed by the reviewed pregrading branch, has no verified code pass, and becomes incorrect with effectiveRecall again.

The supplied client correct field does not alter these outcomes. Award one point for each pure result and one for each service result. For the CODE row, the explanation must include the skipped execution condition. A learner who says the code failed its executable tests has overstated the evidence: in this scenario it was not executed by this branch at all.

## EC03-B: preserve answer boundaries

Use expected blanks Smith, Jane and active. The array containing those two strings preserves two answers. A naive joined string Smith, Jane, active is split into three fragments, so it cannot match the expected two-blank structure. A proposed interface can send an array with one field per blank. Retain tests for existing single-blank strings and ordinary multi-blank arrays so the improvement does not remove supported representations accidentally.

Award two points for a valid ambiguous example, two for explaining the split, and two for a compatible representation plus regression coverage. Do not solve the problem by forbidding commas in all subject matter unless that restriction is itself an explicit and justified product decision.

## EC03-C: describe the grade that actually happened

A TypeScript program assigning a string to a variable explicitly typed as a number produces a compiler diagnostic. The server raises SandboxCompileError in the TypeScript branch. A valid submitted implementation plus optional typeChecks that compile successfully returns the compile-time contract result without taking the later Node worker route. A validly compiled numeric function returning an incorrect number can reach the runtime worker and fail an expected-value test.

The honest claims are respectively did not compile, satisfied these compile-time checks, and executed but violated this test. Award two points for each outcome and its branch. The exercise is not a requirement to execute arbitrary code; a well-specified prediction backed by the inspected dispatch is sufficient for the design submission.

## EC03-D: choose boundaries that distinguish mistakes

For a proposed function reserve(available, requested), first state its response shape. One possible teaching contract returns an accepted flag and remaining stock, with rejection preserving the original available quantity. Cases can include available five with requested five, requested six, requested zero, and requested negative one. If zero is permitted, it succeeds without reducing stock. Exact availability succeeds with zero remaining. Above availability and negative requests reject without changing the remaining value.

A strict-less-than mutant rejects exact availability. A missing upper-bound guard accepts six. A missing negative guard increases stock when subtracting a negative request. A zero-is-invalid mutant rejects the permitted zero case. Each expected result must be justified by the declared contract, not chosen merely to make a mutant fail. Award four points for correct boundaries, four for mutant discrimination, and two for a clear response contract and unchanged rejection state.

## EC04-A: track decisions and effects separately

The first successful fixture has newlyCompleted true, one completion, two review states due at the injected now, and the award-event counts shown in the chapter. The identical repeated call has newlyCompleted false, zero newly earned XP and bonuses in its summary, and unchanged counts for the prior award set. Its current totals still reflect the previously committed award. A late failure in a fresh fixture yields no successful CompletionResult and leaves the baseline rows and progress XP intact.

The fresh-fixture condition matters. A failure after an earlier successful completion would be a different scenario, potentially taking the uniqueness path before reaching the injected seam. Award three points for the success ledger, three for the repeated summary and unchanged effects, and two for the fresh failed transaction. Do not invent a newlyCompleted value for a call that rejects without returning a result.

## EC04-B: prove the missing atomicity

The deliberately escaped base XP event remains in the outer storage after the staged transaction is discarded. Completion and staged review rows can correctly remain absent while the XP event survives. That partial state violates the intended all-or-nothing decision. A test that only counts completion rows would pass and miss the bug; compare every write family or a complete normalized projection.

The existing model's escape mode is an expected failing demonstration. A nonzero exit is the desired evidence that its invariant detected the intentional leak, not evidence that the production database service failed. Allocate three points for the surviving effect, three for the comprehensive assertion, and two for correctly describing the model's scope.

## EC04-C: classify before reacting

The real Prisma P1008 with a matching lock message qualifies for bounded busy retry, assuming attempts remain. A plain Error with the same text does not. P2028 expiration does not. An unrelated P2002 does not qualify for busy retry and should not become a repeated-completion response. Completion's duplicate conversion requires the specific recognized model and target conditions in addition to the Prisma error class and code.

Give one point for each retry decision and two for distinguishing repeat conversion from busy retry. The distinction prevents an accidental policy where every database error is treated either as success or as a reason to replay an operation. It also preserves the original failure for diagnosis.

## EC04-D: align browser claims with durable facts

A defensible proposed test records that the first transaction committed, withholds only its response, and then triggers a same-identity repeat. It inspects the owned fixture for one completion, one set of seeded reviews, and no duplicated base or bonus events. It separately asserts that the interface stops showing an uncertain operation, displays current totals, and does not fabricate a second award announcement from a no-award summary.

Use an isolated database and explain how the browser connects to it. A service unit test alone cannot establish that connection or the rendered behavior. Allocate two points each for the failure injection location, persistence assertions, interface assertions, and isolation plan. A full score requires the student to keep the experiment explicitly proposed until it is actually implemented and run.

## Review your evidence, not only your score

The maximum across these fourteen exercises is one hundred points. A score can help identify weak areas, but keep the submitted artifacts: boundary maps, before-and-after ledgers, prediction tables, and recovery specifications. Revisit an incorrect answer by naming the missed source condition. If your only correction is to memorize a result, the next slightly different scenario will expose the same gap.

For a mastery discussion, ask a partner to change one premise: archive the course, omit the progress row, swap cloze answer order, or lose a response after commit. Explain which earlier conclusion changes and which remains valid. That transfer is the point of the installment. It connects code reading, data modeling, and honest test evidence into a repeatable engineering practice.
