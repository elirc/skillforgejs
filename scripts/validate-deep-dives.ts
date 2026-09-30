/** Validate content structure and independently authored fixtures with the app's grading harness. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createContext, Script } from "node:vm";
import { courseSeedSchema, type CodePayload } from "../src/lib/content-schema";
import { buildHarnessSource, type SandboxResponse } from "../src/lib/sandbox/shared";
import { loadAllCourses } from "./lib/content";

interface Manifest {
  edition: string;
  courses: { slug: string; lessons: number; codeLabs: number; bytes: number; sha256: string }[];
  totals: { courses: number; lessons: number; knowledgeItems: number; codeLabs: number; testCases: number; contentBlocks: number; readingWords: number };
}
const ids = new Set<string>();
const titles = new Set<string>();
const proseHashes = new Set<string>();
const counts = { courses: 0, lessons: 0, knowledgeItems: 0, codeLabs: 0, testCases: 0, contentBlocks: 0, readingWords: 0 };
const answers = [0, 0, 0, 0];

function uniqueId(id: string | undefined, label: string) {
  assert.ok(id && /^sf_[a-f0-9]{24}$/.test(id), `${label}: missing or malformed immutable identity`);
  assert.ok(!ids.has(id), `${label}: duplicate content identity`);
  ids.add(id);
}

async function execute(code: string, payload: CodePayload, label: string) {
  return await new Script(buildHarnessSource({ code, functionName: payload.functionName, tests: payload.tests }), { filename: label })
    .runInContext(createContext({ structuredClone }), { timeout: 5000 }) as SandboxResponse;
}

function checkedReference(payload: CodePayload) {
  assert.match(payload.functionName, /^[A-Za-z_$][\w$]*$/);
  return `${payload.referenceSolution}\nconst __reference = ${payload.functionName};\n${payload.functionName} = function(...args) {\nconst before = JSON.stringify(args);\nconst result = __reference(...args);\nif (JSON.stringify(args) !== before) throw new Error('Reference mutated its input');\nif (result && typeof result.then === 'function') throw new Error('Expected a synchronous teaching model');\nreturn result;\n};`;
}

async function main() {
  const root = path.resolve("content/deep-dive-packs");
  const manifest: Manifest = JSON.parse(await readFile("content/_authoring/deep-dive-manifest.json", "utf8"));
  assert.equal(manifest.edition, "fundamentals-system-design-v1");
  assert.equal(manifest.courses.length, 12);
  assert.equal(new Set(manifest.courses.map(course => course.slug)).size, 12);
  assert.deepEqual((await readdir(root)).filter(file => file.endsWith(".json")).sort(), manifest.courses.map(course => `${course.slug}.json`).sort());
  for (const entry of manifest.courses) {
    const bytes = await readFile(path.join(root, `${entry.slug}.json`));
    assert.equal(bytes.length, entry.bytes, `${entry.slug}: file size changed`);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.sha256, `${entry.slug}: manifest hash changed`);
    const course = courseSeedSchema.parse(JSON.parse(bytes.toString("utf8")));
    assert.equal(course.slug, entry.slug);
    assert.ok(course.topicTags.includes("fundamentals-deep-dive") || course.topicTags.includes("system-design"));
    assert.ok(course.outcomes.length >= 3);
    assert.equal(course.modules.length, 2);
    const lessons = course.modules.flatMap(section => section.lessons);
    assert.equal(lessons.length, 10);
    let labs = 0;
    for (const [sectionIndex, section] of course.modules.entries()) {
      uniqueId(section.id, course.slug);
      assert.equal(section.order, sectionIndex + 1);
      assert.equal(section.lessons.length, 5);
      for (const [lessonIndex, lesson] of section.lessons.entries()) {
        const label = `${course.slug}/${lesson.title}`;
        uniqueId(lesson.id, label);
        assert.equal(lesson.order, lessonIndex + 1);
        assert.ok(!titles.has(lesson.title), `${label}: repeated lesson title`);
        titles.add(lesson.title);
        const prose = lesson.contentBlocks.filter(block => block.type !== "code-example").map(block => block.body).join(" ");
        const words = prose.trim().split(/\s+/).length;
        assert.ok(words >= 200, `${label}: only ${words} reading words; add an explanation or worked reasoning`);
        const digest = createHash("sha256").update(prose).digest("hex");
        assert.ok(!proseHashes.has(digest), `${label}: duplicate lesson prose`);
        proseHashes.add(digest);
        assert.ok(lesson.contentBlocks.some(block => block.type === "code-example"), `${label}: missing concrete worked example`);
        assert.ok(lesson.contentBlocks.some(block => block.type === "callout"), `${label}: missing misconception or assumption callout`);
        const mcqs = lesson.knowledgeItems.filter(item => item.type === "MCQ");
        assert.ok(mcqs.length >= 3, `${label}: fewer than three reasoning checks`);
        assert.equal(new Set(mcqs.map(item => item.prompt)).size, mcqs.length, `${label}: duplicate check prompts`);
        for (const item of lesson.knowledgeItems) {
          uniqueId(item.id, label);
          assert.ok(item.prompt.trim() && item.conceptTags.length > 0);
          if (item.type === "MCQ") {
            assert.equal(item.payload.choices.length, 4);
            assert.equal(new Set(item.payload.choices.map(choice => choice.trim())).size, 4);
            assert.ok(item.payload.choices.every(choice => choice.trim()));
            const answerIndex = item.payload.choices.indexOf(item.payload.answer);
            assert.ok(answerIndex >= 0, `${label}: answer is not a choice`);
            answers[answerIndex]++;
            assert.ok(item.payload.explanation.trim().split(/\s+/).length >= 12, `${label}: explanation is too brief`);
          } else if (item.type === "CODE") {
            const payload = item.payload;
            assert.equal(payload.language, "javascript");
            assert.ok(payload.tests.length >= 5, `${label}: fewer than five fixtures`);
            assert.equal(new Set(payload.tests.map(test => JSON.stringify(test.args))).size, payload.tests.length, `${label}: duplicate fixture inputs`);
            assert.equal(new Set(payload.tests.map(test => test.name)).size, payload.tests.length, `${label}: duplicate fixture names`);
            assert.ok(payload.tests.some(test => test.hidden) && payload.tests.some(test => !test.hidden), `${label}: need public and hidden fixtures`);
            assert.ok(payload.hints?.length && payload.walkthrough?.trim(), `${label}: missing lab guidance`);
            const reference = await execute(checkedReference(payload), payload, `${label}/reference`);
            assert.ok(reference.passed && reference.results.length === payload.tests.length && reference.results.every(test => test.passed && !test.error), `${label}: reference failed ${JSON.stringify(reference.results)}`);
            const starter = await execute(payload.starterCode, payload, `${label}/starter`);
            assert.equal(starter.passed, false, `${label}: starter already passes`);
            labs++;
            counts.codeLabs++;
            counts.testCases += payload.tests.length;
          }
        }
        counts.lessons++;
        counts.knowledgeItems += lesson.knowledgeItems.length;
        counts.contentBlocks += lesson.contentBlocks.length;
        counts.readingWords += words;
      }
    }
    assert.ok(labs >= 3, `${entry.slug}: fewer than three executable labs`);
    assert.equal(labs, entry.codeLabs);
    assert.equal(lessons.length, entry.lessons);
    counts.courses++;
    console.log(`PASS ${course.slug}: 10 distinct lessons, ${labs} references pass and starters fail`);
  }
  assert.deepEqual(counts, manifest.totals);
  const loaded = await loadAllCourses(manifest.courses.map(course => course.slug));
  assert.deepEqual(loaded.map(course => course.slug).sort(), manifest.courses.map(course => course.slug).sort(), "Build-time loader omitted a new pack");
  assert.ok(answers.every(count => count >= 50), "Answer positions are too concentrated");
  const report = { status: "PASS", ...counts, uniqueContentIds: ids.size, answerPositions: answers, checks: ["schema", "manifest hashes", "immutable IDs", "lesson depth", "distinct prompts", "fixture uniqueness", "production grading harness", "input integrity", "failing starters"] };
  if (process.argv.includes("--report")) {
    await mkdir("data/verification", { recursive: true });
    await writeFile("data/verification/deep-dives.json", JSON.stringify(report, null, 2) + "\n");
  }
  console.log(JSON.stringify(report, null, 2));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
