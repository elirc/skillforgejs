import assert from "node:assert/strict";
import { Prisma } from "@prisma/client";
import { withSqliteBusyRetry, isKnownSqliteBusy } from "../../../src/server/db-retry";

const known = (code: string, message: string) => new Prisma.PrismaClientKnownRequestError(message, {
  code, clientVersion: Prisma.prismaVersion.client,
});
const cases = [
  { name: "recognized timeout", error: known("P1008", "database timed out"), retry: true },
  { name: "recognized conflict", error: known("P2034", "write conflict"), retry: true },
  { name: "code without matching message", error: known("P1008", "connection refused"), retry: false },
  { name: "unrelated uniqueness", error: known("P2002", "unique constraint on email"), retry: false },
  { name: "expired transaction", error: known("P2028", "Transaction already closed"), retry: false },
  { name: "plain error with lock words", error: new Error("database is locked"), retry: false },
];
async function main() {
  for (const c of cases) {
    assert.equal(isKnownSqliteBusy(c.error), c.retry, c.name);
    let attempts = 0;
    const operation = () => withSqliteBusyRetry(async () => {
      attempts += 1;
      if (attempts === 1) throw c.error;
      return "committed";
    });
    if (c.retry) assert.equal(await operation(), "committed");
    else await assert.rejects(operation, (error: unknown) => error === c.error);
    assert.equal(attempts, c.retry ? 2 : 1, c.name);
    console.log(`PASS ${c.name}: ${attempts} attempt(s)`);
  }
  let exhausted = 0;
  const busy = known("P2034", "write conflict");
  await assert.rejects(() => withSqliteBusyRetry(async () => { exhausted++; throw busy; }), error => error === busy);
  assert.equal(exhausted, 3);
  console.log("PASS exhaustion: exactly three attempts, original error preserved");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
