// Temporary probe (workstream 11): runs selected C# exercises one by one with labels. Deleted after use.
import { loadAllCourses } from "./lib/content";
import { CsharpRunnerHost } from "./lib/csharp-runner";

async function main() {
  const filter = process.argv[2] ?? "";
  const [course] = await loadAllCourses(["csharp-dotnet-interview-prep"]);
  const host = new CsharpRunnerHost();
  try {
    for (const m of course.modules) {
      for (const lesson of m.lessons) {
        for (const item of lesson.knowledgeItems) {
          if (item.type !== "CODE" || !lesson.title.includes(filter)) continue;
          for (const [kind, code] of [["solution", item.payload.referenceSolution], ["starter", item.payload.starterCode]] as const) {
            console.log(`>> ${lesson.title} ${kind}`);
            const r = await host.run(code, item.payload.functionName, item.payload.tests);
            console.log(`   passed=${r.passed} compile=${JSON.stringify(r.compileErrors ?? [])}`);
            for (const t of r.results.filter((x) => !x.passed)) console.log(`   FAIL ${t.name}: ${t.error ?? JSON.stringify(t.actual)}`);
          }
        }
      }
    }
  } finally {
    host.stop();
  }
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
