# Identity and view prediction lab

This final bounded lab imports the actual catalog model, mastery aggregation, portable backup planner, and draft helpers. It checks a three-course filter population, URL page boundaries, a multi-tag due-card example, stable identity resolution across changed row ids, replacement-plan normalization, and browser-storage failure handling through a small fake storage boundary. It creates no database and launches no browser.

Run from the original Skillforge root with installed dependencies:

```powershell
node node_modules/tsx/dist/cli.mjs astraupskill/advanced/extended-course/labs/identity-and-view-predictions.ts
```

The backup fixture intentionally contains two entries for the same known lesson and one missing lesson. The plan should keep the last known entry, count the missing entry as skipped, recompute level from XP, and preserve the original input document. This is evidence about pure planning. It does not establish that the server replacement transaction or a restore operation has executed successfully.

The mastery fixture contains one reviewed card with two distinct tags and one due unreviewed seed. The course due count is two, while the sum of concept due memberships is larger. The new seed retains null strength. These observations distinguish a card population from its conceptual memberships and missing evidence from a zero-strength result.

The draft checks temporarily provide a fake localStorage object in this Node process and restore the prior property afterward. They exercise the helper's handling of malformed JSON, limited runtime validation, and failed writes. They do not prove browser quota behavior, download completion, editor mounting, or navigation recovery. A browser test remains a separate experiment with its own environment and observables.

Before running, predict every output described in chapters fourteen through sixteen and the draft boundary from chapter eleven. If an assertion disagrees, inspect the named contract and actual source before changing its expected value. The purpose is to retain an independent oracle, not to make the test agree with any output the implementation happens to return.
