# 17 - Build inventory invariants before adding HTTP

Inventory Desk provides a console companion that makes domain behavior observable without a browser or database. Its [InventoryBook](../../../projects/inventory-desk/InventoryDesk.Console/InventoryBook.cs) and [console tests](../../../projects/inventory-desk/InventoryDesk.Tests/ConsoleTests.cs) are the reference for this chapter. The independent extension is a proposed transfer operation implemented only in a disposable learner copy. No change to the original application is required to study the existing behavior.

## An inventory is more than a quantity variable

StockItem is an immutable record containing SKU, name, and quantity. InventoryBook holds a dictionary with case-insensitive keys and exposes a sorted array of items. That representation separates lookup identity from display order. Adjust looks up the requested SKU, computes the next quantity using a long intermediate, rejects values below zero or above the maximum integer, and replaces the record only after validation succeeds.

The long intermediate matters. Adding one to the maximum int in an int expression can overflow before a later range check observes the intended mathematical result. Widening the calculation makes the rejection decision about the real sum. The existing tests include overflow and exact depletion, so the exercise is not limited to the obvious negative-stock case.

An unknown SKU returns false without adding an item. A case variation can find an existing item because the dictionary comparer is case-insensitive. A rejected adjustment should preserve the complete inventory projection, not only the targeted quantity. If a future implementation accidentally changes a name, removes another item, or reorders data destructively, a narrow quantity assertion may miss the regression.

## Import stages before replacement

Import parses CSV into rows, requires the exact header sku,name,quantity, and builds a separate staged dictionary. It validates each record for field count, nonblank identity and name, and a nonnegative integer quantity under invariant parsing. SKU is trimmed and normalized to uppercase. Duplicate staged SKUs are errors under the case-insensitive comparer. Only when there are no errors does the method clear the current inventory and copy staged items into it.

This is an all-or-nothing import implemented through in-memory staging rather than a database transaction. The concepts are related but the mechanism is different. A late invalid row does not leave earlier imported rows mixed into the current inventory because they were not applied yet. The existing test starts with item A, attempts an import containing duplicate B and invalid C, and verifies that A remains.

A header-only valid document can produce an empty staged inventory and replace the current inventory with it under this implementation. That is a meaningful edge case for an import UI: an empty valid replacement is different from malformed input. A proposed confirmation or preview policy should identify destructive emptiness explicitly, but this chapter does not claim such a UI already exists around the console method.

## CSV requires a state machine

Splitting every line on commas fails when a name contains a comma, escaped quote, or newline inside quotes. The supplied parser handles those cases and rejects malformed quoting. The tests include an unterminated quoted field, junk after a closed quoted field, and a quote appearing inside an unquoted field. They also verify that a trailing empty field is retained rather than silently disappearing.

Think in parser states: outside a quoted field, inside a quoted field, and just after a closing quote. A comma has different meaning depending on the state. A doubled quote inside a quoted field contributes one literal quote. A newline inside quotes contributes content, while outside it terminates a record. This is why a compact string split cannot represent the grammar being tested.

Record numbers in validation messages refer to parsed records, which can span physical lines. A proposed error display should not assume that record three always begins on text line three. If precise source positions are required, extend the parser's result contract to retain them and test multiline inputs. Do not derive an inaccurate line number after parsing has already discarded that information.

## Work a before-and-after table

Begin with A named Pen at quantity two and B named Pad at quantity five. Adjust A by minus two: A reaches zero and B stays unchanged. Adjust A by minus one afterward: the call rejects and both records remain as before that call. Adjust missing C by one: no item is created. Import a valid document containing only D: the inventory becomes D because import replaces rather than merges.

Now attempt an import with D followed by another spelling of the same SKU and a negative quantity in a third record. The parser can succeed while domain validation accumulates errors. The current inventory remains the valid preimport baseline. Distinguish parser rejection from row-validation rejection in the evidence: both avoid replacement, but they identify different problems for the learner to fix.

A full snapshot can use the Items projection because it returns sorted records. Capture it before each rejected operation and compare afterward. Use exact record equality for SKU, name, and quantity. This all-fields-unchanged criterion is stronger than asserting false alone and transfers naturally to the API's rejected stock adjustments later.

## Independent transfer project

The proposed extension transfers a positive quantity from one existing SKU to another without changing total stock. Specify whether source and destination may be the same identity; a reasonable first contract rejects that case. Reject unknown items, nonpositive quantities, insufficient source stock, and destination overflow. Validate every condition before replacing either record.

The acceptance criterion is atomicity of the pair: both new quantities appear or both original records remain. A broken implementation that subtracts from the source before checking destination overflow should fail an unchanged-rejection test. This is a small but substantive project because it joins identity, arithmetic bounds, validation order, and multi-object consistency without requiring infrastructure.

Do not add persistence or authentication yet. Those concerns will be introduced by the API project, where transaction ownership and concurrent requests change the problem. The console extension should remain a clear domain exercise whose tests run quickly and whose outcomes can be calculated by hand.

## Worked transfer trace before persistence

Take source A at quantity seven and destination B at quantity four. A proposed transfer of three produces candidates four and seven. No record is replaced until both identities and both candidate ranges are accepted. The total remains eleven, but conservation alone is not enough to prove correctness: swapping the names or moving stock to the wrong SKU could conserve the same total. Compare identity and every record field as well as the sum.

For a failure trace, place destination B at maximum integer and request a transfer of one from A. The source candidate is valid, but the destination candidate is out of range. The result must preserve A at seven and B at its original maximum. A broken subtract-first implementation leaves A at six and fails this complete projection even if it returns false. This is the smallest fixture that exposes the ordering defect without a database.

Now consider aliases A and a under the dictionary's case-insensitive identity rule. If the transfer contract rejects same-item transfers, it must compare identity consistently with lookup rather than treating differently cased strings as distinct products. Otherwise the two planned changes can target the same dictionary entry in conflicting ways. An independent test should use this case variation rather than only identical input strings.

Finally, define whether an import can run between planning and applying a transfer in your proposed console design. A synchronous single-call method can keep that boundary simple. A later asynchronous or persisted implementation introduces concurrency that this in-memory proof does not cover. Carry the invariant forward, but do not assume the original mechanism remains sufficient when execution and storage ownership change.

For the proposed transfer result, choose an error representation that can distinguish missing identity from insufficient stock without mutating either record. Test both errors against the same baseline. A generic false result can be adequate for a small domain method, but a later interface may need a richer reason to offer useful corrective feedback.

## Independent practice

Exercise EC17-A, adjustment boundaries, is worth six points. Predict results for exact depletion, one below zero, maximum int plus one, case-varied SKU, and missing SKU. Explain the widened intermediate and compare complete inventory snapshots on rejection.

Exercise EC17-B, import evidence, is worth six points. Design one quoted multiline valid record, one duplicate normalized SKU, one malformed quote sequence, and one header-only document. State whether parsing, row validation, or replacement determines each result. Explain why a valid import is replacement rather than merge.

Exercise EC17-C, transfer implementation plan, is worth eight points. Write the transfer contract and a table of success and rejection cases, including destination overflow. Provide a deliberately broken mutation ordering and the assertion that detects it. Keep your implementation in an isolated exercise copy and use the original source as a reference.

A later deliberate test run can select the console test project from [Inventory Desk's project directory](../../../projects/inventory-desk/README.md). This authoring pass does not run or build the .NET suite. Continue with [the persisted API](18-API-CONCURRENCY-AND-IDEMPOTENCY.md), then assess your transfer design using [the solutions](SOLUTIONS-11-20.md).
