# 20 - Demonstrate independent engineering through two capstones

The course ends with two proposed projects that require transferring the inspected patterns to new decisions. They are not changes already implemented in Skillforge or Inventory Desk. Work in an isolated learner copy and preserve the original applications and data. The references are [content synchronization](../../../scripts/lib/seed-content.ts), [portable progress planning](../../../src/lib/backup.ts), [Inventory Desk domain](../../../projects/inventory-desk/InventoryDesk.Api/Domain.cs), [its persisted API](../../../projects/inventory-desk/InventoryDesk.Api/Program.cs), and [existing checkpoints](../../../projects/inventory-desk/CHECKPOINTS.md).

## Capstone A: a safe curriculum revision workbench

Build a small proposed workbench that compares two authored course versions and produces a reviewable change plan. It must identify added, retained, moved, renamed, and retired learning objects using stable authored identity. It must not infer identity from matching titles alone. The workbench is initially a pure command-line or in-memory tool; applying changes to a database is a later optional extension with an owned fixture.

Use a deliberately small catalog with two modules, three lessons, and several knowledge items. Seed a simulated learner history containing a completion, a reviewed item, and an attempt. Revise the catalog by renaming one lesson, moving another, retiring an item, and introducing a new item with a distinct identity. The plan must distinguish editorial changes that preserve history from new learning identities that cannot inherit it automatically.

The core deliverable is a before-and-after identity ledger. It should show authored key, stored-row mapping where present, parent, order, active status, and affected history references. A human reviewer must be able to identify exactly what would happen without running the apply operation. Include a failure case with duplicate authored ids and another with duplicate positions in one parent. Rejection must leave the entire input model unchanged.

Add an exercise-quality review for one CODE and one MCQ item. The CODE item needs a written contract, independent expected values, and mutants representing plausible errors. The MCQ needs exactly one listed answer and meaningful distractors. Your workbench may report structural findings automatically, but it must label semantic instructional quality as reviewed evidence rather than pretending a schema can establish it.

### Capstone A acceptance and rubric

Identity and history preservation are worth twenty points. Full credit requires stable mappings through rename and move, explicit retirement, no title-based guessing, and a clear report for unresolved keys. Validation and unchanged rejection are worth fifteen points, including duplicate identities, duplicate positions, and a complete before-and-after projection. Exercise quality is worth fifteen points for contracts, counterexamples, and independent expected values. Evidence and usability are worth ten points for a reproducible command, readable plan, and honest limitations.

A project that silently assigns a retired item's history to a new same-title item cannot pass the identity category. A project that catches an error after partially mutating its source model cannot pass unchanged rejection. A green validator without a documented semantic review earns only the structural portion of exercise-quality credit. These are substantive gates because they protect learner meaning rather than merely formatting.

## Capstone B: a reliable stock transfer workflow

Extend an isolated Inventory Desk copy with a proposed transfer between two products owned by the same account. The quantity must be positive, both products must exist under that owner, the source must have enough stock, and the destination must not overflow. Reject transferring to the same product. Require expected versions for both products and a stable idempotency key for the command.

The operation must change both quantities and versions together, record an audit representation sufficient to explain the transfer, and store a receipt in the same transaction. An exact retry returns the original command result without another transfer. Reusing the key with a different source, destination, quantity, or expected version conflicts. A request touching another owner's product must not expose or modify it.

Define the response before implementation. It may contain both updated product views and a transfer identifier. Decide whether the receipt stores the original response and how the UI refreshes current inventory afterward. Do not confuse a historical receipt with a permanently current product snapshot. The design should make response loss, stale versions, and ordinary validation rejection distinguishable.

Start with a pure domain planner that calculates the two candidate quantities without mutating either input. Then add a persisted operation whose conditional updates and transaction enforce the same invariant under concurrency. Finally, add the interface state machine. This sequence makes each layer testable and prevents the browser from becoming the only place where business rules exist.

### Capstone B acceptance and rubric

Domain rules and all-fields-unchanged rejection are worth fifteen points. Include source underflow, destination overflow, missing products, same-product transfer, and nonpositive quantity. Atomic persistence is worth fifteen points for both stock changes, both versions, audit, and receipt. Concurrency and idempotency are worth fifteen points for stale versions, racing transfers, exact retries, and changed-body key reuse. Interface recovery and evidence are worth fifteen points for clear pending and uncertain states, a commit-then-response-loss test, and a report separating domain, HTTP, and browser results.

A transfer that subtracts from the source before validating destination capacity fails the rejection criterion. A receipt committed separately from stock changes fails the atomicity criterion. Automatically replacing stale versions and resubmitting without learner review fails the reconsideration criterion. A disabled button alone does not establish idempotency, because another tab or client can still issue requests.

## Design failure experiments before writing the happy path

For the curriculum workbench, inject rejection after the plan has examined some valid objects but before it accepts the malformed object. Compare the complete original model, not only its object count. For transfer, inject a failure after the first planned mutation or database update but before audit and receipt completion. The committed projection must remain at the baseline. A late-failure test is meaningful only when it reaches enough work to expose partial application.

For concurrency, use two commands that compete for the same source stock with explicit expected versions. Record both outcomes and final quantities. Do not assert that a particular request wins unless the test deliberately controls ordering. The invariant is that accepted outcomes and final state agree without negative stock or duplicated transfer. An unordered result set is often the right assertion for a race.

For uncertain responses, distinguish a server rejection before commit from a successful commit whose response is withheld. Only the latter tests receipt-based recovery. Preserve the same command identity and body when retrying. Then refresh current state separately and verify the interface neither repeats the transfer nor invents another success celebration.

## Submit evidence another engineer can reproduce

Your report should contain the contract, source changes in the isolated copy, fixture ownership, exact commands, observed pass/fail/skip counts, and known limitations. Include one intentionally broken version or mutation and the test that catches it. This demonstrates that the test can fail for the reason it claims to detect. Do not keep the broken version in the completed reference application.

Record the difference between an executed check and a proposed one. If browser infrastructure is unavailable, submit the implemented domain and HTTP evidence honestly and mark browser recovery unverified. Do not replace that missing evidence with a screenshot of a static page. Conversely, do not dismiss useful pure-model evidence merely because it does not prove the entire system; state exactly which invariant it establishes.

## A graduated completion standard

Begin each capstone with a paper prediction and a pure model, then add the smallest executable layer that can falsify the next claim. For the curriculum workbench, the first milestone is a correct identity plan; the second is rejection without mutation; the third is meaningful exercise-quality evidence. For transfer, the first is two-record arithmetic, the second is atomic persistence, and the third is an interface that distinguishes retry from reconsideration.

A learner can submit an incomplete implementation honestly by identifying the highest verified milestone and the next unverified boundary. The rubric should not award browser recovery points for a domain-only submission, but it should retain the earned domain evidence. This makes the assessment useful for planning further work rather than turning every partial result into either total success or total failure.

## Independent assessment

Exercise EC20-A, design defense, is worth ten points. Choose either capstone and present its invariants, identity strategy, failure model, and smallest useful fixture in five minutes. A reviewer should change one premise, such as a moved lesson or a stale destination version, and ask you to predict the new outcome.

Exercise EC20-B, evidence critique, is worth ten points. Review a fictional submission that reports all tests passed but omits commands, fixture ownership, and browser execution details. Rewrite its evidence section into supported claims and explicit unknowns. Identify one missing test whose absence materially weakens the result.

The capstone rubrics total one hundred twenty points and assess the projects separately from the chapter exercises. The [solution guide](SOLUTIONS-11-20.md) offers design criteria rather than a copy-ready implementation. Completion of this reading course means the instructional route is delivered; independent capstone implementation remains the learner's work, not an application change performed by the authoring agent.
