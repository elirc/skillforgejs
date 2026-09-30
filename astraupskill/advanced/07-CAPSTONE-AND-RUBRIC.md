# Capstone: review an atomic completion change

Your capstone is a proposed, independently reviewable change that adds a completion audit record while preserving the existing reward decision. Work only in a disposable learner copy. Define the audit record as evidence of a committed completion, not evidence that someone merely clicked a button. A duplicate request must not create a second committed-completion audit entry. Do not alter the application's actual schema as part of reading or validating this pack.

Before coding, submit a one-page contract: the unique identity of the completion, the audit identity, which columns can change, which errors can be transformed into a no-award result, and which failures must propagate. Choose whether the audit records the assisted flag and explain why. Then draw the call graph with client arguments and one successful, one duplicate, and one rejected execution. Label any intended changes to the current product behavior rather than disguising them as refactoring.

Your evidence packet must contain a baseline test result, a failing test for the proposed behavior, and a passing result after the learner implementation. Include full fixture preconditions, command and ownership mode, relevant row projections before and after, and an intentionally broken client-propagation variant that the tests detect. If the database helper cannot run on your machine, report that limitation and present a model result separately. Do not turn a skipped suite into an integration success claim.

| Dimension | Points | What a reviewer can inspect |
|---|---:|---|
| Contract and source trace | 20 | Current action/service distinction, exact unique keys, nested client flow |
| State proof | 25 | Multi-table before/after equality on rejection; deltas on success/repeat |
| Error boundaries | 20 | Expected duplicate, unrelated uniqueness, recognized busy, expiration and exhaustion |
| Isolation and reproducibility | 15 | Helper-owned database, no ordinary learner data touched, reproducible commands |
| Independent reasoning | 10 | Failing variant, alternative design considered, no solution-only imitation |
| Honest reporting | 10 | Model/helper/SQL/browser evidence separated; limitations stated |

Passing requires at least eighty points and no critical failure. Critical failures include running destructive fixture cleanup against ordinary learner data, awarding twice on a repeat, swallowing unrelated errors as success, omitting nested writes from rollback assertions, or claiming unrun browser behavior. These conditions prevent a polished explanation from concealing a broken persistence contract.

For an optional second capstone, design a browser recovery protocol without silently shipping it. Specify what a client does if the server commits but the response is lost, how another tab learns the authoritative totals, and how an accessible progress announcement behaves on retry. Connect the proposed UI state to the action's actual return shape. A follow-up implementation would need browser/network tests in addition to the persistence suite; neither substitutes for the other.

Finish with a reviewer exchange. Ask a partner to choose one worksheet cell that could be wrong while your tests still pass. Strengthen the test or narrow the claim. Then identify one proposed feature you intentionally did not implement. The desired skill is not merely making an assertion green: it is matching the scope of an engineering conclusion to a precise, reproducible observation.

[Advanced index](README.md)
