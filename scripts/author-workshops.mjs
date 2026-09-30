/**
 * Add code-reading, repair, and regression workshops to the authored curriculum.
 * Each bug is an AST edit that must be killed by the original contract tests.
 * IDs depend on source slugs, never catalog position. Existing courses are untouched.
 */
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import ts from "typescript";

const TARGET = 200;
const root = path.resolve("content");
const id = (key) => `sf_${createHash("sha256").update(`workshops-v1/${key}`).digest("hex").slice(0, 24)}`;
const plain = (source) => ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^export\s+(?:default\s+)?/gm, "");
const json = async (file, value) => fs.writeFile(file, JSON.stringify(value, null, 2) + "\n");
const fmt = (value) => JSON.stringify(value);
const codeValue = (value) => `\`${fmt(value)}\``;

const librarySources = new Map();
function compiles(source) {
  const filename = path.resolve("__workshop_authoring__.ts");
  const options = { strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, lib: ["lib.es2022.d.ts", "lib.dom.d.ts"], types: [], skipLibCheck: true, noEmit: true };
  const host = ts.createCompilerHost(options);
  const readSource = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version, onError, shouldCreate) => {
    if (path.resolve(name) === filename) return ts.createSourceFile(name, source + "\nexport {};", ts.ScriptTarget.ES2022, true);
    if (librarySources.has(name)) return librarySources.get(name);
    const result = readSource(name, version, onError, shouldCreate);
    if (result && name.replaceAll("\\", "/").includes("/typescript/lib/")) librarySources.set(name, result);
    return result;
  };
  return ts.getPreEmitDiagnostics(ts.createProgram([filename], options, host)).every(diagnostic => diagnostic.category !== ts.DiagnosticCategory.Error);
}

function evaluate(source, functionName, args) {
  try {
    const context = vm.createContext({ args: structuredClone(args) });
    const result = vm.runInContext(`${source}\nJSON.stringify(${functionName}(...args), (_key, value) => { if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) throw new Error("Non-JSON output"); return value; })`, context, { timeout: 2000 });
    if (result === undefined) return { error: "returns undefined" };
    return { value: JSON.parse(result) };
  } catch (error) {
    return { error: error.message.includes("timed out") ? "does not finish" : "throws an error" };
  }
}

// Modify executable syntax, never comments, type declarations, or string contents.
function mutations(source) {
  const tree = ts.createSourceFile("exercise.ts", source, ts.ScriptTarget.Latest, true);
  const edits = [];
  const add = (node, replacement, teaching, label) => edits.push({
    source: source.slice(0, node.getStart(tree)) + replacement + source.slice(node.end),
    original: node.getText(tree), replacement, teaching, label,
  });
  function visit(node) {
    if (ts.isBinaryExpression(node)) {
      const operator = node.operatorToken.getText(tree);
      const replacements = {
        "===": ["!==", "Equality and inequality select opposite branches. Trace both matching and nonmatching values; checking only one branch leaves the other behavior untested."],
        "!==": ["===", "An inequality guard protects the path where two values differ. Reversing it can reject valid input or admit the very input the guard was meant to stop."],
        ">": [">=", "Strict and inclusive comparisons differ exactly at equality. Use an input equal to the threshold, then one on each side, to make the boundary observable."],
        ">=": [">", "An inclusive boundary accepts equality. Replacing it with a strict comparison loses the exact-threshold case even when larger values still work."],
        "<": ["<=", "A strict upper bound excludes equality. Including the endpoint can admit one extra value or iteration; distinguish the endpoint from a value just below it."],
        "<=": ["<", "An inclusive upper bound includes the endpoint. A strict comparison silently removes it, so an exact-boundary fixture is essential."],
        "&&": ["||", "AND requires both conditions; OR accepts either. Build a small truth table: the two operators differ when exactly one condition is true."],
        "||": ["&&", "OR and AND encode different combinations of conditions. In JavaScript they also return operand values, so trace the result's value as well as its truthiness."],
        "??": ["||", "Nullish coalescing falls back only for null or undefined. Logical OR also replaces zero, false, and an empty string; these can be valid domain values."],
        "-": ["+", "Subtraction preserves direction: a difference or numeric comparator can be negative, zero, or positive. Addition changes that relationship; symmetric-looking examples can hide the defect."],
        "*": ["+", "Multiplication combines a quantity with its per-unit contribution. Addition combines the operands once instead. Choose operands where those two calculations have different results."],
      };
      if (replacements[operator]) {
        const [replacement, teaching] = replacements[operator];
        add(node.operatorToken, replacement, teaching, "operator semantics");
      }
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name;
      const swaps = {
        toLowerCase: "toUpperCase", toUpperCase: "toLowerCase", floor: "ceil", ceil: "floor", min: "max", max: "min",
        some: "every", every: "some",
      };
      if (swaps[method.text]) add(method, swaps[method.text],
        `The methods ${method.text} and ${swaps[method.text]} encode different transformations. Follow the values entering this call and verify the exact result, including mixed collections, equality, and empty input when the contract allows them.`, "method selection");
    }
    if (ts.isConditionalExpression(node)) {
      add(node, `${node.condition.getText(tree)} ? ${node.whenFalse.getText(tree)} : ${node.whenTrue.getText(tree)}`,
        "A conditional expression returns one of two values. Swapping the results leaves the condition intact but maps each state to the wrong output. Exercise both branches, including the exact output type.", "branch results");
    }
    if (ts.isNumericLiteral(node) && !ts.isLiteralTypeNode(node.parent) &&
        !ts.isPropertyAssignment(node.parent) && !ts.isPropertySignature(node.parent)) {
      add(node, String(Number(node.text) + 1),
        `The constant ${node.text} fixes an initial value, index, or boundary in this implementation. Changing it to ${Number(node.text) + 1} shifts that rule by one. Trace the first and last eligible values, and check the empty case when allowed; a later operation does not necessarily cancel an incorrect starting value.`, "constant boundary");
    }
    if ((ts.isArrayLiteralExpression(node) && node.elements.length > 1 && node.elements.some(ts.isSpreadElement)) ||
        (ts.isObjectLiteralExpression(node) && node.properties.length > 1 && node.properties.every(ts.isSpreadAssignment))) {
      const parts = ts.isArrayLiteralExpression(node) ? node.elements : node.properties;
      const brackets = ts.isArrayLiteralExpression(node) ? ["[", "]"] : ["{", "}"];
      add(node, brackets[0] + [...parts].reverse().map(part => part.getText(tree)).join(", ") + brackets[1],
        "Spread order is observable. Array spreads determine element order; object spreads determine which value wins when keys overlap. Use distinguishable values or an overlapping key instead of two identical or empty inputs.", "spread order");
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return edits;
}

function choices(answer, candidates, key) {
  const alternatives = [...new Set(candidates)].filter(value => value !== answer).slice(0, 3);
  if (!alternatives.length) throw new Error(`No distractor for ${key}`);
  const result = [...alternatives];
  result.splice(createHash("sha256").update(key).digest()[0] % (result.length + 1), 0, answer);
  return result;
}
function distractors(value) {
  if (typeof value === "boolean") return [fmt(!value), fmt(String(value)), "null"];
  if (typeof value === "number") return [fmt(value + 1), fmt(value - 1), fmt(String(value)), "0"];
  if (typeof value === "string") return [fmt(value.toUpperCase()), fmt(value.toLowerCase()), fmt(value + " "), "null", '""'];
  if (Array.isArray(value)) return [fmt(value.slice(1)), fmt([...value].reverse()), fmt([...value, value[0] ?? null]), "null", "[]"];
  if (value && typeof value === "object") {
    const keys = Object.keys(value);
    return [fmt(Object.fromEntries(Object.entries(value).slice(1))), fmt(Object.values(value)), "null", "{}", fmt({ ...value, [keys[0] ?? "value"]: null })];
  }
  return ["false", "0", '""'];
}
function mcq(key, prompt, answer, alternatives, explanation, tags) {
  return { id: id(key), type: "MCQ", prompt, conceptTags: tags, payload: { answer, choices: choices(answer, alternatives, key), explanation } };
}

const catalog = [];
for (const slug of await fs.readdir(path.join(root, "problems"))) {
  const directory = path.join(root, "problems", slug);
  const meta = JSON.parse(await fs.readFile(path.join(directory, "problem.json"), "utf8"));
  try {
    const source = await fs.readFile(path.join(directory, `${meta.exercise}.solution.ts`), "utf8");
    const fixture = plain(await fs.readFile(path.join(directory, `${meta.exercise}.tests.ts`), "utf8"));
    const { tests, functionName } = new Function(`${fixture}; return {tests, functionName};`)();
    // Workshops teach synchronous pure helpers. Real SQL, C#, and mounted React
    // exercises retain their own runtimes in the original courses.
    if (source.includes("async ") || tests.length < 2 || tests.some(test => fmt(test.args).length > 1400 || fmt(test.expected).length > 1000)) continue;
    catalog.push({ ...meta, source, tests, functionName });
  } catch (error) { if (error.code !== "ENOENT") throw error; }
}
const difficultyRank = { EASY: 0, MEDIUM: 1, HARD: 2 };
catalog.sort((a, b) => difficultyRank[a.difficulty] - difficultyRank[b.difficulty] || a.order - b.order || a.slug.localeCompare(b.slug));
const accepted = [];
for (const problem of catalog) {
  if (accepted.length === TARGET) break;
  const reference = plain(problem.source);
  if (!problem.tests.every(test => {
    const result = evaluate(reference, problem.functionName, test.args);
    return !result.error && isDeepStrictEqual(result.value, test.expected);
  })) continue;
  for (const mutation of mutations(problem.source)) {
    const broken = plain(mutation.source);
    const results = problem.tests.map(test => evaluate(broken, problem.functionName, test.args));
    const failing = results.findIndex((result, index) => result.error || !isDeepStrictEqual(result.value, problem.tests[index].expected));
    // Keep a concrete wrong value, not syntax errors, crashes, or runaway loops.
    if (failing < 0 || results.some(result => result.error)) continue;
    // Every authored starter is a TypeScript file, including JS-runtime labs.
    // Preserve a clean compilation so the lesson isolates a behavioral defect.
    if (!compiles(mutation.source)) continue;
    accepted.push({ ...problem, mutation, reference, broken, results, failing });
    break;
  }
  if (accepted.length % 25 === 0) console.log(`Verified ${accepted.length} workshop scenarios.`);
}
if (accepted.length < TARGET) throw new Error(`Only ${accepted.length}/${TARGET} valid scenarios. No content written.`);

const groupLabels = {
  javascript: ["JavaScript", "javascript-foundations"],
  typescript: ["TypeScript", "typescript-starter"],
  react: ["UI State Logic", "react-crud-ui"],
  csharp: ["Service Logic", "web-http-fundamentals"],
};
const manifest = { baseline: { courses: 15, lessons: 287, knowledgeItems: 918, problems: 449 }, scenarios: [], courses: [] };
const groups = new Map();
for (const problem of accepted) {
  const key = `${problem.language}-${problem.difficulty.toLowerCase()}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(problem);
}
let courseOrder = 30;
for (const [group, problems] of groups) {
  const topicLanguage = problems[0].language;
  const [label, prerequisite] = groupLabels[topicLanguage];
  const slug = `${group}-workshops`;
  const directory = path.join(root, slug);
  await fs.mkdir(directory, { recursive: true });
  const level = problems[0].difficulty === "EASY" ? "Essentials" : problems[0].difficulty === "MEDIUM" ? "Applied" : "Advanced";
  const runtime = topicLanguage === "typescript" ? "typescript" : "javascript";
  await json(path.join(directory, "course.json"), {
    slug, title: `${label} Workshops: ${level}`, version: "1", language: runtime,
    description: `${problems.length} three-part workshops (${problems.length * 3} lessons). Predict concrete outputs, repair behavioral defects, then write regression cases that catch the original bug. ${topicLanguage === "react" ? "Practice the pure JavaScript helpers behind UI state; these labs do not mount React components." : topicLanguage === "csharp" ? "Practice service rules in JavaScript; native C# courses remain available separately." : "Build on the existing practice bank with distinct code-reading, debugging, and test-design tasks."}`,
    difficulty: problems[0].difficulty === "EASY" ? "BEGINNER" : problems[0].difficulty === "MEDIUM" ? "INTERMEDIATE" : "ADVANCED",
    order: courseOrder++, prerequisites: [prerequisite],
    topicTags: ["workshops", "code-reading", "debugging", "regression", ...(topicLanguage === "react" ? ["ui-state"] : topicLanguage === "csharp" ? ["service-logic"] : [runtime])],
    outcomes: ["Trace input values through real implementations", "Isolate a defect with a concrete counterexample", "Repair behavior and prove the regression catches the bug"],
  });
  manifest.courses.push(slug);
  for (const [index, problem] of problems.entries()) {
    const moduleDirectory = path.join(directory, `${String(index + 1).padStart(3, "0")}-${problem.slug}`);
    await fs.mkdir(moduleDirectory, { recursive: true });
    await json(path.join(moduleDirectory, "module.json"), { id: id(`${problem.slug}/module`), title: problem.title });
    const tags = [...new Set([...problem.conceptTags, "code-reading", "debugging"])];
    const example = problem.tests[0];
    const witness = problem.tests[problem.failing];
    const actual = problem.results[problem.failing].value;
    const readingKey = `${problem.slug}/trace`;
    const repairKey = `${problem.slug}/repair`;
    const readingDirectory = path.join(moduleDirectory, "01-read-and-predict");
    const repairDirectory = path.join(moduleDirectory, "02-repair-and-protect");
    const regressionDirectory = path.join(moduleDirectory, "03-design-regressions");
    await fs.mkdir(readingDirectory, { recursive: true });
    await fs.mkdir(repairDirectory, { recursive: true });
    await fs.mkdir(regressionDirectory, { recursive: true });
    const traceChecks = problem.tests.slice(0, 3).map((test, i) => mcq(`${readingKey}/case-${i}`,
      `Predict the exact return value of ${problem.functionName}(${test.args.map(fmt).join(", ")}).`,
      fmt(test.expected), [...distractors(test.expected), ...problem.tests.map(other => fmt(other.expected))],
      `The ${test.name} case returns ${fmt(test.expected)}. Follow the implementation with these arguments, preserving types and collection order. ${problem.explanation.beginner.split("\n\n")[0]}`, tags));
    traceChecks.push(mcq(`${readingKey}/mutation`,
      `A proposed edit changes ${codeValue(problem.mutation.original)} to ${codeValue(problem.mutation.replacement)}. For arguments ${codeValue(witness.args)}, what would the edited implementation return?`,
      fmt(actual), [fmt(witness.expected), ...distractors(actual)],
      `The edited code returns ${fmt(actual)}, while the contract requires ${fmt(witness.expected)}. ${problem.mutation.teaching}`, tags));
    await json(path.join(readingDirectory, "lesson.json"), {
      id: id(readingKey), title: `${problem.title}: Read and Predict`, estimatedMinutes: 8,
      contentBlocks: [
        { type: "prose", body: `**Objective.** Trace ${problem.functionName} without running it and distinguish the contract from an implementation.\n\n**The contract.** ${problem.prompt}` },
        { type: "code-example", language: runtime, code: runtime === "typescript" ? problem.source : problem.reference },
        { type: "prose", body: `**Worked example.** Bind the arguments ${codeValue(example.args)} to the function's parameters. The required result is ${codeValue(example.expected)}.\n\n${problem.explanation.beginner}` },
        { type: "prose", body: `**Read like a reviewer.** ${problem.explanation.junior}` },
        { type: "callout", tone: "info", body: `**A change to investigate.** Consider replacing ${codeValue(problem.mutation.original)} with ${codeValue(problem.mutation.replacement)}. ${problem.mutation.teaching}` },
        { type: "prose", body: `**Trace on paper.** Record the value selected by each branch and the accumulator or output after each operation. In the checks, predict the return value first; then evaluate the proposed edit on the supplied input.\n\n**Next step.** Repair a broken implementation, then design regression cases in the following lesson. For an independent implementation challenge, find ${problem.title} in the Problems library.` },
      ], knowledgeItems: traceChecks,
    });
    const regression = "\nexport function regressionCases(): { args: unknown[]; expected: unknown }[] {\n  return [];\n}\n";
    const regressionSolution = `\nexport function regressionCases(): { args: unknown[]; expected: unknown }[] {\n  return ${JSON.stringify([{ args: witness.args, expected: witness.expected }], null, 2)};\n}\n`;
    const task = `Repair ${problem.functionName} to satisfy the contract. Preserve the function signature and pass all supplied cases. Explain the changed expression before running it; the next lesson will ask you to design a regression for this defect.`;
    const regressionTask = `Keep the supplied ${problem.functionName} implementation and fill regressionCases() with 1–30 { args, expected } cases. Your cases must pass the correct implementation and fail the original bug. Passing the provided function tests alone is not enough.`;
    const passingIndex = problem.results.findIndex((result, i) => isDeepStrictEqual(result.value, problem.tests[i].expected));
    const witnessText = `args: ${fmt(witness.args)}; expected: ${fmt(witness.expected)}`;
    const alternatives = [
      `args: ${fmt(witness.args)}; expected: ${fmt(actual)}`,
      ...(passingIndex >= 0 ? [`args: ${fmt(problem.tests[passingIndex].args)}; expected: ${fmt(problem.tests[passingIndex].expected)}`] : []),
      "No cases; the implementation compiles",
    ];
    await json(path.join(repairDirectory, "lesson.json"), {
      id: id(repairKey), title: `${problem.title}: Repair and Protect`, estimatedMinutes: 10,
      prerequisites: [id(readingKey)],
      contentBlocks: [
        { type: "prose", body: `**Objective.** Reproduce a behavioral defect and restore the contract. The following lesson focuses on writing your own regression tests.\n\n**The contract.** ${problem.prompt}` },
        { type: "code-example", language: runtime, code: runtime === "typescript" ? problem.mutation.source : problem.broken },
        { type: "prose", body: `**Bug report.** For arguments ${codeValue(witness.args)}, the implementation returns ${codeValue(actual)}. The contract requires ${codeValue(witness.expected)}. These values were checked against both implementations. Identify the first expression where the result diverges.\n\n${problem.mutation.teaching}` },
        { type: "callout", tone: "warning", body: "Do not change the expected result to match the bug. Restore the documented behavior for all supplied cases, not just the reported input. The next lesson will check whether your own regression detects the original defect." },
        { type: "prose", body: `**Plan the repair.** Identify the changed expression, predict how restoring it affects the reported input, and check a normal case as well. A hard-coded answer can fix one fixture while breaking the rest of the contract.\n\n**Repair strategy.** ${problem.explanation.junior}` },
        { type: "prose", body: `**Independent task.** ${task}\n\n**Transfer.** Keep the smallest failing fixture in a real test suite. Add a normal case and another allowed boundary so a narrow patch cannot silently break working behavior. Compare the repaired implementation with the original standalone problem after completing this workshop.` },
      ], knowledgeItems: [
        mcq(`${repairKey}/witness`, "Which regression both agrees with the contract and catches this original defect?", witnessText, alternatives,
          `For these arguments the original bug returns ${fmt(actual)}, so expecting ${fmt(witness.expected)} catches it. An expectation copied from the broken output preserves the defect.`, tags),
        mcq(`${repairKey}/cause`, `Which observation explains the failing case in ${problem.functionName}?`,
          `The change from ${fmt(problem.mutation.original)} to ${fmt(problem.mutation.replacement)} changes the required ${problem.mutation.label}`,
          ["The expected value should be replaced with the current output", "A successful compilation proves the return value is correct", "Renaming the function fixes its return value"],
          problem.mutation.teaching, tags),
        { id: id(`${repairKey}/code`), type: "CODE", exercise: "repair", language: runtime, prompt: task, conceptTags: [...tags, "regression"],
          hints: [problem.mutation.teaching, `Use args ${fmt(witness.args)} with expected ${fmt(witness.expected)} to distinguish the original bug.`],
          walkthrough: `Restore ${fmt(problem.mutation.original)} in place of ${fmt(problem.mutation.replacement)}. ${problem.mutation.teaching}\n\nThe fixture ${fmt(witness.args)} must produce ${fmt(witness.expected)}; the original returned ${fmt(actual)}. Keeping that fixture prevents this specific behavior from returning. Other implementations are valid if they satisfy the whole contract.`,
        },
      ],
    });
    await fs.writeFile(path.join(repairDirectory, "repair.starter.ts"), problem.mutation.source);
    await fs.writeFile(path.join(repairDirectory, "repair.solution.ts"), problem.source);
    await fs.writeFile(path.join(repairDirectory, "repair.tests.ts"), `export const functionName = ${fmt(problem.functionName)};\nexport const tests = ${JSON.stringify(problem.tests, null, 2)};\n`);
    const regressionKey = `${problem.slug}/regression`;
    const observed = `args: ${fmt(witness.args)}; expected: ${fmt(actual)}`;
    await json(path.join(regressionDirectory, "lesson.json"), {
      id: id(regressionKey), title: `${problem.title}: Design a Regression`, estimatedMinutes: 10,
      prerequisites: [id(repairKey)],
      contentBlocks: [
        { type: "prose", body: `**Objective.** Write an executable specification that accepts a correct implementation and rejects a known defect. This lesson supplies the repaired function; your job is to test it.\n\n**The contract.** ${problem.prompt}` },
        { type: "code-example", language: runtime, code: runtime === "typescript" ? problem.source : problem.reference },
        { type: "prose", body: `**Two implementations, one contract.** The original defect changed ${codeValue(problem.mutation.original)} into ${codeValue(problem.mutation.replacement)}. With arguments ${codeValue(witness.args)}, the correct implementation returns ${codeValue(witness.expected)}, while the defect returns ${codeValue(actual)}. That difference is evidence that this input distinguishes the behaviors.\n\n${problem.mutation.teaching}` },
        { type: "callout", tone: "warning", body: `**The oracle matters.** A test using ${observed} records the broken behavior. A trustworthy expected value comes from the contract. Do not calculate the expected value by calling the very function being tested.` },
        { type: "prose", body: `**Design the fixture.** Use an args array containing the arguments in parameter order; if the first argument is an array, preserve both levels. For this reported defect the argument list is ${codeValue(witness.args)}. Include an expected property with the correct value and type.\n\n**Minimize thoughtfully.** Try removing unrelated input values while retaining the failure. If the two implementations now agree, the removed value was important. Add a separate normal case to document behavior beyond the defect.` },
        { type: "prose", body: `**Your task.** ${regressionTask}\n\n**How it is graded.** Every learner case must pass a trusted correct implementation. At least one case must fail the original bug. An empty suite, incorrect expectation, or suite that accepts both implementations fails. A passing regression protects this specific defect; it is not proof that the entire function is correct.` },
      ],
      knowledgeItems: [
        mcq(`${regressionKey}/oracle`, `A teammate proposes ${codeValue(observed)} as a regression. What does this expectation do?`,
          "It records the original defect and disagrees with the documented contract",
          ["It proves the repaired implementation is correct", "It is valid because the original implementation produced that value", "It tests only the function name"],
          `The contract requires ${fmt(witness.expected)}, not ${fmt(actual)}. A test oracle should express intended behavior independently of the implementation under test.`, [...tags, "regression"]),
        mcq(`${regressionKey}/coverage`, `Your tests for ${problem.functionName} pass both the reference and the original defect. What conclusion can you draw?`,
          "The chosen cases do not distinguish this defect; add a counterexample",
          ["The original defect has been fixed by the tests", "All allowed inputs must now behave correctly", "The expected results should be changed until the reference fails"],
          `Use the behavioral difference for ${fmt(witness.args)} to construct a counterexample. Tests that agree on both versions cannot detect this particular regression.`, [...tags, "regression"]),
        { id: id(`${regressionKey}/code`), type: "CODE", exercise: "regression", language: runtime, prompt: regressionTask, conceptTags: [...tags, "regression"],
          hints: ["Return at least one object with args and expected from regressionCases().", `The documented counterexample is ${witnessText}.`],
          walkthrough: `The args list ${fmt(witness.args)} with expected ${fmt(witness.expected)} passes the trusted implementation and fails the original, which returns ${fmt(actual)}. Extra normal and boundary fixtures can document more of the contract.`,
          regression: { factoryName: "regressionCases", referenceCode: problem.reference, mutants: [problem.broken] },
        },
      ],
    });
    await fs.writeFile(path.join(regressionDirectory, "regression.starter.ts"), problem.source + regression);
    await fs.writeFile(path.join(regressionDirectory, "regression.solution.ts"), problem.source + regressionSolution);
    await fs.writeFile(path.join(regressionDirectory, "regression.tests.ts"), `export const functionName = ${fmt(problem.functionName)};\nexport const tests = ${JSON.stringify(problem.tests, null, 2)};\n`);
    manifest.scenarios.push({ source: problem.slug, course: slug, reading: path.relative(root, readingDirectory).replaceAll("\\", "/"), repair: path.relative(root, repairDirectory).replaceAll("\\", "/"), regression: path.relative(root, regressionDirectory).replaceAll("\\", "/"), before: problem.mutation.original, after: problem.mutation.replacement, witness: { args: witness.args, expected: witness.expected, broken: actual } });
  }
  console.log(`Authored ${slug}: ${problems.length * 3} lessons.`);
}
await json(path.join(root, "_authoring", "workshops-manifest.json"), manifest);
console.log(`Added ${accepted.length * 3} lessons in ${groups.size} courses. Original content preserved.`);
