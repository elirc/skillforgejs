import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
const root = path.resolve("content");
const read = async file => JSON.parse(await readFile(path.join(root, file), "utf8"));
const manifest = await read("_authoring/workshops-manifest.json");
const ids = new Set();
let lessons = 0, checks = 0, exercises = 0;
for (const scenario of manifest.scenarios) {
  const problem = await read(`problems/${scenario.source}/problem.json`);
  assert.equal(problem.slug, scenario.source);
  let previous;
  for (const phase of ["reading", "repair", "regression"]) {
    const directory = scenario[phase];
    assert.equal(directory.split("/")[0], scenario.course);
    assert.ok(manifest.courses.includes(scenario.course));
    const lesson = await read(`${directory}/lesson.json`);
    assert.ok(lesson.contentBlocks.length >= 5);
    assert.ok(lesson.knowledgeItems.length >= 3);
    assert.ok(lesson.estimatedMinutes > 0);
    if (previous) assert.deepEqual(lesson.prerequisites, [previous]);
    previous = lesson.id;
    for (const record of [lesson, ...lesson.knowledgeItems]) {
      assert.ok(record.id && !ids.has(record.id), `Duplicate or missing identity: ${directory}`);
      ids.add(record.id);
    }
    const code = lesson.knowledgeItems.filter(item => item.type === "CODE");
    assert.equal(code.length, phase === "reading" ? 0 : 1);
    if (phase === "regression") {
      assert.equal(code[0].regression.factoryName, "regressionCases");
      assert.ok(code[0].regression.mutants.length > 0);
    }
    for (const item of lesson.knowledgeItems.filter(item => item.type === "MCQ")) {
      assert.equal(new Set(item.payload.choices).size, item.payload.choices.length);
      assert.equal(item.payload.choices.filter(choice => choice === item.payload.answer).length, 1);
    }
    lessons++; checks += lesson.knowledgeItems.length; exercises += code.length;
  }
  assert.notDeepEqual(scenario.witness.expected, scenario.witness.broken);
}
const ratio = (manifest.baseline.lessons + lessons) / manifest.baseline.lessons;
assert.ok(ratio >= 3 && ratio <= 4, `Lesson expansion ratio ${ratio} is outside the requested 3–4x range`);
console.log(JSON.stringify({ addedCourses: manifest.courses.length, addedLessons: lessons, addedChecks: checks, addedExercises: exercises, totalLessons: manifest.baseline.lessons + lessons, totalChecks: manifest.baseline.knowledgeItems + checks, lessonMultiplier: ratio.toFixed(2) }, null, 2));
