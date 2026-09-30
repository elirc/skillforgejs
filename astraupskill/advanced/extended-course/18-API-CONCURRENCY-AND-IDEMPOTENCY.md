# 18 - Carry inventory rules through HTTP and concurrent writes

Inventory Desk adds accounts, persistence, version checks, audit history, and idempotency receipts to the stock domain. These are implemented in [Program.cs](../../../projects/inventory-desk/InventoryDesk.Api/Program.cs), [Domain.cs](../../../projects/inventory-desk/InventoryDesk.Api/Domain.cs), [DeskDb.cs](../../../projects/inventory-desk/InventoryDesk.Api/DeskDb.cs), and [HTTP tests](../../../projects/inventory-desk/InventoryDesk.Tests/DeskTests.cs). The companion is a separate local application with its own accounts and database; Skillforge's single local learner model does not automatically describe it.

## Trace identity through the query

Product routes require authorization. They derive the owner from the authenticated principal and scope queries by that owner. A product id belonging to another account returns not found in the inspected detail and mutation paths rather than disclosing the row's existence. The list starts with an owner predicate before search, sorting, counting, and paging. An interface hiding another account's product is not enough; the server query establishes the boundary.

The application uses cookie authentication and an antiforgery request header for API mutations. The session endpoint returns the request token, and clients refresh it after sign-in because identity binding changes. These mechanisms answer different questions: the cookie identifies the session, while the request token participates in mutation verification. Do not describe possession of a numeric product id as authorization.

Registration normalizes email and validates its basic shape and password length before hashing and storing a password hash. The application is a local teaching companion, not a claim that every production account-management concern is implemented. The learning objective here is to trace the actual identity source and owner predicate through CRUD, not to invent deployment assurances.

## Domain checks and database constraints cooperate

StockRules validates nonblank bounded SKU and name fields, nonnegative price, and nonnegative stock. CanAdjust calculates the candidate quantity using a long intermediate and checks the integer range. The database adds unique owner-and-SKU, a foreign key to the owner, nonnegative stock and price constraints, and a version concurrency token. Each layer catches a different class of invalid state or race.

A validation failure can return useful field errors before a write. A database constraint remains important when two requests race after both pass an earlier check. The middleware maps concurrency exceptions and SQLite constraint failures to conflict responses. A response title about duplicate SKU or email is a user-facing summary of that class of failure; it is not a detailed proof of which exact constraint fired in every possible case.

Creation uses an explicit transaction so the generated product row and its created audit entry commit together. Edit compares the submitted version with the loaded product, changes metadata, increments version, adds an audit entry, and saves. The configured concurrency token also protects the save against another writer after the initial comparison. A precheck alone would not close that race.

## Adjustment combines three safeguards

The adjustment request contains delta, expected version, and idempotency key. The handler rejects zero delta and missing or oversized keys. It computes a fingerprint from product id, delta, and version, begins a transaction, and looks up a receipt under owner plus key. An existing matching receipt returns the stored response. Reusing the key with different fingerprint data returns a conflict.

If no receipt exists, the handler loads the owner-scoped product and checks the stock range. The update predicate then includes product identity, owner, expected version, and arithmetic bounds, and updates stock and version together. If no row changes, it returns a version conflict. This conditional database update is the decisive concurrency operation; the earlier read is not a lock that guarantees the value stays unchanged.

After a successful update, it reads the product, serializes the response, adds a stock-adjusted audit entry and a receipt, saves, and commits. The receipt and audit belong to the same transaction as the stock change. A lost response after commit can be retried with the same key and exact body to retrieve the recorded result rather than apply the delta again.

## Work the retry and conflict cases

Start with stock five and version one. Submit delta minus two with key K and version one. A successful operation yields stock three and version two, with one audit event and a receipt containing that response. Repeating exactly that request with K returns the stored response before requiring the current product version to equal one. The stale version in the repeated body is part of the original command fingerprint, not a new adjustment attempt.

Now reuse K with delta minus one. The fingerprint differs, so the handler conflicts rather than treating the key as permission for arbitrary later changes. Use a new key with version one: the expected-version predicate fails because the product is now version two. Use a new key with current version two and a delta that would make stock negative: the range check rejects. These cases all avoid another successful stock change, but they fail for different reasons.

Two distinct requests with the same expected version can race. The version condition means only a matching current row can update. The loser must not silently apply its delta to an unreviewed new baseline. A proposed interface should reload current state and ask the learner to reconsider the intended operation, while an uncertain response retry must preserve the original key and body. Reconsideration and retry are different commands.

The stored response can be historical if later legitimate operations changed the product. Idempotency returns the result of the original command, not necessarily the latest product snapshot. A client may separately refresh current state after resolving the command. This is another example of distinguishing event outcome from present state.

## Pagination and audit are separate projections

The list route clamps page and page size, scopes by owner, applies optional search, and sorts with product id as a secondary key. It counts the filtered population before taking the requested page. total is therefore not the number of items in the current response page. Stable tie-breaking makes pagination more predictable when prices or stock quantities are equal, though concurrent mutations can still change the population between separate requests.

Audit returns the owner's most recent one hundred entries ordered by descending id. Deleting a product records an audit event rather than removing that history through a product relation. A proposed audit viewer should explain that it is a bounded recent view. Absence from that response does not establish that an event never occurred if older history lies beyond the limit.

## Worked concurrency ledger: outcome sets rather than a chosen winner

Use two distinct adjustment commands against stock five and version one. Each requests minus three with its own key. If one succeeds, stock becomes two and version two. The other cannot also apply against version one under the conditional update. The accepted outcome set should contain one successful adjustment and one rejection, with final stock two, one successful adjustment audit, and one committed receipt. Do not require command A rather than B to win unless the test intentionally controls order.

This ledger distinguishes two common defects. A read-check-write implementation without the version predicate can accept both based on the old stock. A receipt written outside the stock transaction can record an outcome that did not commit. The final stock assertion catches only part of the problem; receipt and audit projections are necessary to establish that all evidence describes the same durable decision.

For an exact replay after that race, use the winning command's original key, delta, and version. Its receipt should return the recorded response. Replaying the rejected command with its old version remains a separate unresolved command and should not be silently converted to the winner's outcome. If the learner wants another adjustment, they must inspect the current baseline and create a new request with a new key.

A real concurrent integration test needs an owned database and independent request contexts. A table-driven model can validate expected outcome combinations, but it cannot establish SQLite transaction scheduling or EF query behavior. Keep the prediction ledger as the oracle and report the actual integration run separately when it is performed.

## Independent practice

Exercise EC18-A, request trace, is worth six points. Trace a product edit from cookie identity through owner lookup, version comparison, concurrency token, audit addition, and response. State which race the save-time token addresses beyond the initial comparison.

Exercise EC18-B, command matrix, is worth eight points. Build the five-row adjustment matrix: first success, exact retry, same key with changed body, new key with stale version, and out-of-range current-version change. Give expected stock, version, audit delta, receipt effect, and response category for each.

Exercise EC18-C, list evidence, is worth six points. Explain total versus page item count, secondary sorting, and owner filtering. Propose an HTTP test with two accounts and tied prices, then state what a browser screenshot alone cannot prove about those server predicates.

Use the existing owned HTTP fixture as the reference for later execution; this chapter adds no server changes and runs no .NET tests. Continue with [UI and operational evidence](19-CRUD-UI-AND-OPERATIONAL-EVIDENCE.md). The [solutions](SOLUTIONS-11-20.md) distinguish exact retry from a newly intended adjustment.
