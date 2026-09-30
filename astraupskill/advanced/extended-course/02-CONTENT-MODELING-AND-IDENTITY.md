# 02 - Model authored content without losing learner identity

A curriculum is more than a tree of pages. Skillforge stores authored content alongside learner history, and the connection between them must survive editorial change. This chapter follows one lesson through parsing, installation, reordering, retirement, and restoration. You should understand object properties, arrays, and a basic foreign key. The key skill is distinguishing a valid representation from a stable identity and from a pedagogically useful exercise.

Read [content-schema.ts](../../../src/lib/content-schema.ts), [the Prisma schema](../../../prisma/schema.prisma), [seed-content.ts](../../../scripts/lib/seed-content.ts), and [content reliability tests](../../../tests/unit/content-reliability.test.ts). These files establish different contracts. The parser describes accepted authored shapes. The database describes persisted relationships and uniqueness. The synchronizer decides how authored identities map onto existing rows. Tests provide selected examples of preservation and rollback. None of these alone is the entire content contract.

## Three meanings of valid

An MCQ payload requires at least two choices, an answer string, and an explanation string. The shape parser does not, in that definition, prove that the answer occurs among the choices. Nor does a string type prove that the explanation is useful or even nonempty. A CODE payload requires a starter, a function name, at least one test, and a reference solution. A test with one ordinary positive number may satisfy the shape while missing the very boundary the lesson is supposed to teach.

A course has modules, lessons, content blocks, and knowledge items. Several arrays in the course schema do not have a minimum length. A lesson can therefore parse with no knowledge items even though the completion service rejects an installed lesson with no active items. This is not a contradiction: authoring syntax and completion eligibility are different boundaries. Your diagnostics should say which boundary rejected the object instead of claiming that every parseable course is completable.

There is a third boundary after structural and operational validity: instructional quality. A lesson can parse, install, and complete while teaching a misleading rule. For example, a cloze exercise that treats two distinct database terms as interchangeable may be technically gradeable but pedagogically wrong. A responsible author writes an explicit outcome, a counterexample, and an explanation of why the rejected answer matters. Automated validators can assist this review without replacing it.

Consider a proposed lesson titled Reserve stock before checkout. Its outcome is that the learner can reject a reservation larger than available stock without changing the stock count. A good test set distinguishes exact availability, one unit too many, zero requested quantity if allowed, and an invalid negative quantity. A weak test set checks only reserving two items from ten. Both can contain a reference solution; only the stronger set begins to establish the advertised boundary. The product schema cannot infer the missing cases from the title.

## Identity is not order

The database gives Module, Lesson, and KnowledgeItem both a row id and an optional contentKey. It also stores order. For a knowledge item, the source comment states that order is a display position and the immutable content key identifies the authored item across reordering. This separation permits a lesson to move without making its existing review state appear to belong to a new learning object.

Imagine installed lesson row L42 with content key lesson-stock-reservation, at order two in a module. Mira has a completion pointing to L42 and a review state pointing to item K71. An editor moves that lesson to order one and changes its title. If synchronization matched only the old position, it could attach Mira's completion to a different lesson or create a fresh row and strand her history. Matching the authored key preserves the row identifier while changing presentation fields.

```text
Authored lesson id: lesson-stock-reservation
                |
                v
Stored Lesson.contentKey -> stable Lesson.id L42
                                      |
                                      +-- LessonCompletion.lessonId
Stored item contentKey -> stable KnowledgeItem.id K71
                                      |
                                      +-- ReviewState.knowledgeItemId
                                      +-- Attempt.knowledgeItemId
```

This diagram deliberately keeps authored and stored identities separate. The synchronizer may generate a database row identifier for a new item. It does not require the authored id to be the database id. An export, backup, or content migration that confuses these namespaces can appear correct on a freshly seeded database and fail on an existing learner installation. Use fixtures with established history when testing identity preservation.

## The synchronizer adds stronger requirements

The authored schemas allow optional ids for modules, lessons, and knowledge items, but syncContent checks that all such ids exist and are unique across the supplied keys. It also checks uniqueness of course slugs and problem slugs. A parsed object can consequently fail synchronization before the transaction begins. That distinction is useful when authoring tools assign ids as a separate step, but callers must not describe parsing as the final installation check.

During synchronization, the code builds maps of existing content keys and legacy rows. Existing courses and problems match by slug. Modules, lessons, and items prefer their content key. Legacy rows without authored identity can be adopted using parent and descriptive information, with each matching legacy row consumed once. This compatibility path is narrower than a general fuzzy title matcher. It should not become a justification for changing stable ids whenever an editor changes a title.

The importer first inspects installed metadata and counts before taking the expensive path. Its catalog version is derived from serialized authored courses and problems. A matching source hash alone is insufficient for an unchanged result: the implementation also requires the legacy snapshot metadata, expected active counts, and no missing active identities. These extra checks can detect certain incomplete or accidentally archived installations. They do not amount to a field-by-field checksum of every installed payload, so avoid claiming universal corruption detection.

A useful debugging question is therefore whether unchanged means source bytes are unchanged, installed inventory is plausibly complete, or every persisted value has been independently compared. In this implementation it combines a source version with selected installation checks. When writing a proposed integrity audit, state the stronger guarantees you want and the additional data you would compare. Do not silently attribute those guarantees to the existing fast path.

## Why positions are temporarily moved

Module order is unique within a course, lesson order within a module, and knowledge item order within a lesson. Swapping two existing positions by naively updating the first row can collide with the second row's current position. The synchronizer moves old positions below the previous minimum and marks them archived before writing the new catalog. Distinct row identifiers help create distinct temporary positions. This prepares a collision-free space for the authored ordering.

All of that work happens within the content synchronization transaction. If a later malformed catalog causes a uniqueness failure, the earlier archiving and position changes must roll back. The content reliability suite includes a case with duplicate lesson order and compares the resulting lessons with the baseline. The important invariant is not merely that an error is thrown. It is that a rejected update does not leave the installed catalog half archived.

The upsert helper also separates SQL identifiers from authored values. Table and column identifiers come from fixed calls; authored strings and JSON are bound as values. The batching calculation stays under a conservative parameter budget. A title containing an apostrophe and SQL-looking punctuation should round-trip as text. That is a storage correctness concern, not a reason to strip meaningful punctuation from educational prose.

## Retirement preserves evidence

Removing a lesson from the supplied active catalog retires it through archiving rather than deleting all its learner history. In the existing reliability test, a completed lesson and a review state survive retirement, and the review repetition count remains four. Restoring the same authored content can reactivate the same lesson row. This is a stronger and more useful scenario than installing a new catalog into an empty database.

There is a policy question that preservation alone does not answer: should a radically changed exercise retain the same learning identity? If the prompt is corrected for spelling, preserving the key is natural. If the learning objective changes from array filtering to transaction isolation, retaining prior mastery may misrepresent the learner. The current key mechanism gives authors a tool; deciding when content is genuinely new is an editorial responsibility. A proposed authoring policy should document examples rather than equating every textual edit with either a rename or a replacement.

Legacy backup positions introduce another namespace. The synchronizer records mappings based on course slug and old module, lesson, and item positions before later rearrangements. The tests check that an earlier positional backup key still resolves to the original lesson after reordering. This illustrates why a migration often needs a historical mapping rather than only the current catalog. A current order number cannot explain what that same number meant in an older backup.

## An author's review worksheet

For each new learning object, record its stable authored id, intended outcome, required prior knowledge, runtime, visible examples, hidden boundary cases, reference solution assumptions, and retirement policy. Separate the runtime from the topic label for standalone problems: the schema has both language and runtime because a problem categorized under one technology can be executed in another supported runtime. Do not infer execution routing from the label shown in a catalog card.

Then review one adversarial example. Could an incorrect implementation pass every supplied test? Could the intended correct implementation fail because the expected output uses an inconsistent representation? Could a reordered lesson accidentally acquire a new id? Could a removed item remain visible through a query that ignores archived? The worksheet turns content review into a series of falsifiable checks instead of a general impression that the lesson looks polished.

## Independent practice

Exercise EC02-A, contract separation, is worth six points. Construct a written example of an MCQ that passes the declared payload shape but is not answerable through its listed choices. Explain which relation the shape fails to enforce. Then propose an authoring validation rule and two cases for that rule, including one valid item. Do not modify the shared schema for this exercise; the deliverable is a validation design and its limitations.

Exercise EC02-B, identity ledger, is worth eight points. Start with two lesson rows, two authored keys, one completion, and one review state. Draw before and after tables for a reorder plus a title change, followed by retirement and restoration. Mark every value that must remain stable and every value permitted to change. Include row identifiers, content keys, parent links, order, archived flags, completion links, and review repetition count. A drawing that tracks only titles is incomplete.

Exercise EC02-C, failed import, is worth six points. Propose a disposable database test where two lessons claim the same order in one module. State the expected rejection and the exact baseline projection to compare afterward. Include archived flags and parent associations. Explain why asserting only the number of lessons would miss a partially applied update. As an extension, add a quoted title and verify that it remains literal text after a successful import.

The assessment standard is preservation under meaningful change. You should be able to explain why stable keys protect learner history, why parsing does not imply completion eligibility, and why the importer needs transactional rollback while rearranging positions. Continue with [authoritative grading](03-GRADING-AND-EXECUTION-BOUNDARIES.md), then check your reasoning against [the separated solutions](SOLUTIONS-01-04.md).
