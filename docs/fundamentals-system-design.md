# Fundamentals and system design

This edition adds 12 courses with 120 distinct lessons. Eight courses reinforce
programming and backend fundamentals, and four courses develop system design
reasoning. They extend the existing curriculum with detailed explanations,
worked examples, retrieval questions, and executable models.

The edition contains 38,313 prose/callout words, 360 reasoning questions, and
40 JavaScript labs with 242 manually authored fixtures. The combined library
has 114 courses, 9,007 lessons, and 35,317 checks, plus the existing 449
standalone problems.

In **Tracks**, choose **Fundamentals** or **System design**. Each collection keeps
the existing language, topic, level, and progress filters. Lesson answers enter
the same review queue as the rest of the curriculum after completion.

## Learning sequence

1. Programming fundamentals: values and control flow; functions, scope, and
   state; arrays and records; debugging, testing, and algorithmic reasoning.
2. Backend fundamentals: HTTP and APIs; relational modeling and transactions;
   asynchronous work and concurrency; validation and security boundaries.
3. System design: requirements and capacity; distributed data and coordination;
   reliability and operations; complete design case studies.

Predict the worked example before reading its explanation. Solve the checks
without looking back, then explain why each alternative fails. For a code lab,
write down the contract and a boundary case before implementing it. Revisit
missed concepts through the review queue and apply the idea to a different
example before moving on.

Design exercises state their workload, assumptions, and correctness promises.
All new executable labs run JavaScript. Their calculations and simulations are
small teaching models; the text discusses the network, persistence, concurrency, and operational concerns
that a production implementation must address. Primary references are linked
in lesson prose and open in a separate tab.

## Authoring

Three Astra agents authored the programming, backend, and system design areas.
The source modules live in `scripts/deep-dive-specs/`. Rebuild and validate with:

```sh
npm run content:deep-dives
npm run validate:deep-dives
npm run db:seed
```

The generator writes 12 compact course packs to `content/deep-dive-packs/` and
a checksum manifest to `content/_authoring/deep-dive-manifest.json`. The existing
loader reads these alongside core courses, workshops, and scenario practice.
No additional exercise compiler or network fetch is required when a learner
opens a lesson.

Course, module, and lesson keys determine immutable identities. Preserve those
keys when revising wording. Checks can declare a stable `key`; otherwise their
authored position identifies them, so preserve that order during revisions.

The validator checks schemas, hashes, identities, distinct lesson titles and
prose, explanatory depth, multiple-choice answers and distractors, and fixture
uniqueness. It executes every reference with the production JavaScript grading
harness, verifies inputs remain unchanged, and confirms that starters fail.
Fixtures are manually authored in each specification. These checks supplement
content review; they cannot prove that every pedagogical explanation is complete.

Catalog results remain paginated at 12 courses per page. Course outlines
and deferred editors retain the loading improvements from the previous edition.

## Verification

All 40 reference solutions pass their 242 fixtures through the production
grading harness; all 40 starters fail as intended. Content validation also
passes the build-time loader, and checks 544 unique module, lesson, and item
identities. The authored answer positions are distributed 91/93/98/78 across
the four choices; the app additionally shuffles them for display.

Installation was verified against its automatic pre-update backup: every row
and field in the learner-history tables is unchanged, SQLite integrity is
`ok`, and the foreign-key check reports no violations. The installed content
version is `ea1679c9ee5c0218`.

Lesson completion keeps its review seeds, XP, and progress writes atomic, with
a bounded 30-second transaction budget for slower local machines. All 18
isolated database tests pass, including a save that exceeds Prisma’s default
five-second budget, duplicate completion, and rollback without retry on an
expired transaction. The 22 focused catalog, content-loader, and Markdown tests
also pass.

Development disables Turbopack’s persistent filesystem cache in this Next.js
16.2.9 setup after repeated restarts dropped nested lesson and API routes.
Route discovery recovered with that setting disabled. TypeScript and scoped
lint checks passed before the final development-config and browser warm-up
adjustments. Collection navigation passed browser checks, and reasoning/code
interactions were exercised, but the final complete mobile lesson-flow rerun
was stopped when work was wrapped up. A production build was not rerun.
