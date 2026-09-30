# Time and reward prediction lab

This second lab tests real pure helpers used by the new chapters. It covers streak thresholds, level boundaries, preservation of an input snapshot, missed-day handling, local calendar arithmetic, carryover between review events, concept-strength projections, duration validation, quest templates, and achievement eligibility. It does not call the award service, create database rows, execute learner programs, or launch an interface.

Run it from the original Skillforge root with the existing installed TypeScript runner:

```powershell
node node_modules/tsx/dist/cli.mjs astraupskill/advanced/extended-course/labs/time-and-reward-predictions.ts
```

The process selects America/Los_Angeles for its own timezone before constructing the tested dates. This does not edit the shell's environment or the application's configuration files. Recording that choice is part of the experiment: the spring transition calculation would not produce the same elapsed-hour result in a UTC process. If the runtime cannot honor the timezone, the corresponding assertion should fail visibly rather than silently weaken its expected value.

## Prepare an independent worksheet

Before running, calculate the lesson awards at streaks four, five, ten, and thirty. Mark the multiplication and rounding step. Then use the level curve to locate seventy-four, seventy-five, two hundred ninety-nine, and three hundred XP. These boundary cases distinguish both a multiplier-step error and a level-threshold error. A single large balance would be less diagnostic.

Next calculate a lesson that extends a four-day streak to five from a forty-XP baseline. The expected base award is thirty-nine and the resulting XP is seventy-nine. The lab deliberately calls only applyActivityProgress, so it does not add quest or achievement bonuses. Describing its result as the full server award would be incorrect. The richer fifty-two and sixty-two XP examples in chapter six require the separate server orchestration and stated catalog assumptions.

For the clock experiment, compare one calendar day with twenty-four elapsed hours across the selected spring transition. Write the resulting local hour and elapsed duration before reading output. The lab then checks daysBetween and a UTC timestamp whose local date is the previous day. These are separate observations: calendar scheduling, streak-day counting, and daily-key formatting each use time differently.

Finally, carry a good review result into an again event three local days later. The second event must retain the positive prior stability and increment the existing repetition count. If your calculation starts over from the initial state, the resulting stability and repetitions expose the mistake. The ten-minute due delay is measured from the second supplied time.

## Interpret a passing run narrowly

The runner uses exact comparisons for discrete values and a small tolerance for calculated floating values. It compares the input progress snapshot before and after the pure activity call to detect mutation. Its assertion count is reported by the runner; it is not a count of database scenarios or browser journeys. The quest cases inspect templates, so they do not prove the metadata-preserving upsert behavior of ensureTodaysQuests.

The achievement cases establish eligibility on either side of the fifty-XP boundary. They do not install an Achievement row or pay its reward. A server-level test would need those rows and the transaction owner. The duration cases establish the schema's rounding, cap, and rejection behavior, but a direct service caller still needs to pass through the intended validation boundary to receive those guarantees.

If a case fails, keep the actual output and check the relevant source before changing the expected value. A source change can intentionally alter a contract, but the chapter and its independent arithmetic should then be reviewed together. Never fix a test by replacing a hand-derived constant with the function's own output. That would remove the disagreement the exercise was designed to reveal.

## Optional independent extensions

Add a proposed fall-transition case and predict whether a local calendar day spans twenty-five hours. Add a difficulty-clamp scheduling case near ten and a missing-last-active-date streak case. Keep those extensions in a disposable exercise file and explain the boundary each targets. Do not add dozens of ordinary dates merely to inflate a case count; choose dates that distinguish competing implementations.

Your evidence card should name the command, timezone, observed assertion count, and three excluded boundaries: database atomicity, persisted reward reconciliation, and interface feedback. This makes the successful run useful to another engineer without turning a small deterministic lab into a claim that the entire application has been validated.
