/** Compile authored, distinct lessons into the same small-file pack format as the catalog. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const edition = 'fundamentals-system-design-v1';
const identity = key => `sf_${createHash('sha256').update(`${edition}/${key}`).digest('hex').slice(0, 24)}`;
const slugPattern = /^[a-z][a-z0-9-]*$/;

export function compileCourse(source, index) {
  assert.match(source.key, slugPattern);
  const lessonKeys = new Set();
  const moduleKeys = new Set();
  return {
    slug: source.key, title: source.title, description: source.description,
    language: source.language, difficulty: source.difficulty,
    topicTags: [...new Set([...source.topicTags, 'deep-dive'])],
    outcomes: source.outcomes, prerequisites: source.prerequisites ?? [],
    version: '1', order: 100 + index,
    modules: source.modules.map((section, moduleIndex) => {
      assert.match(section.key, slugPattern);
      assert.ok(!moduleKeys.has(section.key), `${source.key}: duplicate module key`);
      moduleKeys.add(section.key);
      return {
        id: identity(`${source.key}/module/${section.key}`), title: section.title, order: moduleIndex + 1,
        lessons: section.lessons.map((lesson, lessonIndex) => {
          assert.match(lesson.key, slugPattern);
          assert.ok(!lessonKeys.has(lesson.key), `${source.key}: duplicate lesson key ${lesson.key}`);
          lessonKeys.add(lesson.key);
          const key = `${source.key}/lesson/${lesson.key}`;
          const tags = [...new Set([...source.topicTags, lesson.key])];
          const checkKeys = new Set();
          const knowledgeItems = lesson.checks.map((check, checkIndex) => {
            const checkKey = check.key ?? `reasoning-${checkIndex + 1}`;
            assert.ok(!checkKeys.has(checkKey), `${key}: duplicate check key`);
            checkKeys.add(checkKey);
            const choices = [...check.wrong];
            assert.equal(choices.length, 3, `${key}: provide three distractors`);
            assert.equal(new Set([...choices, check.answer]).size, 4, `${key}: choices must be distinct`);
            // Stable rotation prevents an answer-position cue without changing the authored wording.
            const slot = createHash('sha256').update(`${key}/${checkKey}`).digest()[0] % 4;
            choices.splice(slot, 0, check.answer);
            return {
              id: identity(`${key}/${checkKey}`), type: 'MCQ', prompt: check.prompt,
              conceptTags: [...new Set([...tags, ...(check.tags ?? [])])],
              payload: { choices, answer: check.answer, explanation: check.explanation },
            };
          });
          if (lesson.lab) {
            const { prompt, ...payload } = lesson.lab;
            knowledgeItems.push({
              id: identity(`${key}/implementation`), type: 'CODE', prompt,
              conceptTags: tags, payload: { ...payload, language: 'javascript' },
            });
          }
          return {
            id: identity(key), title: lesson.title, order: lessonIndex + 1,
            estimatedMinutes: lesson.minutes, prerequisites: [],
            contentBlocks: lesson.blocks, knowledgeItems,
          };
        }),
      };
    }),
  };
}

export async function main() {
  const sources = [];
  for (const name of ['programming', 'backend', 'system-design']) {
    const { courses } = await import(`./deep-dive-specs/${name}.mjs`);
    assert.equal(courses.length, 4, `${name}: expected four courses`);
    sources.push(...courses);
  }
  assert.equal(new Set(sources.map(course => course.key)).size, sources.length, 'Duplicate course keys');
  const root = path.resolve('content/deep-dive-packs');
  await mkdir(root, { recursive: true });
  const totals = { courses: 0, lessons: 0, knowledgeItems: 0, codeLabs: 0, testCases: 0, contentBlocks: 0, readingWords: 0 };
  const manifest = { edition, baseline: { courses: 102, lessons: 8887, knowledgeItems: 34917 }, courses: [], totals };
  for (const [index, source] of sources.entries()) {
    const course = compileCourse(source, index);
    const lessons = course.modules.flatMap(section => section.lessons);
    assert.equal(lessons.length, 10, `${course.slug}: expected ten distinct lessons`);
    const encoded = JSON.stringify(course, null, 2) + '\n';
    await writeFile(path.join(root, `${course.slug}.json`), encoded);
    const items = lessons.flatMap(lesson => lesson.knowledgeItems);
    const labs = items.filter(item => item.type === 'CODE');
    const words = lessons.reduce((sum, lesson) => sum + lesson.contentBlocks
      .filter(block => block.type !== 'code-example')
      .map(block => block.body).join(' ').trim().split(/\s+/).length, 0);
    totals.courses++;
    totals.lessons += lessons.length;
    totals.knowledgeItems += items.length;
    totals.codeLabs += labs.length;
    totals.testCases += labs.reduce((sum, lab) => sum + lab.payload.tests.length, 0);
    totals.contentBlocks += lessons.reduce((sum, lesson) => sum + lesson.contentBlocks.length, 0);
    totals.readingWords += words;
    manifest.courses.push({ slug: course.slug, title: course.title, lessons: lessons.length, codeLabs: labs.length, bytes: Buffer.byteLength(encoded), sha256: createHash('sha256').update(encoded).digest('hex') });
    console.log(`${course.slug}: ${lessons.length} lessons, ${items.length} checks, ${labs.length} labs`);
  }
  await mkdir('content/_authoring', { recursive: true });
  await writeFile('content/_authoring/deep-dive-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  console.log(JSON.stringify(totals));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
