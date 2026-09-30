import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const manifest = JSON.parse(await readFile("content/_authoring/workshops-manifest.json", "utf8"));
// Release compiler state between courses on small local machines.
for (const course of manifest.courses) {
  console.log(`Validating workshop course: ${course}`);
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [require.resolve("tsx/cli"), "scripts/validate-workshop-course.ts", course], {
      env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --max-old-space-size=512` },
      stdio: "inherit", windowsHide: true,
    });
    child.once("error", reject);
    child.once("exit", resolve);
  });
  if (code !== 0) { process.exitCode = code ?? 1; break; }
}
