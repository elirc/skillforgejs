# Failure laboratory and command matrix

Run from the original Skillforge root. No dependency installation is needed for the included model. The retry lab uses the already installed `tsx` and Prisma client and imports the real shared retry helper; it creates no database and reads no application learner records.

```powershell
node astraupskill/advanced/labs/transaction-model.mjs
node --import tsx astraupskill/advanced/labs/retry-lab.ts
```

The [model](labs/transaction-model.mjs) copies state before applying completion, reviews, XP, a quest, and an achievement. It injects rejection after each stage and checks the entire simplified state against the original. Its tables and twenty-XP amount are deliberately small teaching fixtures. It does not implement Prisma locks, quest eligibility, nested reward reconciliation, or real transaction isolation.

Now run the intentional defect:

```powershell
node astraupskill/advanced/labs/transaction-model.mjs --escape-transaction
```

This command is supposed to exit nonzero when the XP stage modifies the outer state. The rollback comparison reports the first leaked column. No production file is changed. Write the expected mismatch before running it, then explain why passing the model still would not certify the actual SQLite implementation. The model exposes the reasoning mistake; the database suite supplies the adapter evidence.

The [retry lab](labs/retry-lab.ts) checks recognized timeout and conflict errors, a recognized code with an unrelated message, unrelated uniqueness, expired transactions, and an ordinary JavaScript error containing lock words. It also checks exhaustion. The actual helper requires a Prisma known-request-error object, code `P1008` or `P2034`, and a matching timeout/lock/conflict message. It retries the whole supplied operation, with three attempts by default and waits of ten then twenty milliseconds. `P2028` is not a recognized busy case. Neither is every `P2002`.

| Command from root | Expected scope | Database ownership / interpretation |
|---|---|---|
| `node astraupskill/advanced/labs/transaction-model.mjs` | Pure teaching state model | No database; real SQL behavior unproven |
| `node --import tsx astraupskill/advanced/labs/retry-lab.ts` | Actual retry helper, constructed errors | No database; real lock scheduling unproven |
| `node node_modules/vitest/vitest.mjs run tests/unit/completion.test.ts --maxWorkers=1 --minWorkers=1` | Ordinary test invocation | Integration block should skip without ownership guard; skipped is not passed coverage |
| `node scripts/test-completion-local.mjs` | Guarded completion, review-grading and content-reliability suites | Helper creates disposable SQLite and supplies both ownership variables |
| `npm run test:db` | Wider database/backup regression route | Includes additional helper; broader than this lesson's bounded check |

The owned-database guard requires an exact `DATABASE_URL` match to `SKILLFORGE_COMPLETION_TEST_DB`, a database beneath a directly created temporary directory, and the `skillforge-completion-` directory prefix. The helper makes the file, applies the schema, invokes the selected tests, and checks the temporary path before cleanup. Do not bypass this guard by setting variables to the ordinary application database. The suite's `deleteMany` fixture cleanup is intentionally destructive within its owned database.

Exercise **SF-06**: predict each retry case and count attempts before opening the lab. Exercise **SF-07**: distinguish a completion-key `P2002` from an email uniqueness error. The service checks model/target metadata before treating a conflict as a duplicate. The broad `P2002` handling inside the achievement helper is a separate behavior to review; it does not mean the completion service swallows every uniqueness failure.

[Advanced index](README.md)
