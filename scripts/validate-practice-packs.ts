/**
 * Validate one prepared pack at a time with the production JavaScript harness.
 * These repository-owned, synchronous fixtures are trusted. This VM runner is
 * not an isolation boundary for learner submissions (which use real workers).
 * Run with a bounded heap: node --max-old-space-size=512 --import tsx ...
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createContext, Script, type Context } from "node:vm";
import { z } from "zod";
import { courseSeedSchema, type CodePayload } from "../src/lib/content-schema";
import { buildHarnessSource, type SandboxResponse } from "../src/lib/sandbox/shared";

const manifestSchema = z.object({
  edition: z.literal("scenario-practice-v1"),
  variantsPerConcept: z.literal(100),
  courses: z.array(z.object({
    slug: z.string().regex(/^practice-[a-z0-9-]+$/),
    concept: z.string().min(1),
    lessons: z.literal(100),
    bytes: z.number().int().positive(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
  })).length(80),
  totals: z.object({
    lessons: z.literal(8000),
    knowledgeItems: z.literal(32000),
    codeLabs: z.literal(8000),
    testCases: z.number().int().positive(),
    contentBlocks: z.literal(40000),
  }),
});
type ManifestEntry = z.infer<typeof manifestSchema>["courses"][number];
interface Counts { lessons: number; knowledgeItems: number; codeLabs: number; testCases: number; contentBlocks: number }
const counts: Counts = { lessons: 0, knowledgeItems: 0, codeLabs: 0, testCases: 0, contentBlocks: 0 };
const contentIds = new Set<string>();

function uniqueId(value: string | undefined, label: string) {
  assert.ok(value && value.trim(), label + ": missing immutable ID");
  assert.ok(!contentIds.has(value), label + ": duplicate immutable ID " + value);
  contentIds.add(value);
}

function finiteJson(value: unknown, label: string): string {
  const encoded = JSON.stringify(value, (_key, item: unknown) => {
    assert.ok(item !== undefined && typeof item !== "function", label + ": non-JSON value");
    assert.ok(typeof item !== "number" || Number.isFinite(item), label + ": non-finite number");
    return item;
  });
  assert.ok(typeof encoded === "string", label + ": missing JSON value");
  return encoded;
}

async function execute(context: Context, code: string, payload: CodePayload, label: string) {
  const source = buildHarnessSource({ code, functionName: payload.functionName, tests: payload.tests });
  const result = await new Script(source, { filename: label }).runInContext(context, { timeout: 5_000 }) as SandboxResponse;
  assert.equal(result.results.length, payload.tests.length, label + ": harness dropped test cases");
  return result;
}

// Every specification promises a pure, synchronous helper. Instrumenting the
// reference preserves its return value while detecting forbidden input edits.
function withInputIntegrityCheck(code: string) {
  return code + "\n" + [
    "const __practiceReference = solve;",
    "solve = function(...args) {",
    "  const before = JSON.stringify(args);",
    "  const result = __practiceReference(...args);",
    "  if (result && typeof result.then === 'function') throw new Error('Practice references must be synchronous.');",
    "  if (JSON.stringify(args) !== before) throw new Error('Reference mutated its input.');",
    "  return result;",
    "};",
  ].join("\n");
}

async function validatePack(entry: ManifestEntry, root: string) {
  const encoded = await readFile(path.join(root, entry.slug + ".json"));
  assert.equal(encoded.length, entry.bytes, entry.slug + ": byte size differs from manifest");
  assert.equal(createHash("sha256").update(encoded).digest("hex"), entry.sha256, entry.slug + ": SHA-256 differs from manifest");
  const course = courseSeedSchema.parse(JSON.parse(encoded.toString("utf8")));
  assert.equal(course.slug, entry.slug, entry.slug + ": embedded course slug differs");
  assert.equal(course.language, "javascript", entry.slug + ": unexpected language");
  assert.ok(course.topicTags.includes(entry.concept), entry.slug + ": concept tag is missing");
  assert.equal(course.modules.length, 5, entry.slug + ": expected five scenario batches");
  const context = createContext({ structuredClone });
  let lessons = 0;
  for (const [moduleIndex, module] of course.modules.entries()) {
    uniqueId(module.id, course.slug + "/module");
    assert.equal(module.order, moduleIndex + 1, course.slug + ": module order differs");
    assert.equal(module.lessons.length, 20, course.slug + ": expected twenty scenarios per batch");
    for (const [lessonIndex, lesson] of module.lessons.entries()) {
      const label = course.slug + "/" + lesson.id;
      uniqueId(lesson.id, label);
      assert.equal(lesson.order, lessonIndex + 1, label + ": lesson order differs");
      assert.equal(lesson.contentBlocks.length, 5, label + ": expected five content blocks");
      assert.equal(lesson.knowledgeItems.length, 4, label + ": expected four checks");
      assert.deepEqual(lesson.knowledgeItems.map(item => item.type), ["MCQ", "MCQ", "MCQ", "CODE"], label + ": check sequence differs");
      for (const block of lesson.contentBlocks) assert.ok((block.type === "code-example" ? block.code : block.body).trim(), label + ": blank content block");
      for (const item of lesson.knowledgeItems) {
        uniqueId(item.id, label + "/check");
        assert.ok(item.prompt.trim(), label + ": empty check prompt");
        assert.ok(item.conceptTags.includes(entry.concept), label + ": missing check concept tag");
        if (item.type === "MCQ") {
          assert.equal(item.payload.choices.length, 4, label + ": expected four choices");
          assert.equal(new Set(item.payload.choices).size, 4, label + ": duplicate choices");
          assert.ok(item.payload.choices.every(choice => choice.trim().length > 0), label + ": blank choice");
          assert.ok(item.payload.choices.includes(item.payload.answer), label + ": answer is not a choice");
          assert.ok(item.payload.explanation.trim(), label + ": missing MCQ explanation");
        }
      }
      const codeItem = lesson.knowledgeItems[3];
      assert.equal(codeItem.type, "CODE");
      if (codeItem.type !== "CODE") throw new Error(label + ": missing coding lab");
      const payload = codeItem.payload;
      assert.equal(payload.language, "javascript", label + ": unsupported practice runtime");
      assert.equal(payload.functionName, "solve", label + ": unexpected function name");
      assert.equal(payload.regression, undefined, label + ": unexpected regression payload");
      assert.equal(payload.typeChecks, undefined, label + ": unexpected type-only payload");
      assert.ok(payload.tests.length >= 5, label + ": fewer than five test cases");
      assert.ok(payload.tests.every(test => test.args.length === 1), label + ": solve must receive one input");
      assert.equal(new Set(payload.tests.map(test => finiteJson(test.args, label))).size, payload.tests.length, label + ": duplicate fixture inputs");
      assert.equal(new Set(payload.tests.map(test => test.name)).size, payload.tests.length, label + ": duplicate fixture names");
      assert.ok(payload.tests.some(test => test.hidden) && payload.tests.some(test => !test.hidden), label + ": expected visible and hidden fixtures");
      for (const test of payload.tests) finiteJson(test.expected, label + "/" + test.name);
      for (const [itemIndex, testIndex] of [[0, 0], [1, 2]] as const) {
        const item = lesson.knowledgeItems[itemIndex];
        if (item.type !== "MCQ") throw new Error(label + ": missing prediction check");
        assert.equal(item.payload.answer, finiteJson(payload.tests[testIndex].expected, label), label + ": prediction answer differs from executable expectation");
      }
      const example = lesson.contentBlocks[2];
      assert.equal(example.type, "code-example", label + ": missing worked example");
      if (example.type === "code-example") {
        assert.ok(example.code.includes("solve(" + finiteJson(payload.tests[1].args[0], label) + ")"), label + ": worked example input differs");
        assert.ok(example.code.includes("// Expected JSON: " + finiteJson(payload.tests[1].expected, label)), label + ": worked example output differs");
      }
      const reference = await execute(context, withInputIntegrityCheck(payload.referenceSolution), payload, label + "/solution.js");
      assert.ok(reference.passed, label + ": reference failed: " + JSON.stringify(reference.results.filter(test => !test.passed)));
      assert.ok(reference.results.every(test => test.error === null && test.passed), label + ": solution must pass every fixture without errors");
      const starter = await execute(context, payload.starterCode, payload, label + "/starter.js");
      assert.equal(starter.passed, false, label + ": placeholder starter unexpectedly passes");
      assert.ok(starter.results.some(test => !test.passed), label + ": starter has no failing fixture");
      counts.lessons++;
      counts.knowledgeItems += lesson.knowledgeItems.length;
      counts.codeLabs++;
      counts.testCases += payload.tests.length;
      counts.contentBlocks += lesson.contentBlocks.length;
      lessons++;
    }
  }
  assert.equal(lessons, entry.lessons, entry.slug + ": lesson count differs from manifest");
}

async function main() {
  const root = path.resolve("content/practice-packs");
  const manifest = manifestSchema.parse(JSON.parse(await readFile("content/_authoring/practice-manifest.json", "utf8")));
  assert.equal(new Set(manifest.courses.map(course => course.slug)).size, 80, "Duplicate course slugs");
  assert.equal(new Set(manifest.courses.map(course => course.concept)).size, 80, "Duplicate concept keys");
  const files = (await readdir(root)).filter(file => file.endsWith(".json")).sort();
  assert.deepEqual(files, manifest.courses.map(course => course.slug + ".json").sort(), "Pack directory and manifest disagree");
  for (const [index, entry] of manifest.courses.entries()) {
    await validatePack(entry, root);
    console.log("PASS " + (index + 1) + "/80 " + entry.slug + ": 100 solutions pass, 100 starters fail, inputs unchanged.");
  }
  assert.deepEqual(counts, manifest.totals, "Validated totals differ from manifest");
  console.log(JSON.stringify({ status: "PASS", ...counts, uniqueContentIds: contentIds.size, solutionRuns: counts.codeLabs, starterRuns: counts.codeLabs, peakRssMiB: Math.round(process.resourceUsage().maxRSS / 1024), checks: "schema, manifest hashes, unique IDs, distinct fixtures, MCQ answers, worked examples, production harness, input integrity" }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
