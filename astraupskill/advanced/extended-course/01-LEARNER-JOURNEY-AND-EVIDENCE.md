# 01 - Follow a learner decision across the application

This chapter teaches a method for understanding Skillforge before changing it. The objective is to turn a visible learner action into a sequence of contracts, then choose evidence that could disprove your explanation. You need basic TypeScript reading skills, familiarity with an asynchronous function, and the ability to distinguish an object from a database row. You do not need to run the application or modify the learner database. The worked investigation is deliberately read-only.

The current implementation discussed here is the source in this checkout. Proposed exercises are marked as exercises; their acceptance criteria are learning requirements, not claims that the product already implements them. Start with [the local profile service](../../../src/server/user.ts), [server actions](../../../src/server/actions.ts), and [the database schema](../../../prisma/schema.prisma). Follow the links while reading. A diagram is an index to evidence, not a substitute for the source that establishes the behavior.

## A local learner is a product decision

The schema describes a local-only, single-learner application. The profile service uses the constant local user identifier and obtains that learner through an upsert. It does not authenticate a remote account. This distinction matters even though many services accept a user identifier. A parameter can support testing, query scoping, or future reuse without implying that a complete multi-user security boundary exists. When explaining a service, state what its caller supplies and what the product actually supports.

On a first call, getCurrentUser creates the learner and a nested progress row. On subsequent calls, its empty update preserves the existing profile. It also calls ensureProgress if the learner exists without a progress relation. Consequently, this function has a read-like name but can write. A page-loading investigation that labels every profile lookup as side-effect-free would be incorrect. The repair behavior is useful, but it belongs in your account of what happens on first use and in unusual partially populated fixtures.

The returned LocalProfile is a projection, not the raw database user. It parses goal and experience with fallbacks, parses focus tags, converts the onboarding timestamp into a Boolean, and includes values from Progress. The displayed daily XP target therefore comes from another table. If the learner reports that a setting saved but the dashboard disagrees, a useful first question is which representation each surface reads. A screenshot cannot answer that question alone.

Consider a learner called Mira. Mira first opens the app with no local user row. The service creates the local learner with its default name and default progress. Mira then submits onboarding with a name, a goal, experience, a daily XP goal, and optional daily minutes. The action validates the payload, invokes updateProfile, revalidates progress surfaces, and redirects home. The profile service writes user fields and, when supplied, updates the progress target separately. This is a concrete sequence of calls, not a promise that every profile update is one encompassing transaction.

## Draw boundaries before counting calls

A useful trace has four columns: input, decision, effect, and returned evidence. For onboarding, the input is an unknown browser payload. The action's schema determines which values are accepted. The profile service supplies the local identity and performs updates. The action then invalidates named paths and redirects. Do not collapse those steps into the statement that the form saves successfully. That phrase hides validation failures, persistence failures, navigation behavior, and stale rendered state.

```text
Learner intent
  -> browser event and payload
  -> server action parsing
  -> local learner lookup
  -> domain service and database effects
  -> returned projection or redirect
  -> refreshed interface
```

Each arrow introduces a different possible defect. The browser can send the wrong lesson identifier. Parsing can reject an otherwise understandable value. A service can choose the wrong row. A transaction can fail. A response can be lost after a successful commit. A component can display a stale summary. These defects demand different experiments. Repeatedly clicking the button supplies little diagnostic information unless you record which boundary you are testing.

For example, completeLessonAction parses lessonId and assisted, gets the local learner, and calls completeLessonForUser. It returns only the award summary from that service. The service's newlyCompleted field is not forwarded by this action. A proposed interface that depends on that field cannot simply assume it already arrives in the browser. The correct implementation task would include changing an explicit action contract and checking its consumers, or designing the interface around information that is actually returned.

The review action follows a different projection. It returns the award summary together with correct and expected from the review service. An older client may send a correct property, but the action does not pass that claim into the service. This is an instructive compatibility choice: accepting a field does not make it authoritative. When you document a boundary, inspect the destructuring and the actual call arguments, not only the input type declaration.

## Build an evidence ladder

Suppose the visible symptom is that Mira answered a review correctly but saw no expected progress. Start with the smallest claim that matters: was the stored answer graded as correct by the service? A pure grading test can answer how a particular answer shape is interpreted. It cannot establish that the current browser sent that shape, that the correct stored item was selected, or that the transaction committed. Move outward only when the narrower claim has useful evidence.

A source trace establishes intended code paths. A pure test establishes behavior for particular inputs to a helper. A database integration test establishes coordinated effects against an owned fixture. A browser test establishes a particular interface sequence in its configured environment. A manual observation establishes what one person saw in one run. These forms of evidence complement each other; they are not interchangeable levels on a single automatic pass scale. A browser assertion about text can pass while an unobserved duplicate row exists.

Write an evidence card with the exact command, working directory, selected test, fixture ownership, expected outcome, observed outcome, and limitation. If a guarded database test skips in an ordinary test run, record skipped. Do not translate exit code zero into a claim that SQLite rollback was exercised. If a command imports the real retry helper but uses a fake operation, describe it as a helper test. It proves classification and repetition behavior, not the database engine's lock scheduling.

An effective card also states what would change your mind. For a claim that a repeated completion does not award again, a second base lesson XP event for the same completion scenario would contradict the claim. For a claim that a rejected review leaves state unchanged, compare the entire relevant state projection before and after, not just the row count. Updates can violate the claim without creating any new rows.

## A worked incident: success with a missing response

Imagine that the service commits completion, but the browser loses the response. Mira cannot tell whether the operation finished. On a later request for the same eligible lesson and learner, the unique completion key is the important protection. The second request reaches an attempted completion insert, encounters the recognized completion uniqueness conflict, and the service returns a no-award summary. This is a database-backed response to repetition; it is not proof that every button is disabled at exactly the right moment.

Now separate three observations. First, the initial transaction committed a completion and its related effects. Second, the repeated request did not create another completion award. Third, the interface recovered to an understandable state. The service code supports an investigation of the first two. The third requires examining and exercising the interface. A curriculum exercise can propose a browser recovery design, but must not advertise that design as an implemented guarantee merely because the service is idempotent for this operation.

The same incident also reveals a scope boundary. Completion idempotency uses learner and lesson identity. It is not a universal idempotency key for every action. Review attempts represent repeated learning events and use another flow. Problem submissions store attempt history and have their own first-success award logic. Reusing the phrase safe to retry across all three paths without checking their write semantics would erase the very distinction the learner needs to understand.

## Work from a question, not a file tour

A file tour often becomes a list of names that nobody can use. Replace it with a question that crosses a small number of boundaries. Where does the daily goal originate? Which fields decide whether completion is eligible? Does an assisted code review execute its code? Which values survive a reset? Each question gives you a stopping condition and a relevant source set. It also makes uncertainty visible: a claim outside the inspected path remains unverified.

For the daily goal question, trace the onboarding schema's accepted range, the profile update, the Progress field, and the returned LocalProfile. For the reset question, inspect the explicit deletion list and the fields in progress.updateMany. Do not run resetProgressAction as an exploratory test on your own learner data. Its name accurately describes a destructive product action. A proposed reset lab should instead specify a disposable fixture and an assertion for every kind of learner history that the action promises to remove.

Keep a distinction between identity and presentation throughout your notes. A learner name is mutable display data; the local identifier is the query key. A lesson title is display data; the completion refers to lessonId. A course order is presentation data; it does not independently explain content identity during imports. This habit becomes essential when later chapters examine stable content keys and preservation of review history during reordering.

## Independent practice

Exercise EC01-A, boundary map, is worth six points. Trace a settings update containing only dailyXpGoal. Identify the schema used by the action, the identity source, the user update call, the conditional progress update, the revalidated paths, and the return value. Your submission must explain why a partial input does not require the caller to send a complete onboarding profile. Do not claim that omitted fields are reset to defaults without checking the parsed object and update arguments.

Exercise EC01-B, evidence selection, is worth six points. A teammate reports that a repeated completion displayed another celebration. Design three distinct checks: one for duplicate persisted awards, one for the action's returned data, and one for interface behavior. For each, name one thing it cannot prove. You receive no credit for writing run all tests without selecting an observable. The goal is to make a disappointing result informative.

Exercise EC01-C, recovery specification, is worth eight points. Draft a proposed browser recovery state machine for a response lost after completion. Include idle, pending, uncertain, and confirmed states; an allowed transition for a repeated request; and an explicit rule about when the interface may claim that new XP was earned. Keep the proposal separate from current implementation. Include a test where the first server operation succeeds but its response is withheld, followed by a repeat that returns a no-award summary.

Before opening the solution guide, explain the journey aloud in ninety seconds. Use a concrete learner action, one validation decision, one persistence boundary, and one observable result. If your explanation contains only architectural nouns, replace them with verbs and values. The chapter is complete when another reader can follow your evidence and identify exactly which claims remain proposals.

Continue with [content contracts](02-CONTENT-MODELING-AND-IDENTITY.md). Hints and answers are deliberately separated in [the first installment solution guide](SOLUTIONS-01-04.md).
