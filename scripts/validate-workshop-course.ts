/** Validate the synchronous authored workshops with the production grading harness.
 * A VM avoids starting 800 worker processes on a memory-constrained local machine.
 * This runner is for trusted repository content only, never learner submissions.
 */
import { runInNewContext } from "node:vm";
import { readFile } from "node:fs/promises";
import { loadAllCourses } from "./lib/content";
import { buildHarnessSource, type SandboxResponse } from "../src/lib/sandbox/shared";
import { compileTypeScript } from "../src/lib/sandbox/typescript-compiler";

async function main() {
  const slug = process.argv[2];
  if (!slug?.endsWith("-workshops")) throw new Error("Provide a workshop course slug.");
  const courses = await loadAllCourses([slug]);
  if (courses.length !== 1) throw new Error(`Workshop not found: ${slug}`);
  const manifest = JSON.parse(await readFile("content/_authoring/workshops-manifest.json", "utf8")) as { scenarios: { course: string; witness: { args: unknown[]; expected: unknown; broken: unknown } }[] };
  const scenarios = manifest.scenarios.filter(scenario => scenario.course === slug);
  let count = 0;
  for (const [moduleIndex, module] of courses[0].modules.entries()) {
    for (const lesson of module.lessons) {
      for (const item of lesson.knowledgeItems) {
        if (item.type !== "CODE") continue;
        const payload = item.payload;
        if (!["javascript", "typescript"].includes(payload.language)) throw new Error("Unexpected workshop runtime.");
        if (payload.regression) {
          const witness = scenarios[moduleIndex].witness;
          const reported = await runInNewContext(buildHarnessSource({ code: payload.regression.mutants[0], functionName: payload.functionName, tests: [{ name: "Documented bug output", args: witness.args, expected: witness.broken, hidden: false }] }), { structuredClone }, { timeout: 5_000 }) as SandboxResponse;
          if (!reported.passed) throw new Error(`${lesson.title}: bug report differs from actual execution: ${JSON.stringify(reported.results)}`);
        }
        for (const kind of ["referenceSolution", "starterCode"] as const) {
          let code = payload[kind];
          if (payload.language === "typescript") {
            const compiled = compileTypeScript(code);
            if (compiled.diagnostics.length) throw new Error(`${lesson.title} ${kind}: ${JSON.stringify(compiled.diagnostics)}`);
            code = compiled.code;
          }
          const result = await runInNewContext(buildHarnessSource({ code, functionName: payload.functionName, tests: payload.tests, regression: payload.regression }), { structuredClone }, { timeout: 5_000 }) as SandboxResponse;
          const expectedPass = kind === "referenceSolution";
          if (result.passed !== expectedPass) throw new Error(`${lesson.title} ${kind}: ${JSON.stringify(result.results.filter(test => !test.passed))}`);
          if (kind === "starterCode" && payload.regression && !result.results.some(test => test.name === "Regression tests catch the original bug" && !test.passed)) throw new Error(`${lesson.title}: empty regression suite was not rejected.`);
        }
        count++;
        if (count % 10 === 0) console.log(`${slug}: ${count} solutions and starters verified.`);
      }
    }
  }
  console.log(`PASS ${slug}: ${count} solutions pass; ${count} starters fail as intended.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
