/**
 * Deterministic scenario practice: 80 concepts × 100 policy/data variants.
 * These are practice variants, not claims of 8,000 distinct algorithms.
 * Finished CourseSeed packs avoid tens of thousands of compiler/file loads.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { numbersArrays } from './practice-specs/numbers-arrays.mjs';
import { stringsRecords } from './practice-specs/strings-records.mjs';
import { collections } from './practice-specs/collections.mjs';
import { validation } from './practice-specs/validation.mjs';
import { stateAlgorithms } from './practice-specs/state-algorithms.mjs';

export const specifications = [...numbersArrays, ...stringsRecords, ...collections, ...validation, ...stateAlgorithms];
export const BASELINE = { courses: 22, lessons: 887, knowledgeItems: 2917, problems: 449 };
const VARIANTS = 100;
const root = path.resolve('content/practice-packs');
const id = key => `sf_${createHash('sha256').update(`scenario-practice-v1/${key}`).digest('hex').slice(0, 24)}`;
const themes = [
  ['Workspace', 'workspace utilities', ['task', 'note', 'board', 'draft']],
  ['Library', 'library tools', ['book', 'shelf', 'reader', 'page']],
  ['Workshop', 'workshop planning', ['tool', 'bench', 'part', 'kit']],
  ['Garden', 'garden planning', ['seed', 'plot', 'water', 'leaf']],
  ['Event', 'event coordination', ['guest', 'stage', 'badge', 'seat']],
  ['Studio', 'studio tools', ['clip', 'frame', 'track', 'scene']],
  ['Warehouse', 'warehouse utilities', ['crate', 'stock', 'aisle', 'label']],
  ['Classroom', 'classroom tools', ['team', 'topic', 'quiz', 'lesson']],
  ['Travel', 'travel planning', ['stop', 'route', 'ticket', 'trip']],
  ['Community', 'community tools', ['member', 'group', 'post', 'reply']],
];

function json(value) {
  return JSON.stringify(value, (_key, x) => {
    if (x === undefined || typeof x === 'function' || (typeof x === 'number' && !Number.isFinite(x))) throw new Error('Fixture must contain only finite JSON data');
    return x;
  });
}

export function scenarioContext(index, conceptIndex) {
  const theme = themes[Math.floor(index / 10)];
  let seed = (conceptIndex + 1) * 1009 + index * 97;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed; };
  const n = 3 + Math.floor(index / 20) * 2;
  return { a: 2 + index % 10, b: 1 + Math.floor(index / 10), flag: index % 2 === 0, n, values: Array.from({ length: n + 4 }, () => random() % 47 - 12), words: [...theme[2], theme[2][index % 4], `item${index + 1}`], theme };
}

function alternatives(value) {
  const out = ['null', '[]', '{}', 'false'];
  if (typeof value === 'number') out.unshift(json(value + 1), json(value - 1), json(String(value)), '0');
  else if (typeof value === 'boolean') out.unshift(json(!value), json(String(value)), '0');
  else if (typeof value === 'string') out.unshift(json(value + '!'), json(value.toUpperCase()), json(value.slice(1)), '""');
  else if (Array.isArray(value)) out.unshift(json(value.slice(1)), json([...value].reverse()), json([...value, value[0] ?? null]));
  else if (value && typeof value === 'object') out.unshift(json(Object.fromEntries(Object.entries(value).slice(1))), json(Object.values(value)), json({ ...value, unexpected: true }));
  return [...new Set(out)].filter(x => x !== json(value)).slice(0, 3);
}

function mcq(key, prompt, answer, wrong, explanation, tags) {
  const choices = [...new Set(wrong)].filter(x => x !== answer).slice(0, 3);
  assert.equal(choices.length, 3, `Three distinct distractors required for ${key}`);
  choices.splice(createHash('sha256').update(key).digest()[0] % 4, 0, answer);
  return { id: id(key), type: 'MCQ', prompt, payload: { choices, answer, explanation }, conceptTags: tags };
}

export function makeScenario(spec, index, conceptIndex) {
  const c = scenarioContext(index, conceptIndex);
  const policy = spec.policy(c);
  const key = `${spec.key}/${index + 1}`;
  const tags = [spec.key, 'scenario-practice', spec.group.toLowerCase().replaceAll(' ', '-')];
  const contract = spec.contract(policy);
  const source = `function solve(input) {\n  const policy = ${JSON.stringify(policy, null, 2).replaceAll('\n', '\n  ')};\n  return (${spec.run.toString()})(input, policy);\n}\n`;
  const solve = new Function(`${source}; return solve;`)();
  const anchor = spec.anchor(policy);
  assert.deepEqual(JSON.parse(json(solve(structuredClone(anchor.input)))), JSON.parse(json(anchor.expected)), `${key}: independently authored anchor disagrees with solution`);
  const cases = [anchor.input, ...spec.cases(policy, c)];
  const seen = new Set();
  const tests = [];
  for (const input of cases) {
    const serialized = json(input);
    if (seen.has(serialized)) continue;
    seen.add(serialized);
    const expected = JSON.parse(json(solve(structuredClone(input))));
    tests.push({ name: tests.length === 0 ? 'Documented contract example' : `Case ${tests.length + 1}`, args: [input], expected, hidden: tests.length >= 3 });
  }
  assert.ok(tests.length >= 5, `${key}: needs at least five distinct cases`);
  assert.ok(tests.some(t => t.expected !== null), `${key}: null starter must fail`);
  const prediction = tests[0];
  const boundary = tests[2];
  const example = tests[1];
  const starterCode = `function solve(input) {\n  // ${spec.title}: scenario ${index + 1}\n  // Policy: ${json(policy)}\n  // Implement the contract above. Return the requested JSON value.\n  return null;\n}\n`;
  const call = test => `solve(${json(test.args[0])})`;
  const lesson = {
    id: id(key), title: `${spec.title} · ${c.theme[0]} ${String(index % 10 + 1).padStart(2, '0')}`, order: index % 20 + 1,
    estimatedMinutes: ['State machines', 'Graph algorithms', 'Algorithms'].includes(spec.group) ? 18 : 12,
    prerequisites: [],
    contentBlocks: [
      { type: 'prose', body: `**${spec.title}: scenario ${index + 1} of ${VARIANTS}**\n\nBuild a small, deterministic helper for ${c.theme[1]}. This is one policy-and-data variant in the ${spec.title} practice set; choose a few variants to strengthen the same skill, or work through the full set. All executable work in this pack uses JavaScript.\n\n${contract}` },
      { type: 'prose', body: `**Reason about the transformation**\n\n${spec.explain}\n\nBefore writing code, identify the input shape, the exact output shape, and the rule that decides whether each value or event contributes. Translate the policy into a sequence of operations, then trace a small input by hand.` },
      { type: 'code-example', language: 'javascript', code: `// A worked input/output example for this policy:\n${call(example)}\n// Expected JSON: ${json(example.expected)}\n\n// Policy for this scenario:\nconst policy = ${JSON.stringify(policy, null, 2)};` },
      { type: 'callout', tone: 'warning', body: `**Contract checkpoint**\n\n${spec.invariant}\n\n${contract} Treat the stated input assumptions as guarantees; there is no need to invent behavior for inputs outside this contract.` },
      { type: 'prose', body: `**Implement and verify**\n\nPredict the concrete examples below, identify the invariant, and implement solve(input). The lab has ${tests.length} deterministic cases covering the documented example and additional edge cases. ${tests.filter(t => t.hidden).length} cases remain hidden until the lab passes.\n\nUse the policy values in your algorithm instead of hardcoding individual expected outputs. When a test fails, compare the intermediate state with the required operation order. The hints and reference walkthrough are available in the lab if you get stuck.` },
    ],
    knowledgeItems: [
      mcq(`${key}/prediction`, `What exact JSON value should \`${call(prediction)}\` return?`, json(prediction.expected), alternatives(prediction.expected), `${contract}\n\nApplying those rules to ${json(prediction.args[0])} produces ${json(prediction.expected)}. Preserve the output type as well as its values.`, tags),
      mcq(`${key}/boundary`, `Trace this additional case: \`${call(boundary)}\`. What is the exact JSON result?`, json(boundary.expected), alternatives(boundary.expected), `${spec.explain}\n\nFor this input the contract yields ${json(boundary.expected)}. Compare this case with the worked example and identify which branch or boundary changed.`, tags),
      mcq(`${key}/invariant`, 'Which statement follows from this scenario’s contract?', spec.invariant, spec.wrong, `${spec.invariant} ${spec.explain}`, tags),
      { id: id(`${key}/implementation`), type: 'CODE', prompt: `Implement ${spec.title.toLowerCase()} for ${c.theme[0].toLowerCase()} scenario ${index % 10 + 1}.`, conceptTags: tags,
        payload: { starterCode, referenceSolution: source, functionName: 'solve', language: 'javascript', tests,
          hints: [contract, spec.invariant, spec.explain], walkthrough: `${spec.explain}\n\n${contract}\n\nThe reference implementation encodes the scenario policy explicitly, processes input according to that policy, and returns only the documented JSON shape. Trace ${json(prediction.args[0])} to obtain ${json(prediction.expected)}, then compare the other fixtures before moving to another scenario.` } },
    ],
  };
  return { lesson, anchor: { args: [anchor.input], expected: anchor.expected } };
}

async function main() {
  assert.equal(specifications.length, 80, 'The practice edition must cover 80 concepts');
  assert.equal(new Set(specifications.map(x => x.key)).size, 80, 'Concept slugs must be unique');
  await fs.mkdir(root, { recursive: true });
  const manifest = { edition: 'scenario-practice-v1', baseline: BASELINE, variantsPerConcept: VARIANTS, courses: [], totals: { lessons: 0, knowledgeItems: 0, codeLabs: 0, testCases: 0, contentBlocks: 0 }, note: '8,000 parameterized practice scenarios across 80 concepts; these are not 8,000 distinct algorithms.' };
  for (const [conceptIndex, spec] of specifications.entries()) {
    const slug = `practice-${spec.key}`;
    const modules = Array.from({ length: 5 }, (_, batch) => ({ id: id(`${spec.key}/batch/${batch}`), title: `Scenarios ${batch * 20 + 1}–${batch * 20 + 20}`, order: batch + 1, lessons: [] }));
    for (let index = 0; index < VARIANTS; index++) {
      const { lesson } = makeScenario(spec, index, conceptIndex);
      modules[Math.floor(index / 20)].lessons.push(lesson);
      manifest.totals.lessons++;
      manifest.totals.knowledgeItems += lesson.knowledgeItems.length;
      manifest.totals.codeLabs++;
      manifest.totals.testCases += lesson.knowledgeItems[3].payload.tests.length;
      manifest.totals.contentBlocks += lesson.contentBlocks.length;
    }
    const course = { slug, title: `${spec.title} — Scenario Practice`, description: `${VARIANTS} JavaScript practice variants for ${spec.title.toLowerCase()}: explicit contracts, worked examples, reasoning checks, and executable labs. Part of ${spec.group.toLowerCase()}.`, language: 'javascript', topicTags: ['scenario-practice', spec.key, spec.group.toLowerCase().replaceAll(' ', '-')], difficulty: ['Numeric policies', 'Array transformations', 'Text processing'].includes(spec.group) ? 'BEGINNER' : 'INTERMEDIATE', order: 1000 + conceptIndex, version: '1', prerequisites: [], outcomes: [spec.invariant, `Implement ${spec.title.toLowerCase()} across changing policies and datasets.`, 'Predict edge cases and verify an implementation against executable fixtures.'], modules };
    const encoded = JSON.stringify(course, null, 2) + '\n';
    await fs.writeFile(path.join(root, `${slug}.json`), encoded);
    manifest.courses.push({ slug, concept: spec.key, group: spec.group, lessons: VARIANTS, bytes: Buffer.byteLength(encoded), sha256: createHash('sha256').update(encoded).digest('hex') });
    console.log(`${conceptIndex + 1}/80 ${slug}: 100 scenarios, 400 checks`);
  }
  await fs.writeFile('content/_authoring/practice-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  console.log(JSON.stringify({ ...manifest.totals, combinedLessons: BASELINE.lessons + manifest.totals.lessons, combinedChecks: BASELINE.knowledgeItems + manifest.totals.knowledgeItems, lessonMultiplier: (BASELINE.lessons + manifest.totals.lessons) / BASELINE.lessons }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
