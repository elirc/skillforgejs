# 03 - Establish correctness before awarding a review

A learner's confidence, an answer's correctness, and a program's execution result are three different facts. Skillforge joins them in the review service, but it does not treat them as interchangeable. This chapter asks you to predict results from exact inputs and to explain which component has authority at each step. You need basic discriminated unions, asynchronous calls, and the distinction between a thrown exception and a returned false value.

Use [the pure grading helper](../../../src/lib/grading.ts), [grading tests](../../../tests/unit/grading.test.ts), [the review service](../../../src/server/review.ts), [runtime dispatch](../../../src/server/grade-code.ts), and [shared sandbox contracts](../../../src/lib/sandbox/shared.ts). The sandbox discussion here describes specific code paths, not a security certification for arbitrary hostile programs. Proposed hardening and browser experiments remain exercises until implemented and validated separately.

## Start with answer extraction

The pure helper accepts several historical response shapes: a string, an array of strings, or an object containing an answer that can itself be extracted. An unsupported value becomes no answer. For example, an object with answer equal to a number does not become that number's string representation. An array containing one number is not accepted as a string array. Compatibility is explicit; it is not an invitation to coerce arbitrary objects until a comparison happens to succeed.

That extraction step is shared, but comparison rules depend on the knowledge item type. For an MCQ, the accepted response must be a string and must equal the stored answer after trimming both ends. Case is significant. If the answer is const, a response containing surrounding spaces passes, while CONST fails. An array containing the string const does not pass the MCQ branch merely because extraction permits arrays for other item types.

Cloze comparison normalizes each blank by trimming, collapsing runs of whitespace, and converting to lowercase. Multiple blanks require the same number of answers in the same order. A single string can represent several answers separated by commas. This convenience creates a representation consideration for authors: if an individual expected blank contains a comma, an array response preserves boundaries more clearly than an ambiguous comma-separated string. The helper does not contain a general escaped CSV parser.

The expected answer projection also varies. MCQ returns the stored answer. Cloze joins the blanks into a human-readable string. CODE returns an instruction about passing executable tests without revealed help. That expected text is feedback, not a value against which arbitrary code is compared. Reading expectedAnswer separately from gradeResponse helps prevent a common misunderstanding that the reference solution string is the only acceptable program.

## A prediction table with deliberately similar inputs

Take an MCQ whose answer is LEFT JOIN and a two-blank cloze whose blanks are Left Outer and unmatched. For the MCQ, the response left join fails because the case differs. For the cloze, left outer followed by UNMATCHED passes after normalization. The apparent inconsistency is intentional in the current helper; each item type has its own comparison contract. A proposed case-insensitive MCQ feature would be a behavior change requiring its own review.

Now consider the cloze response containing three comma-separated fragments. Even if its first two fragments match, it fails because the lengths differ. Reversing the two correct blanks also fails. Repeated spaces inside Left Outer are harmless, but inserting a different word is not. These examples expose the value of testing a relation rather than one happy answer: count, position, case, and whitespace each contribute independently.

| Item | Response description | Pure helper result | Reason |
| --- | --- | --- | --- |
| MCQ answer const | string with outer spaces | Correct | Trimming preserves exact answer |
| MCQ answer const | uppercase string | Incorrect | MCQ comparison retains case |
| MCQ answer const | one-element string array | Incorrect | MCQ branch requires a string |
| Two-blank cloze | matching normalized array | Correct | Length and positions match |
| Two-blank cloze | matching values reversed | Incorrect | Blank order is meaningful |
| CODE | arbitrary answer and easy rating | Incorrect | Pure helper does not execute code |

The recall argument is intentionally unused by the pure helper. Therefore a correct MCQ can receive a pure correct result even when the supplied recall is again. The review service adds the rule that again means an incorrect review outcome. When predicting an answer, always name the layer. Otherwise two readers can produce different answers while both accurately describe different functions.

## The server decides the review outcome

The action accepts a compatibility correct field but does not forward it as an authority claim. gradeReviewItem looks up the review state for the supplied user and requires an active knowledge item in its initial source lookup. For CODE, it parses the stored item and validates a response with code limited to fifty thousand characters and an optional assisted flag. Only a valid unassisted response with a recall other than again proceeds to executable grading.

That short-circuit matters. An assisted code response is not executed by this particular pregrading branch and does not establish a correct code review. An again response also bypasses execution. These are concrete current conditions, not a general statement that every interface prevents assisted code from running anywhere. A lesson workspace can have another execution path for practice. Scope your explanation to gradeReviewItem and its caller.

The service then enters its retried transaction and rereads the review state with the knowledge item. It parses that stored item, invokes the pure grader, and combines the appropriate correctness source with the again rule. CODE uses the executable verdict captured earlier; other types use the pure result. An incorrect outcome forces effectiveRecall to again before scheduling. Thus a confidently selected easy rating cannot turn a wrong cloze answer into an easy scheduled success.

The exact sequence also establishes a limitation worth analyzing. Code execution occurs before the write transaction, while the item is read again inside it. The source inspected outside requires active content; the transactional lookup does not repeat that archived condition. A concurrent content change is therefore a separate scenario to investigate, not a guarantee already established by the simple flow diagram. A proposed consistency design could bind grading to an item version, but this chapter does not claim that version binding is implemented.

```text
Read scoped active review item
  -> if CODE and eligible response: executable grade
  -> begin write transaction
      reread review item
      derive correctness and effective recall
      schedule next state
      update ReviewState
      insert Attempt
      award review activity
      optional late-failure seam
  -> commit result or roll back writes
```

This is also why moving code execution into a transaction is not an automatic improvement. It might provide a closer read boundary, but long-running runtime work can extend lock duration and introduce another failure mode. The engineering task is to define the desired consistency and resource limits, then choose a design that meets both. A slogan such as put everything in one transaction is not a complete design.

## Runtime dispatch is an explicit contract

The server grader first rejects code longer than its limit. React uses a dedicated Node-side runner. C# uses the .NET host and converts reported compile diagnostics into SandboxCompileError. SQL uses its own runner. TypeScript first compiles the submitted code together with optional type checks. Diagnostics throw a compile error; when type checks are present and compilation succeeds, the function returns the successful compile-time contract result. Without those checks, the emitted code proceeds to the Node worker path.

This distinction prevents misleading evidence. A successful compile-time contract result does not prove that runtime assertions executed. A compile error means the submission did not run in that branch; it is not merely another ordinary expected-versus-actual failure. A failed runtime test is a returned result about executed behavior. An infrastructure exception can mean no grade was produced at all. A useful interface and test report should distinguish those outcomes rather than flattening them into one red indicator.

The shared harness constructs a function from submitted code and verifies that the requested function name resolves to a function. It clones each test's arguments before invocation, awaits the result, and compares values structurally. For objects it sorts keys and recursively compares corresponding values; for arrays it also checks that both sides are arrays. The intended teaching inputs are compatible with this representation. Do not extrapolate a complete semantics for arbitrary class instances, prototypes, cyclic objects, or every JavaScript built-in from this small comparator.

## Hidden tests and regression cases mean different things

A normal sandbox test includes a hidden flag, arguments, expected value, and a name. The harness includes that flag in its result. A hidden label is a display concern carried through the contract; it does not by itself establish secrecy against every possible caller or developer tool. Claims about what the interface reveals require checking the relevant rendering and transport paths.

The regression mode adds another kind of evidence. The learner supplies a factory of cases. The harness requires between one and thirty cases, each with argument arrays and an expected property. Those cases must all pass against the reference implementation, and each supplied mutant must fail at least one case. This rewards tests that distinguish correct behavior from known incorrect implementations. It is more informative than counting how many assertions a learner wrote.

Imagine a reservation function with a mutant that allows requested quantity one above available stock. Ten cases far below the boundary will not catch it. One case just above the boundary can. However, killing the supplied mutants does not prove the tests reject every possible wrong implementation. The mutation set is a chosen sample of mistakes. A strong solution explains both what its cases discriminate and which unmodeled errors remain possible.

## Independent practice

Exercise EC03-A, answer matrix, is worth eight points. Predict both the pure helper result and the service-level effective recall for four cases: correct MCQ with again; incorrect cloze with easy; matching two-blank array with hard; and CODE with assisted true and good. State whether executable code grading is reached where relevant. Your table must distinguish correctness from recall and must not use the client correct field as evidence.

Exercise EC03-B, representation boundary, is worth six points. Author a cloze with two blanks where the first blank contains a comma. Give an array response that preserves the intended answer and explain why the equivalent naive comma-separated string is ambiguous under the current split behavior. Propose a UI representation that avoids the ambiguity without changing the meaning of other existing cloze items. Identify a compatibility test you would retain.

Exercise EC03-C, grading evidence, is worth six points. Design three TypeScript submissions: one with a compile error, one with a successful compile-time contract, and one with a runtime result that violates a test. You may describe them rather than execute them. For each, state which source branch supplies the result and what an observer may honestly claim. Include a statement about why a green compile-only result cannot certify runtime behavior.

Exercise EC03-D, counterexample design, is worth ten points. Write a proposed regression case set for a reserve function whose contract rejects negative requests and requests above available stock while permitting exact availability. Include at least four boundary cases and describe two plausible mutants each case could expose. Keep this teaching function separate from application code. Your assessment should reward correct expected values as well as mutant discrimination; an incorrect expected value is not a clever test.

Finish by explaining the difference between no execution, unsuccessful execution, successful execution, and unsuccessful persistence after execution. These four outcomes require different remedies. Continue with [completion and atomic awards](04-COMPLETION-AND-ATOMIC-AWARDS.md). Use [the solution guide](SOLUTIONS-01-04.md) only after recording your predictions.
