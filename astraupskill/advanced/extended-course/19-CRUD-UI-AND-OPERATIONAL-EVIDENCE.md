# 19 - Connect CRUD feedback to durable and operational evidence

The API can enforce correct stock changes while the interface still confuses the learner about what happened. Conversely, a polished success message cannot prove that a transaction committed. This chapter links [Inventory Desk's UI](../../../projects/inventory-desk/ui/main.jsx), [browser fixture launcher](../../../projects/inventory-desk/scripts/test-browser.mjs), [database utility](../../../projects/inventory-desk/scripts/database.mjs), [HTTP implementation](../../../projects/inventory-desk/InventoryDesk.Api/Program.cs), and [companion instructions](../../../projects/inventory-desk/README.md). It distinguishes implemented behavior from proposed acceptance experiments.

## Session loading is a real state

The UI first requests the session endpoint, stores the returned email, and retains the antiforgery request token for API calls. Until that request settles, it renders a loading state. A failed session request displays an error rather than pretending the user is signed out successfully. Login performs its request and then refreshes session information before notifying the app of the authenticated email.

The shared API helper sends JSON and the request token, reads response text, attempts JSON parsing, and constructs an error from Problem Details or status. Empty success responses become null rather than causing an unconditional JSON parse failure. This matters for delete or logout responses with no content. A test that only exercises successful JSON responses misses an ordinary branch of the client contract.

The helper attaches an HTTP status to errors when a response exists. A transport exception may have no status. The stock-adjustment UI uses that distinction when deciding whether to offer the same-request retry after an uncertain or server-error result. It preserves the prior request object for that retry instead of generating a new idempotency key. This is implemented behavior in the companion, unlike the proposed generic review-command design in chapter nine.

## A retry must preserve the command

A new adjustment builds a request with delta, the displayed product version, and a fresh random idempotency key. A retry receives the earlier request object. That object contains the exact fingerprint inputs expected by the server receipt logic. Generating a new key or substituting the latest version would turn the retry into a new command and defeat the original uncertainty resolution.

A successful receipt response can describe the original operation even if later changes occurred. The interface should refresh current inventory as a separate projection. In your evidence, record the response associated with the command and the subsequent list state separately. Treating an old receipt's stock as the latest stock without refreshing could mislead the learner after concurrent activity.

The UI also tracks pending state and disables relevant controls. This reduces accidental repeated actions, but it is not the backend correctness mechanism. Two tabs or a repeated network request can bypass the experience of one disabled button. The server's owner, version, range, transaction, and receipt rules remain necessary. UI prevention and server enforcement should be tested as complementary layers.

## Version conflicts need an actionable interpretation

An edit starts from a displayed product version. A conflict means the submitted baseline no longer matches the current server state or another constraint rejected the change. The learner needs current data and a chance to reconsider, not an automatic blind replay with a fabricated current version. A retry after uncertainty preserves the original command; resolving a version conflict creates a newly considered command.

Design a two-tab experiment. Both tabs load version one. Tab A saves an edit and receives version two. Tab B submits its old edit and receives a conflict. Verify the server row and audit history, then verify that the UI presents an understandable recovery path. Do not claim this entire experiment passed merely because the HTTP suite contains a concurrency case; rendering and interaction remain additional evidence.

For deletion, the API uses an expected version and the UI presents a confirmation flow. A confirmation is meaningful only if it identifies the product the learner intends to delete and the server still checks the version. A stale confirmation should not become authorization to delete an unrelated new state silently. Include cancellation and stale-version cases in the proposed browser acceptance criteria.

## Test ownership continues into browser work

The browser launcher creates a temporary directory and passes its path to Playwright through a dedicated environment variable. It waits for the child process and checks the directory boundary before cleanup. The project instructions explain that the browser server uses another temporary database. Read the Playwright configuration before extending that environment; the launcher alone does not prove every future test points at owned storage.

A browser result can establish form behavior, error display, request sequences, and downloaded or rendered artifacts in its configured environment. HTTP integration tests establish routing and persistence without necessarily exercising the same DOM. Domain tests establish arithmetic rules without either transport. A complete acceptance report identifies which layers were actually run and avoids substituting one for another.

This course authoring pass does not launch the companion, install browsers, build .NET artifacts, or run the database utility. Commands in the companion README are instructions for a deliberate later exercise, not evidence of completed execution. Keep the distinction visible in your own capstone report.

## Liveness and readiness answer different questions

The live endpoint returns that the process is alive. The ready endpoint attempts a database connection and can return unavailable. A running process can therefore be alive while unable to serve useful database work. A proposed operational test should observe both endpoints while controlling database availability in an isolated environment. Do not make the learner's actual database unwritable merely to manufacture an outage.

Problem Details include a trace identifier configured by the application, and successful stock adjustments log product, delta, and trace information. These details can connect a user-visible failure or success to server evidence. Avoid treating logs as the sole durable audit: the Audit table is the persisted history, while process logs serve diagnosis and can have different retention. A capstone incident timeline should distinguish them.

## A backup file is only the beginning of a restore drill

The database script selects the configured inventory path or its default, and backup uses SQLite's VACUUM INTO operation. Restore requires an explicit server-stopped flag, checks SQLite integrity and the presence of Products and Users queries, preserves an existing database copy, refuses to proceed when SQLite sidecars remain, and then copies the chosen source. The flag is a declared condition, not an independent process detector proving the server has stopped.

A useful restore drill uses a separate destination, starts the application there, and verifies accounts, products, quantities, versions, receipts, and audit records. The script's basic integrity and table checks do not by themselves prove all those semantic properties. Record the actual database path, especially when an environment override or container volume changes where data lives. Backing up the default host file while the app uses another file gives false confidence.

## Worked incident timeline: a healthy process with unavailable data

Suppose the UI loads static assets, but the product request fails because the database cannot be reached in an isolated outage experiment. The live endpoint can still report that the process runs, while readiness fails. A screenshot of the application shell is therefore weak evidence of operational readiness. The incident timeline should record the request, its response or transport failure, the readiness observation, and the server trace information available for that operation.

After restoring database availability, repeat a read before attempting a new mutation. For a previously uncertain adjustment, preserve its original command identity and resolve the receipt outcome rather than inventing a fresh stock action. An operator's successful health check does not tell the learner whether their earlier command committed. Operational recovery and command recovery must both be accounted for.

The proposed acceptance test should use a controlled temporary database and a reversible failure mechanism. It should not alter permissions or files belonging to the real learner. Record which failure was simulated, because an unavailable connection, a constraint rejection, and a corrupt database are different incidents. A readiness check that only tests connectivity cannot prove that every product query or migration is semantically correct.

This incident exercise adds a practical limitation to backup confidence: a readable file and a running process are intermediate observations. Restored application behavior, expected data, and understandable recovery of outstanding commands are the stronger evidence a learner should collect before declaring the drill successful.

## Independent practice

Exercise EC19-A, response handling, is worth six points. Predict how the API helper handles successful JSON, successful no-content, validation Problem Details, and a transport failure. Explain why the last case may lack an HTTP status and how that affects uncertainty classification.

Exercise EC19-B, retry versus reconsideration, is worth eight points. Design one lost-response retry and one stale-edit conflict experiment. Identify which request fields remain fixed in the first and why the second needs a newly considered command. Include both persisted-state and UI assertions.

Exercise EC19-C, restore evidence, is worth six points. Draft a separate-environment restore checklist and distinguish script integrity checks from semantic application checks. Include actual configured path, server-stop evidence, account access, stock, and audit history. No restore against the original database is part of this exercise.

Continue with [the independent capstones](20-INDEPENDENT-CAPSTONES-AND-RUBRICS.md). The [solutions](SOLUTIONS-11-20.md) assess whether your evidence supports the claim you make, not simply whether the interface looked successful once.
