# 13 - Author exercises that distinguish understanding from coincidence

A reference solution and one passing example do not establish a useful learning exercise. The author must define a contract, choose cases that discriminate plausible mistakes, and preserve identity as the material evolves. This chapter develops a new exercise specification without changing installed content. Read [content schemas](../../../src/lib/content-schema.ts), [the quality checker](../../../scripts/check-content-quality.mjs), [the shared harness](../../../src/lib/sandbox/shared.ts), and [content synchronization](../../../scripts/lib/seed-content.ts). The proposed reservation exercise below is teaching material, not an existing product feature.

## Begin with an observable outcome

The proposed outcome is that a learner can reserve stock while rejecting invalid quantities without changing the original inventory. Define inputs, outputs, and mutation policy before writing tests. One possible pure contract accepts available stock and requested stock, then returns accepted and remaining. Both inputs must be nonnegative integers, the request must not exceed availability, and rejected operations preserve the available amount. Decide explicitly whether requesting zero is valid; this exercise permits it.

Those sentences are more useful than a title such as Inventory Basics. They determine expected behavior at boundaries and make a reference implementation reviewable. They also expose ambiguities: whether negative availability is invalid, whether fractional requests are rejected, and whether overflow matters for the chosen number representation. An author should resolve such questions before hiding tests from learners.

Separate a pure exercise from a persisted inventory operation. A pure function can demonstrate validation and unchanged rejection state without requiring a database, account, or network. Later capstones can add concurrency and idempotency. If the introductory prompt quietly expects all those concerns, learners cannot know which behavior is being assessed. Scope is part of instructional correctness.

## Build a counterexample inventory

List plausible wrong implementations before choosing test values. One may accept requests equal to availability only when using a strict inequality incorrectly. Another may forget the negative guard and increase stock by subtracting a negative request. Another may return a correct accepted flag but still mutate an input object on rejection. Another may treat a fractional request as an integer by truncation. Each mistake needs an observation that distinguishes it from the contract.

A useful case set includes ordinary success, exact depletion, one unit above availability, zero request, negative request, and fractional request. If the exercise uses an object input, include an unchanged-input assertion outside the returned result. If it uses only primitive numbers, do not claim that the test proves object immutability. The observable must match the representation under test.

A hidden case should test an advertised rule, not introduce a surprise requirement. Hidden tests can discourage memorizing visible examples, but they should not punish learners for an unstated interpretation. A strong prompt contains enough information to derive the expected outcome even when the particular values are not shown. The solution guide can later explain why each hidden boundary matters.

## Reference solutions also need validation

The harness's regression mode requires learner-authored cases to pass the supplied reference and reject supplied mutants. This is valuable only if the reference implements the written contract. An incorrect reference can make a correct learner test appear wrong. Review the contract and reference independently, then calculate at least several boundary expectations by hand.

Do not generate expected outputs by executing the same reference implementation and assume that creates an independent oracle. That approach can propagate the reference's mistake into every test. For a small function, a hand-derived table is often stronger. For a more complex algorithm, use a simpler independently implemented model or a property whose justification does not depend on the optimized implementation.

The current regression harness limits learner-generated cases to between one and thirty. Each needs an argument array and an expected property. Every reference case must pass, and every supplied mutant must fail at least one case. Killing all supplied mutants is evidence against that selected error set, not proof against every possible defect. The assessment should reward explaining that limitation.

## MCQ quality extends beyond answer membership

The content schema establishes basic MCQ shape. The separate quality checker additionally rejects duplicate choices and requires the stored answer to occur exactly once among them. It also checks lesson and item identities while walking content files. These are concrete authoring checks beyond the shape parser discussed in chapter two. Their existence illustrates why validators have different scopes rather than contradicting the earlier schema analysis.

The checker also tracks correct-answer positions and rejects heavily biased positions when there are enough MCQs. Its balance-choices option writes reordered choices into authored files using an identity-derived position. Running the checker without that option and running it with the option are therefore different operations. Do not use a mutation flag merely because the command sounds like validation.

Balanced positions do not make distractors educationally useful. A distractor should correspond to a recognizable misconception, and the explanation should distinguish it from the correct choice. Choices such as obviously, never, or always can give away an answer without teaching the intended concept. A peer review should examine reasoning quality even when all structural checks pass.

## Use hints as graduated information

A first hint can identify the relevant invariant without naming the comparison. A second can suggest examining the exact-availability boundary. A third can show a partial trace with one decision left to the learner. The full solution belongs in a separate reveal or guide. This progression supports practice while preserving a meaningful independent attempt later.

For the reservation exercise, a poor first hint simply gives the completed function. A better first hint asks whether rejection changes remaining stock. A later hint asks what happens when requested equals available. The final solution explains the ordering of validation before mutation and connects each test to a mistake. Assistance becomes useful evidence of the learning process rather than a hidden shortcut disguised as independent mastery.

The current content payload supports optional hints, walkthrough, regression configuration, and type checks. Those fields do not guarantee that every author uses them well. An authoring checklist should verify that hints agree with the reference solution and that type-only exercises are described as compile-time contracts. A runtime-output promise paired with an early compile-only result would mislead the learner.

## Preserve identity when refining the lesson

A spelling correction or clearer explanation usually preserves the authored learning identity. Replacing the underlying objective may warrant a new identity so prior review history does not masquerade as mastery of a different topic. The content synchronization machinery can preserve stable keys, but editorial policy determines when the meaning truly changed. Record that decision in a content review note.

Before proposing an installed update, validate the authored shapes, stable ids, reference behavior, test discrimination, and migration effect on existing learner history. Use a small disposable catalog fixture for reorder and retirement checks. Do not run a whole content rewrite against the learner database as a substitute for reviewing the patch. The next chapters connect those authoring decisions to navigation and backups.

## Worked mutation review: two wrong programs can need different evidence

Suppose one reservation mutant returns accepted false for an oversized request but still changes remaining stock. Another returns the correct remaining value but accepted true. A test that checks only accepted catches the second and misses the first; a test that checks only remaining catches the first and misses the second. The contract's response fields represent separate obligations, so compare the complete declared result.

Now add a mutation that handles integer inputs correctly but truncates a fractional request. Ordinary stock examples will not detect it. If the written contract rejects fractions, a case such as available five and requested one point five should expose the difference. If the prompt never specified integers, that hidden test instead reveals an authoring ambiguity. The same observed failure can identify a learner defect or a deficient specification depending on the declared contract.

A useful review artifact is a case-to-rule matrix rather than a raw case count. Each row names the input, expected result, advertised rule, and mutant it distinguishes. Empty cells reveal rules that have no evidence or tests whose purpose is unclear. This matrix supports a concise full solution: explain why each branch exists through the counterexample it prevents, then ask the learner to propose one additional plausible mistake not covered by the supplied mutant set.

## Independent practice

Exercise EC13-A, contract and mutants, is worth eight points. Write the reservation contract, six boundary cases, and three plausible mutants. For each mutant, identify at least one discriminating case. Include one incorrect expected value and explain how reference validation should reject it.

Exercise EC13-B, MCQ review, is worth six points. Create an MCQ with unique listed choices and exactly one stored answer, then critique whether its distractors teach a misconception. Explain what the shape parser, quality checker, and human review each establish. Identify which checker flag mutates authored files.

Exercise EC13-C, hint ladder, is worth six points. Write three increasingly specific hints and a separate full solution explanation for the reservation exercise. Add a later independent variant using a different resource, such as seat capacity, so success requires transferring the invariant rather than copying names.

Continue with [catalog navigation](14-CATALOG-FILTERS-AND-NAVIGATION-INTENT.md). The [solutions](SOLUTIONS-11-20.md) provide assessment criteria without pretending that a newly designed exercise has already been imported into the application.
