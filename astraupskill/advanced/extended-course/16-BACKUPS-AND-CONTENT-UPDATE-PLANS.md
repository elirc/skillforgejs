# 16 - Preserve progress through portable identities and explicit replacement

A backup is useful only when its identities can be resolved and its restoration behavior is understood. Skillforge separates a pure portable-document layer from database reads and writes. Read [backup.ts in the library](../../../src/lib/backup.ts), [the server backup service](../../../src/server/backup.ts), [content update orchestration](../../../src/server/content-update.ts), and [backup tests](../../../tests/unit/backup.test.ts). This chapter specifies read-only planning and disposable restoration experiments; it does not ask you to import into the real learner database.

## Database ids are not portable meaning

A completion row refers to a database lesson id, but another installation can store the same authored lesson under a different row id. The backup index translates between stored ids and stable authored keys, with legacy positional keys retained for older documents. Problems use slugs and achievements use keys. That mapping preserves meaning across installations better than copying every local cuid into a new database and hoping it refers to the same object.

lessonKeyString prefers stableId when present. itemKeyString prefers itemStableId. Without those fields, positional information is used. buildContentIndex creates both current stable and positional mappings; the server then adds saved legacy aliases when their target row still exists. This is why chapter two's migration snapshot matters after reordering. Current position and historical position can mean different things.

If a key cannot be resolved, the import planner skips and counts that content-linked row rather than guessing. A successful parse does not imply that every referenced learning object exists in the destination. The report must expose skipped counts. Silently attaching a missing review to a similarly titled item would create more misleading history than honestly reporting that the mapping is unavailable.

## Parse, plan, and apply are separate operations

parseBackup validates the document format, version, dates, profile fields, progress, histories, and other shapes. It gives a specific unsupported-version message when the format matches but the version does not. planImport resolves keys, converts dates, deduplicates selected rows according to their unique identities, and prepares a replacement plan. The server import applies that plan inside one transaction.

These layers support a useful preview workflow. First establish that the document is structurally acceptable. Then inspect what it maps to, what is skipped, and what normalized values it will use. Only afterward apply a deliberately authorized replacement in an owned environment. Calling a function planImport should not be described as restoring the database; its output is data describing what would be inserted.

The planner recomputes level from XP and ensures longest streak is at least current streak. It preserves other declared progress values according to the plan. This is normalization of selected consistency relations, not proof that the entire document is historically truthful. A hand-edited file can satisfy its schema while describing events that never occurred. The backup feature transports learner state; it is not a signed examination record.

## Replacement avoids naive double counting

The server import deletes the target learner's attempts, review states, completions, problem submissions, earned achievements, XP events, and quests, then upserts profile and progress and inserts planned rows. Content rows are not part of that deletion list. The operation is replacement rather than additive merge, so repeating the same import does not simply sum the same XP ledger and totals again.

A merge feature would require a separate identity and conflict policy for every history type. Completion can deduplicate by learner and lesson; attempts represent repeated events and need another identity. XP totals and ledger entries cannot both be blindly added. Calling a proposed merge safer because it deletes nothing would ignore the risk of duplicated history and inconsistent accounting. Define the semantics before designing the UI.

The planner keeps the last row for selected unique keys, including completion, review state, earned achievement, and daily quest identity. It does not deduplicate every historical attempt into one row because repeated attempts are meaningful. A worksheet should therefore distinguish repeated unique-state entries from legitimate event history. The same word duplicate can describe either a conflict or an intended repeated learning event.

## A worked cross-installation plan

Suppose a backup completion names stable lesson alpha and a review names stable item beta. The destination index maps those keys to row ids L900 and K901. The planned rows should reference L900 and K901, regardless of the source installation's ids. If another item key gamma is absent, its review and related attempts are counted as skipped in their respective buckets. The report should not hide that loss behind a single imported-row total.

Now change the backup's level to ninety while leaving XP at seventy-five. The plan recomputes level two. Set current streak to seven and longest to three; the plan uses longest seven. These examples are bounded, inspectable tests for the pure planner. They do not require deleting or writing any database rows and make excellent first evidence before an integration restore drill.

For the integration drill, capture the destination baseline, apply a valid replacement, and compare the mapped histories and totals. Then inject a failure during replacement in a disposable fixture and compare all relevant baseline projections. A test that only confirms imported row counts misses changed fields and incorrect identity associations. A backup is proven through meaningful restoration, not merely through the existence of a JSON file.

## Export consistency has a boundary too

exportProgress reads the index, user, progress, and histories using the supplied client and then serializes them. It can receive a transaction client, but the function does not unconditionally open its own encompassing transaction around all reads. Do not claim that every direct call automatically captures a single immutable database snapshot under concurrent writes. The caller's client and execution context determine that boundary.

serializeProgress omits content-linked rows whose ids are unknown to the supplied index and validates the resulting document. This prevents exporting meaningless local references, but it also means index completeness matters. A diagnostic should compare expected source populations with the exported document when investigating missing history. The pure serializer's schema success is not a complete source-to-export reconciliation by itself.

## Content preview is not a restore

previewContentUpdate loads authored content, compares lesson identities and version metadata, and reports counts such as added and retired lessons. applyContentUpdate reloads authored content and checks the expected version so a changed catalog requires another preview. It requires a local SQLite URL, invokes the database backup script, and then synchronizes content. These are concrete mutation steps, separate from the read-only preview.

The source version comparison prevents applying a different authored catalog from the one the caller expected. It does not establish that every learner-facing consequence has been approved or that every backup restore was tested. A responsible update note combines identity changes, preservation tests, and backup evidence. Do not conflate a raw database backup with the portable progress document; they serve related but different restoration scenarios.

## Worked duplicate plan: skipped and collapsed are different counts

Consider a backup with two completion entries that both resolve to the same destination lesson, one completion whose key is absent, and two attempts on a known item. The planner's unique-state handling keeps one completion for the resolved lesson, using the last mapped entry. The missing completion increments its skipped bucket. Both attempts remain because they represent event history. Therefore input length, planned insertion length, and skipped count need not add up as though every difference were missing content.

A reviewable preview should distinguish unresolved mapping from collapse under a unique key. The current skipped report counts unresolved rows; it is not a general count of every input row omitted by deduplication. If a future UI promises a full reconciliation of input and output counts, the planner may need additional reporting fields. That is a proposed enhancement rather than a fact already established by skippedTotal.

For the pure exercise, give the two completion entries different timestamps and assisted values, then predict which survives. Keep the input document unchanged and inspect only the planned output. This catches a common misunderstanding that a uniqueness rule merges arbitrary fields from duplicate entries. The current Map-based last-entry policy selects a row; it does not combine the earliest date with the most recent assistance flag.

## Independent practice

Exercise EC16-A, mapping plan, is worth eight points. Build a small content index with changed database ids but stable lesson and item keys. Predict imported references, skipped counts for one missing item, recomputed level, and normalized longest streak. Keep the exercise pure and show that no database write is required.

Exercise EC16-B, replacement policy, is worth six points. Explain why adding both imported XP totals and ledger amounts is incorrect. Propose the questions a future merge design must answer for attempts, completions, and quests. Distinguish unique-state deduplication from legitimate repeated events.

Exercise EC16-C, update evidence, is worth six points. Draft a preview-to-apply checklist containing expected source version, identity changes, backup creation, and a separate restore drill. State what exportProgress does and does not guarantee when called with the default client during concurrent activity.

Continue with [the console inventory project](17-CONSOLE-INVENTORY-AND-CSV-ATOMICITY.md). Use [the solutions](SOLUTIONS-11-20.md) after writing the mapping table and replacement semantics independently.
