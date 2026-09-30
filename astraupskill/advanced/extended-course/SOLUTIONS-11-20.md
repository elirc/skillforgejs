# Solutions and assessment criteria for chapters 11-20

These answers distinguish current source behavior from proposed learner projects. The twenty-nine chapter exercises are worth two hundred points. The two capstone project rubrics are separate and total one hundred twenty points. Save your predictions before reading. A solution earns credit for its reasoning and evidence boundary, not simply for using the same terminology as this guide.

## Hints for an independent first pass

For drafts, inspect runtime validation rather than trusting the interface declaration. For runtimes, mark readiness before counting execution time. For authoring, derive expected values without executing the reference. For navigation, track intended parameters separately from observed server responses. For mastery, name the population being averaged. For backups, separate parsing, planning, and replacement. For inventory, follow owner, version, transaction, and command identity all the way to persisted evidence.

## EC11-A: storage outcomes

Missing storage returns null through readDraft's parsed fallback. Malformed JSON is caught and also returns null. A value with string code and version can pass the helper's current runtime check even if other declared metadata is malformed. A failed save returns false. The caller must inspect that Boolean before claiming browser persistence succeeded. A proposed fallback can retain the in-memory code and offer download, while describing the download as an export attempt rather than guaranteed external backup.

Award two points for read behavior, two for the limited validation distinction, and two for save handling and fallback. Do not infer that null proves no prior work ever existed. Storage failure and absent work can have the same helper result while requiring different user-facing interpretation.

## EC11-B: editor identity

Use two editor ids and visibly different drafts. Leave each editor, return, and verify its own code rather than merely nonempty text. Change the starter or tests for one editor and calculate a different version when those inputs change. The current hash covers the supplied starter and serialized tests, so a stronger policy covering prompt or runtime requires an explicit proposal. Award two points each for identity association, version reasoning, and a clearly labeled compatibility policy.

## EC11-C: uncertain completion

A proposed state machine moves editing to saving, then to confirmed on an understood response or uncertain when commit status is unknown. An exact same-lesson repeat can return no newly earned award while supplying current totals. The experiment must commit the first operation and withhold its response, not abort before execution. ReviewState identity alone does not make a repeated review command idempotent. Award two points each for states, injection location, no-award display, and the distinction from review events.

## EC12-A: phase budgets

The browser worker has a startup wait until ready and an execution budget afterward. The Node worker starts its execution budget on online. The C# host has startup readiness, a request backstop, a learner execution budget passed to the child, and recycling behavior. A never-ready worker and an indefinitely executing ready worker fail different phases. Allocate three points for each accurately annotated timeline. A single timer labeled timeout is incomplete.

## EC12-B: recovery after failed startup

The proposed test must establish that the first startup promise and any pending request settle, host state is disposed, and the queue can process a later request rather than remain chained behind an unresolved promise. The second request should attempt a fresh start under controlled conditions. Checking only the first rejection misses a permanently stuck queue. Allocate two points for settlement, two for ownership and disposal, and two for the second-request observation.

## EC12-C: honest runtime messages

Compile failure should report diagnostics and say execution did not proceed through that branch. A failing test should identify expected versus actual behavior. Execution timeout should name the exceeded phase and invite inspection of termination. Missing C# artifact should identify the build or working-directory prerequisite. None of these establishes secure isolation for arbitrary remote code; the inspected C# host executes with full trust in its process. Award two points per category, including accurate evidence and environment assumptions.

## EC13-A: discriminating cases

A complete reservation contract defines allowed input types, zero-request behavior, rejection conditions, output shape, and mutation policy. Cases for exact availability, one above, zero, negative, fractional, and ordinary valid requests distinguish several plausible mistakes. A strict inequality mutant fails exact depletion; a missing negative guard can increase stock; truncation mishandles fractions. An intentionally wrong expected value should fail against a correct independently reviewed reference, not be accepted merely because it kills a mutant. Award four points for contract and cases, two for mutants, and two for oracle review.

## EC13-B: three review layers

The shape parser checks declared field shapes. The quality checker checks identities, unique choices, exact answer membership, and aggregate answer-position bias. Human review checks truth, ambiguity, distractor quality, and instructional value. The balance-choices flag writes authored files and must not be confused with read-only checking. Allocate two points for each layer with that mutation distinction included. A structurally valid MCQ can still teach a false rule.

## EC13-C: graduated help

A useful first hint names the unchanged-rejection invariant. A second points to exact availability and validation order. A third supplies a partial trace without the complete implementation. The separate solution explains why validation precedes mutation and maps cases to errors. A seat-capacity variant should preserve the invariant while changing the surface representation enough to require transfer. Award two points for progression, two for solution reasoning, and two for the independent variant.

## EC14-A: filtering precedence

The expected ids depend on the student's declared aggregates, but all selected filters must hold together. A lesson-match id can satisfy the text-search portion without bypassing language or collection. Practice classification precedes workshops, then system-design, fundamentals, and foundations. Allocate two points for conjunctive filtering, two for lesson matches, and two for overlapping-tag precedence. A course cannot be counted in every collection under this helper's current single-classification logic.

## EC14-B: numeric URL cases

Negative pages clamp to one. Fractional finite pages floor before clamping. Nonnumeric strings become page one. Values above the maximum clamp to the available upper bound, with at least one page. Changing a population filter removes page so the request does not retain an invalid later page; changing page preserves that intentional selection. Zero done out of zero total is not-started because that branch runs first. Award four points for page predictions and two for reset and status reasoning.

## EC14-C: overlapping intent

Typing updates local query and intended parameters, then schedules navigation. A language change cancels the timer and navigates using the latest intent, retaining the search and removing page. A controlled late older response should not replace newer intended filters. Back navigation uses popstate restoration from the actual URL and clears pending search state. Award two points each for sequence, final parameters, controlled response order, and the distinct back-navigation case. Pure filter tests cannot establish those browser transitions.

## EC15-A: ranking arithmetic

The simplified candidate scores are zero for beginner C# without a focus match, minus two for beginner SQL with one match, and eighty-eight for advanced C# with one match. SQL wins until an unmet course prerequisite excludes it, after which beginner C# wins. The later lesson query selects unfinished active content by curriculum order rather than independently evaluating lesson prerequisite lists. Allocate three points for arithmetic and three for filtering and scope.

## EC15-B: memberships versus cards

A due multi-tag card contributes to each tagged concept but once to the course due-card count computed from original samples. An unreviewed due seed contributes due evidence but not a zero-valued reviewed sample; its concept can remain new with null strength. Course grouping separates identical tags across courses, while tag grouping combines them and retains the first course label. Award two points for each distinction. Summing concept due counts is not a valid distinct-card total.

## EC15-C: learner interpretation

A suitable message says a new concept has material ready for its first graded review, not that the learner demonstrated zero mastery. An unsolved recommended problem can have failed attempts because the query excludes passed submissions. The percentage is a scheduling-based heuristic over selected evidence, and an unseen capstone rule extension can add independent demonstration. Award two points for each explanation and two for the limitation plus assessment.

## EC16-A: portable mapping

Stable lesson alpha and item beta should map to the destination's current database ids, even when those ids differ from the source installation. A missing item produces skipped counts for affected review and attempt rows rather than guessed mapping. At seventy-five XP the plan recomputes level two; current streak seven with longest three produces longest seven. buildContentIndex and planImport are pure planning helpers in this exercise. Award two points for each mapping, skipping, normalization, and no-write distinction.

## EC16-B: replacement semantics

Adding imported totals and ledger sums can count the same earning twice. A merge design must define event identity for attempts, unique completion identity, and day/key semantics for quests, plus conflict resolution for state. Repeated historical attempts are not automatically duplicates to discard. Allocate two points for accounting, two for identity questions, and two for history-versus-state reasoning. The existing server import replaces the target learner's histories inside a transaction rather than implementing that proposed merge.

## EC16-C: preview and restore evidence

The plan should record the expected authored version, stable identity changes, backup result, and a separate restoration experiment with mapped learner histories. exportProgress uses the supplied client but does not always open its own encompassing read transaction; default-client calls should not be advertised as guaranteed single-snapshot reads under concurrent writes. Award two points for preview/version handling, two for meaningful restore evidence, and two for the read-consistency limitation.

## EC17-A: arithmetic and identity

Exact depletion succeeds at zero. A result below zero or above maximum int rejects. A case-varied SKU can match the case-insensitive dictionary; a missing SKU returns false. The long intermediate prevents integer wraparound from corrupting the range decision. Rejected operations should preserve all item records. Allocate two points for boundary outcomes, two for identity and overflow reasoning, and two for full-state assertions.

## EC17-B: parser and import phases

A correctly quoted multiline name is one field within one parsed record. Duplicate normalized SKU fails row validation and preserves the previous inventory. Malformed quoting fails parsing before row validation. A valid header-only document replaces with an empty inventory under the current code. Allocate two points for parsing distinctions, two for validation and preservation, and two for explicit replacement behavior. A split-on-comma implementation cannot satisfy the quoted-field contract.

## EC17-C: transfer planning

The proposed transfer validates positive quantity, distinct existing identities, source capacity, and destination range before changing either record. A broken implementation subtracts from source first, then rejects destination overflow, leaving an invalid partial transfer. Capture complete source and destination records before the call and compare them after rejection. Award three points for contract, three for boundary cases, and two for the mutation and detecting assertion. This is a learner extension, not current InventoryBook behavior.

## EC18-A: edit ownership and concurrency

The route uses authenticated owner identity, loads only the owner's product, compares submitted version, changes metadata and increments version, adds audit, and saves. The configured concurrency token protects against a writer changing the row after the initial comparison. A precheck without save-time enforcement would leave that interval unprotected. Allocate four points for the trace and two for the race explanation.

## EC18-B: adjustment matrix

The first minus-two operation from stock five/version one produces stock three/version two, one adjustment audit, and one receipt. An exact retry returns the stored result with no new stock, audit, or receipt effect. Same key with changed input conflicts. New key with stale version conflicts without a successful update. A current-version out-of-range request also conflicts without changing stock. Allocate three points for success and exact retry, three for rejection effects, and two for explaining fingerprint versus expected-version roles.

The exact retry can use the original stale version because the receipt lookup recognizes the already committed command first. Its response is the original outcome, not a claim that no later operation changed the product. That distinction is essential to a correct browser refresh design.

## EC18-C: list and ownership evidence

total counts the owner-scoped filtered population before paging; items contains only the requested page. Product id breaks equal price or stock ties. A two-account HTTP test should verify that another owner's rows never enter either count or page and that tied values have predictable order. A screenshot alone cannot prove those server predicates or hidden rows. Allocate two points for each population, ordering, and evidence distinction.

## EC19-A: response categories

Successful JSON returns parsed data. Successful empty content returns null. Validation Problem Details becomes an error combining title and field messages. A transport failure can throw before an HTTP response exists and therefore lacks an attached status from the helper. Allocate two points for success handling, two for structured failure, and two for uncertainty classification. A missing status does not prove the server failed to commit.

## EC19-B: retry and reconsideration

The lost-response experiment preserves idempotency key, delta, and original version, then checks one durable adjustment and receipt. The stale-edit experiment requires loading current data and reconsidering the edit rather than silently replacing the version in an old request. Both need persisted-state assertions and separate UI feedback assertions. Allocate two points each for stable retry identity, stale-version policy, database evidence, and interface evidence.

## EC19-C: restoration checks

Use the actual configured database path and an isolated destination. Establish that the server is stopped rather than relying only on a flag. Check integrity and expected tables, then start the restored application and inspect accounts, products, stock, versions, receipts, and audit. The script's Products and Users queries do not prove all those semantic properties. Allocate two points for environment/path, two for basic checks, and two for application-level restoration evidence.

## EC20-A: design defense

A strong defense states invariants before implementation choices. For the curriculum project, stable meaning and unchanged rejection govern the design. For transfer, both quantities, versions, audit, and receipt must form one decision, with owner scope and exact retries. The reviewer should change one premise and require a new prediction. Award four points for explicit invariants, three for a suitable fixture and failure model, and three for correct adaptation to the changed premise.

## EC20-B: evidence critique

Replace all tests passed with named commands, working directories, fixture ownership, actual counts, and the layer each run exercised. Mark unrun browser recovery as unknown rather than inferring it from HTTP success. A missing late-failure test or commit-then-response-loss case can materially weaken an atomicity or idempotency claim. Award four points for reproducible evidence, three for honest limitations, and three for a consequential missing test with a justified observable.

## Capstone review guidance

Do not provide a copy-ready final implementation before the learner attempts the projects. Review the contract, identity ledger, test cases, and failure experiments first. A solution can use different internal structure and still meet the rubric if its observable guarantees are supported. Conversely, matching the reference's names does not compensate for partial mutation, guessed identity, or duplicated effects.

The completed course supplies explanations, worked traces, exercises, hints, solution criteria, and rubrics. It does not claim the learner has completed the capstones or that proposed features have been added to the applications. That separation keeps the curriculum useful as an independent training route while preserving honest evidence about the original code.
