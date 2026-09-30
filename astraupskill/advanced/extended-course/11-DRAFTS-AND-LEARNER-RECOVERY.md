# 11 - Protect a learner's draft without overstating recovery

A saved editor draft and a committed learning event are different resources. Skillforge can preserve code in browser storage while a server save fails, and a server transaction can commit while its response never reaches the browser. This chapter gives each resource an identity and a failure model. Its current-behavior anchors are [draft helpers](../../../src/lib/drafts.ts), [the lazy workspace](../../../src/features/lessons/exercise-workspace.tsx), [the editor implementation](../../../src/features/lessons/exercise-workspace-editor.tsx), and [lesson completion UI](../../../src/features/lessons/lesson-player.tsx). Recovery enhancements described as exercises are proposals.

## Identify what is saved

EditorDraft declares code, version, assisted, and savedAt. saveDraft serializes the object under a key prefixed with skillforge:draft and returns a Boolean indicating whether localStorage accepted the write. readDraft parses the stored value and requires code and version to be strings. It catches parsing or storage failures and returns null. Its runtime check does not fully validate every property in the declared interface. A TypeScript interface is not a complete validator for previously stored browser data.

The draft version hashes starter code together with serialized tests. That is useful for detecting a change to those inputs, but it is not a cryptographic content identity and does not include every possible exercise property. A prompt-only edit, runtime change, or different grading configuration may not be represented if the caller supplies the same starter and tests. A proposed stronger version policy should state which changes invalidate a draft and which merely warrant a warning.

A draft key identifies an editor location; a lesson completion identifies a durable learner-and-lesson decision. An Attempt identifies historical review evidence. Do not delete or overwrite one simply because another changed. A learner may want to retain an exploratory solution after completing the lesson, and a failed server save does not make the code itself invalid. The correct retention policy follows the resource's purpose.

## Work through a storage failure

Imagine the learner writes a careful solution while browser storage is unavailable. saveDraft returns false. The function does not throw that failure to its caller, so a caller that ignores the return value can appear to save successfully. A source audit should follow the return value into the interface before promising the user that every keystroke is durably stored. This chapter does not claim a particular component displays every possible storage failure; the exercise asks you to inspect that boundary.

The download helper creates a text blob, triggers an anchor download, and later revokes the object URL. That gives the learner another way to obtain code, but triggering a browser download is not proof that a file reached a chosen folder or was backed up. The interface can truthfully offer export while leaving the actual browser download outcome to browser behavior. A proposed automated test would observe the download event and contents, not only the button click.

For malformed storage, readDraft returning null is a recovery behavior, not proof that the learner never wrote anything. An interface should distinguish no usable draft from an assertion about the absence of prior work. If you propose a diagnostic message, avoid exposing arbitrary stored content in an error report. The useful facts are the affected editor identity and the kind of parse or storage failure.

## Loading is another state boundary

The workspace loads the editor dynamically with server rendering disabled. An IntersectionObserver opens it when the wrapper approaches the viewport, using a margin of three hundred pixels. A manual Open code editor button provides another path. If IntersectionObserver is unavailable, a short scheduled update marks it visible. These choices keep the editor bundle and DOM work away from the initial reading path.

A loading placeholder is not an empty editor value. Tests that immediately search for editor text after navigation can fail before the editor is mounted. A robust browser experiment first reaches or opens the workspace, waits for the relevant editor state, and only then enters code. This is a concrete synchronization condition, not a reason to scatter arbitrary sleeps throughout tests.

Unmounting, navigation, and changing exercise identity also deserve separate cases. A draft restored under the wrong identifier is more harmful than no draft because it silently associates another solution with the current exercise. A proposed test should use two distinct editors with visibly different code, leave and return, and verify the correct association. Checking only that some text survived is insufficient.

## Completion recovery crosses the network boundary

The lesson player catches completion save errors and tells the learner that answers and drafts remain available for another attempt. The completion service's unique learner-and-lesson decision supports safe repeated completion without another award. That backend property does not by itself prove the UI distinguishes a definite rejection from a response lost after commit. The source and browser evidence must be evaluated separately.

Use a four-state proposal: editing, saving, uncertain, and confirmed. Saving begins when the request is issued. A received validation rejection can return to editing with an actionable explanation. A transport failure with unknown server outcome enters uncertain. A repeat with the same lesson identity can resolve the durable completion decision. A confirmed no-award summary updates current totals without claiming a second newly earned bonus.

The same design cannot be copied unmodified to review submission. As chapter nine explains, a repeated review invocation can represent another Attempt. A future idempotent review command needs its own stable request identity. Likewise, a standalone problem attempt has history semantics different from LessonCompletion. The lesson is to reuse the reasoning process, not to declare one generic retry button safe for every operation.

## Assisted work needs a clear interpretation

The code-exercise wrapper forwards an assisted flag when a passing run is reported. The lesson player also tracks assisted completion and presents it as a reason to revisit the ideas without help. That is a learning distinction rather than a reason to erase assisted work. A draft can preserve useful experimentation while the curriculum separately asks for an independent demonstration.

A proposed practice workflow should therefore have two artifacts: the working solution with any assistance recorded, and a later independent attempt made from a fresh prompt. Merely toggling a Boolean cannot prove independence. Evidence comes from the exercise design and recorded attempt conditions. Do not describe local draft metadata as a tamper-proof examination record.

## Worked recovery ledger: two resources, one interruption

Use a proposed incident ledger with four observations: in-memory code, browser-stored draft, server completion, and received response. Before submission, all but completion may already exist. After a storage failure, in-memory code can remain while the stored draft is older. After a successful server commit with a lost response, completion exists while the browser has no confirming response. These are different rows in the ledger and should not be collapsed into a single saved flag.

Give the learner's code revision a local label such as revision three. The stored draft may still contain revision two because the latest write returned false. A later successful completion does not automatically update that browser draft; those helpers belong to different operations. If the learner closes the tab now, their durable completion and recoverable code may describe different points in the journey. A recovery design should make this understandable without suggesting that the completion database contains the entire editor buffer.

For a proposed test, capture the exact code string before forcing storage failure. Assert that the editor still contains it and that a fallback export contains the same bytes. Then separately simulate a completion response loss and inspect the owned server fixture. The browser assertions establish code preservation; the server assertions establish the durable award decision. Neither should stand in for the other.

The review question is what the interface can safely say at each step. Draft save failed is supported by a false storage result. Completion uncertain is supported by a missing response without known server outcome. Completion recorded is supported by a confirmed durable result or a subsequent authoritative query. Your message should describe the resource whose state is known, leaving the other resource's uncertainty explicit.

## Independent practice

Exercise EC11-A, storage boundary, is worth six points. Design cases for missing storage, malformed JSON, a valid code/version pair with malformed optional metadata, and a failed save. State what the current helpers return and what a caller must inspect before claiming a successful draft save. Propose a user-facing fallback that preserves the code still in memory.

Exercise EC11-B, identity restoration, is worth six points. Specify a two-editor navigation test with distinct code and one changed starter/test version. Define the expected identity association and explain what your chosen version policy considers compatible. Label any stronger version behavior as proposed rather than existing.

Exercise EC11-C, uncertain completion, is worth eight points. Draw the proposed saving state machine and a commit-then-response-loss test. Include the second no-award response and the final displayed totals. Explain why that test cannot be reused as proof that repeated review commands are idempotent.

The chapter is complete when your recovery note identifies the resource, the storage boundary, and the uncertainty being resolved. Continue with [runtime lifecycle](12-RUNTIME-LIFECYCLE-AND-FAILURE-BOUNDARIES.md). The [final solution guide](SOLUTIONS-11-20.md) keeps expected answers separate from these independent designs.
