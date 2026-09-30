# Guided workshop expansion

This guide describes the workshop edition. The later [scenario practice expansion](scenario-practice.md) brings the combined library to 8,887 lessons.

The baseline catalog has 15 courses, 287 lessons, 918 knowledge checks, and
449 standalone problems. This expansion adds three-part workshops around 200 of
those existing problems: 600 additional lessons, bringing the lesson library
to 887 (3.09 times the baseline). The original problem bank and original
lesson identities remain intact.

The catalog now has 22 courses and 2,917 knowledge checks (3.18 times the
baseline), including 400 added executable repair and regression-design labs.

These are new code-reading, repair, and regression-testing activities based
on existing problem contracts, not 600 unrelated algorithms. Each workshop has:

1. **Read and Predict:** an implementation, worked examples, output prediction
   checks, and an investigation of a proposed behavioral change.
2. **Repair and Protect:** a runnable implementation with a verified defect,
   a concrete bug report, reasoning checks, and an executable repair exercise.
3. **Design a Regression:** a supplied correct implementation and a test-design
   exercise requiring learner-authored cases that detect the original defect.

The regression grader executes learner cases against both the trusted
implementation and the original bug. Cases must agree with the contract and
detect the defect. Passing only the supplied fixtures does not complete the lab.

## Runtimes and organization

The workshops use JavaScript and TypeScript. UI State Logic workshops teach
pure helpers, not mounted React components. Service Logic workshops execute
JavaScript, not C#. Course descriptions and language filters make this
distinction explicit. Native C#, SQL, and React courses remain in the core
curriculum. Every scenario is a three-lesson module: reading, repair, then
regression design.

## Maintenance

`content/_authoring/workshops-manifest.json` records source slugs, generated
lesson paths, verified mutations, and counterexamples. Authored JSON and
exercise files under `content/` remain the application source of truth.

- `node scripts/author-workshops.mjs` rebuilds this edition from the problem
  bank. Review its output as a content change if original problems change.
- `npm run validate:workshops` runs all workshop solutions and starters through
  the actual graders, including the regression requirement and TypeScript
  semantic checking.
- `node scripts/check-content-quality.mjs` checks immutable lesson/item IDs
  and multiple-choice answer integrity across the entire library.
- `npm run db:seed` installs the additive content update, automatically backing
  up a populated database first. Existing progress is preserved.

## Library improvements

The catalog searches course titles, descriptions, outcomes, concepts, and
lesson titles. Matching lessons link directly to their player. Filters include
language, difficulty, topic, completion status, and core/workshop collections;
sorting supports curriculum order, title, and estimated duration. Filters and
pagination persist in the URL. Course outlines support search, unfinished-only
filtering, and explicit expand/collapse controls. The player links directly to
individual checks and shows a numeric completion count.

Catalog and recommendation queries select lesson summaries rather than full
lesson content; course outlines fetch item IDs rather than executable payloads.
This keeps the larger library from unnecessarily transferring every exercise.
