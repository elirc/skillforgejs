# Scenario practice and catalog scaling

The subsequent [fundamentals and system design edition](fundamentals-system-design.md)
adds 120 distinct lessons. Counts below describe the scenario-practice edition.

This edition adds **8,000 runnable JavaScript practice lessons across 80
concepts**, with 100 policy/data variants per concept. Each lesson has a contract,
an explanation, a worked example, two prediction checks, an invariant check, and
one executable implementation lab. The variants reinforce a concept; they are
not 8,000 distinct algorithms or separate full-length courses.

The prior catalog had 22 courses, 887 lessons, and 2,917 checks. The installed
edition has **102 courses, 8,887 lessons (10.02×), and 34,917 checks (11.97×)**.
The 449 standalone problems remain separate. New practice packs contain 40,000
content blocks and 54,736 executable fixtures, including hidden edge cases.

In Tracks, choose **Scenario practice** to browse the new sets, **Core curriculum**
for the original learning path, or **Practice workshops** for guided reading,
repair, and regression work. A learner can choose a few variants; completing all
100 variants is not a prerequisite for moving on to another concept. All new
labs use the JavaScript runtime, including state and data-processing exercises.

## Coverage

| Area | Examples |
| --- | --- |
| Numeric policies | Tiered charges, capacity, weighted means, budgets, allocation |
| Array transformations | Stable ranking, chunking, rotations, merges, partitions |
| Text processing | Normalization, masking, wrapping, matching, frequency tables |
| Record pipelines | Lookups, deduplication, snapshots, grouped and rolling aggregates |
| Collection reasoning | Multisets, pair generation, schedules, histograms, matrices |
| Validation and serialization | Parsers, schema reports, projections, JSON trees, checksums |
| State and events | Reducers, LRU caches, retries, quotas, pagination, transitions |
| Algorithms | Search ranges, sliding windows, BFS, dependency order, interval merging |

## Authoring and validation

`scripts/practice-specs/*.mjs` defines the 80 contracts and reference algorithms.
Each specification has an independently authored nonempty anchor, additional
boundary fixtures, a teaching explanation, and plausible reasoning distractors.
The generator checks every anchor across all 100 scenarios before writing packs.
It derives additional expected outputs from the verified reference algorithm;
those generated expectations alone are not an independent proof of correctness.

```sh
node scripts/author-practice-packs.mjs
npm run validate:practice
npm run db:seed
```

The deterministic generator writes 80 complete `CourseSeed` JSON files under
`content/practice-packs/`, plus `content/_authoring/practice-manifest.json`.
IDs depend on the concept and scenario number, not the display order. Preserve
those IDs when editing existing scenarios. Change a contract carefully because
completed lessons and review history retain their identities.

The validator streams one pack at a time, validates the schema and manifest
hashes, checks identities and MCQs, executes all reference solutions with the
production JavaScript grading harness, and confirms every starter fails. It
also checks that these pure reference helpers do not mutate their input.
Fixtures are trusted repository code; the Node VM used for validation is not a
security boundary for arbitrary learner submissions.

Traditional course directories and standalone exercise files continue to load.
Packed JavaScript scenarios need no repeated TypeScript compilation. App
typechecking targets application, tooling, and test files; authored exercise
validation is handled by the content validators.

## Loading changes

- Catalog pages transfer at most 12 course summaries and two matching lesson
  links per visible course. SQLite computes totals and completion counts.
- Course outlines fetch 60 lesson summaries per page. Search and unfinished
  filters execute on the server and remain in the URL.
- Dashboard progress queries read course aggregates without lesson bodies.
  The next-lesson lookup fetches only the selected lesson. Problem recommendations
  use summary fields rather than source code and fixtures.
- Daily quests use reads on unchanged visits, preserving progress while avoiding
  repeated SQLite writes during dashboard loading.
- Editors initialize near the viewport; compiler and runtime modules load when
  their language is run.
- Content synchronization uses identity maps and batched SQL writes rather than
  repeated linear searches and per-row updates. Unchanged content can skip writes.
  Changed content still creates a consistent database backup before installation.

Reproduce read-only query/payload benchmarks after seeding:

```sh
node --max-old-space-size=256 --import tsx tests/helpers/benchmark-catalog.ts
node --max-old-space-size=256 --import tsx scripts/benchmark-feed.ts
```

Query timings depend on disk cache and host load; payload and statement counts
are more stable. These benchmarks do not measure end-to-end browser loading.

On the expanded 8,887-lesson database, the same read-only benchmark verified
eight catalog/filter cases and outline pagination. The old catalog response was
1,120,046 bytes versus 24,389 bytes after pagination (97.8% smaller). Five warm
alternating query runs had medians of 764.5 ms before and 231.2 ms after on this
memory-constrained host. These are server query measurements, not browser load
times. All existing learner-history tables were unchanged by installation.

Browser verification against an isolated copy of the expanded database passed
all five flows: library search, mobile layouts, paginated outlines, rapid filter
changes, and execution of a new scenario lab. Every one of the 8,000 reference
solutions passed the production grading harness; every placeholder starter
failed as intended.
