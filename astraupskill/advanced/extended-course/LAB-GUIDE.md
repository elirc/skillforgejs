# Prediction lab: real pure helpers, bounded evidence

This lab imports the actual content schema, pure answer grader, and review scheduler from this checkout. It creates in-memory knowledge items and checks predetermined expectations. It does not connect to Prisma, read the learner database, execute submitted code, call a server action, or launch the browser. That narrow scope is intentional: you can test the interpretation of response shapes before investigating persistence and interface behavior.

Run it from the Skillforge project root, using the already installed toolchain:

```powershell
node node_modules/tsx/dist/cli.mjs astraupskill/advanced/extended-course/labs/grading-predictions.ts
```

The runner reports thirteen grading predictions, four scheduler predictions, and an unchanged-input assertion. A nonzero exit indicates a disagreement with one of those expectations or a toolchain problem. Read the named assertion and the source before changing the expected value. The task is not to make a test green by copying whatever the implementation returned. It is to decide whether the current contract or your prediction is wrong.

## Predict before running

Cover the expected column in chapter three and write your own answer table. The most useful cases distinguish similar-looking inputs: an MCQ string versus a one-element array, normalized cloze values versus reversed values, and a comma inside one blank versus commas separating blanks. The nested answer case tests the helper's recursive compatibility behavior. It is an observation of the current extractor, not a recommendation to make future clients send deeply nested objects.

The CODE case deliberately contains a plausible correct function but still receives no pure correct verdict. This is the learning point: gradeResponse does not execute it. The lab does not test the Node worker or server code grader. If you describe this case as an executable code failure, you have confused the layer and should revisit the review flow before proceeding.

The scheduler cases all start from stability zero, difficulty five, zero repetitions, and a new state. The injected date is in January, away from a daylight-saving transition in the stated local environment. Work out the four rows using the source formula. For good, difficulty becomes 4.85, base stability starts at one, and the growth calculation produces 2.718. Rounding gives a three-day interval and review state. For again, stability becomes 0.45, interval is zero, and dueAt advances by ten minutes.

The floating-point comparisons use a small tolerance for calculated stability and difficulty. The integer fields, lifecycle, timestamps, and repetition counts compare exactly. This is a useful distinction: an approximate numerical representation is not a reason to weaken every assertion. Conversely, comparing a calculated floating result with a formatted decimal string can introduce an irrelevant failure unrelated to the learning rule.

## What the run establishes

A passing run establishes that these selected in-memory inputs agree with the current pure helper behavior and scheduler formulas. It also checks that the original scheduling object was not mutated. It does not establish database atomicity, correct action validation, ownership of a persisted review state, preservation of timestamps through SQLite, or browser recovery after a lost response. The server's effective-recall rule is explained in the chapters but is not reimplemented here as a fake substitute for testing gradeReviewItem.

For database evidence, the existing repository provides an owned temporary-database helper. Its separate command is shown below for later supervised work; it was not required to run this pure prediction lab. Read its ownership checks and selected suites first. It creates and removes a temporary fixture and should never be replaced with a manually supplied learner database URL.

```powershell
node scripts/test-completion-local.mjs
```

An ordinary Vitest invocation can skip the guarded completion suite without failing the process. A skip is evidence that the ownership gate did its job, not evidence that rollback passed. Keep that distinction in your lab notebook. You may record a successful pure prediction run and an unexecuted database experiment in the same report without pretending they establish the same guarantee.

## Extend the investigation independently

As an optional extension, add a written prediction for a cloze response with one extra blank and for a scheduler state whose difficulty is near its upper clamp. Explain which boundary each case exercises. Another extension investigates local calendar days around a daylight-saving transition. That requires recording timezone and date assumptions; adding a fixed number of milliseconds is not automatically equivalent to the scheduler's calendar-day operation.

Keep all exploratory changes inside a disposable copy of the lab or a clearly owned exercise file. Do not edit the production scheduler merely to make a prediction pass. A proposed behavioral change deserves a separate specification, compatibility analysis, and targeted test. The purpose of this exercise is to learn how to gather evidence before deciding that a behavior should change.

Finally, write a three-sentence evidence card. Name the exact command and its outcome, state the real helpers exercised, and list the most important untested boundary. This compact habit prevents future readers from interpreting a green local script as proof that the entire learner journey has been validated.
