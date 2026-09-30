// Authored programming curriculum. The importer assigns persistent IDs and shuffles choices.
const q = (prompt, answer, wrong, explanation) => ({ prompt, answer, wrong, explanation });
const lesson = (key, title, body, code, warning, practice, checks, lab) => ({
  key, title, minutes: lab ? 24 : 17,
  blocks: [
    { type: 'prose', body },
    { type: 'code-example', language: 'javascript', code },
    { type: 'callout', tone: 'warning', body: warning },
    { type: 'prose', body: practice },
    ...(lab ? [{ type: 'callout', tone: 'info', body: `Lab contract: ${lab.prompt}` }] : []),
  ], checks, ...(lab ? { lab } : {}),
});
const lab = (prompt, starterCode, referenceSolution, fixtures, hints, walkthrough) => ({
  prompt, starterCode, referenceSolution, functionName: 'solve',
  tests: fixtures.map(([name, input, expected], index) => ({ name, args: [input], expected, hidden: index >= 3 })),
  hints, walkthrough,
});

export const courses = [
  {
    key: 'foundations-values-control', title: 'Programming Foundations: Values and Control Flow',
    description: 'Build a precise execution model for values, expressions, decisions, loops, and boundary conditions.',
    language: 'javascript', difficulty: 'BEGINNER',
    topicTags: ['fundamentals-deep-dive', 'values', 'control-flow', 'javascript'],
    outcomes: ['Trace expressions using explicit types and intermediate values.', 'Translate requirements into complete, nonoverlapping decisions.', 'Design terminating loops with clear invariants and boundaries.'], prerequisites: [],
    modules: [
      { key: 'values-expressions', title: 'Values, expressions, and decisions', lessons: [
        lesson('values-and-bindings', 'Values, bindings, and assignment',
`A program manipulates values, and a binding gives a value a name. In JavaScript, a number such as 12 and a string such as "12" are different values with different types. The name does not turn one into the other. A declaration introduces a binding; an assignment changes which value a writable binding currently holds. Reading a name asks for its current value, not the history of expressions that produced it.

Trace the example one statement at a time. Initially, tickets holds 3. The declaration of snapshot reads that value and stores 3 in a separate binding. Adding two to tickets produces a new number and assigns 5 to tickets. It does not revisit the earlier declaration, so snapshot remains 3. This is particularly useful when capturing a previous primitive value before an update.

Use const when you do not intend to reassign a binding and let when reassignment is part of the algorithm. These declarations communicate the intended lifetime of a name. They do not decide whether a value is a number, string, or object. Avoid describing assignment as mathematical equality: x = x + 1 is an instruction to read, calculate, and replace. An equality comparison instead asks a question and produces a boolean. Keeping those roles separate makes even a long execution trace manageable.`,
`let tickets = 3;
const snapshot = tickets;
tickets = tickets + 2;
const unchanged = snapshot === 3; // true
// tickets: 5, snapshot: 3`,
'const prevents reassignment of the binding. It does not make every object reachable through that binding immutable; object mutation is a separate operation.',
'Retrieval practice: trace a = 4, b = a, a = 9 using a two-column table. Explain why b does not become 9. Then describe one useful reason to keep a snapshot of a primitive before changing a running total.',
[
q('After let x = 2; const y = x; x = 7; what does y hold?', '2', ['7', 'undefined', 'A live link to x'], 'The declaration reads the primitive value 2 once. Later reassignment of x does not re-evaluate it.'),
q('Which statement best describes x = x + 1?', 'Read x, compute a new value, then assign that value to x.', ['Assert that two mathematical expressions are equal.', 'Create a second binding also named x.', 'Change every previous copy of x.'], 'Assignment is an ordered operation; its right side is evaluated before the left binding is updated.'),
q('A count must change during a loop. Which declaration expresses that intent?', 'let count = 0;', ['const count = 0;', 'const count === 0;', 'count === 0;'], 'let permits reassignment. const does not, and comparison neither declares nor updates a binding.'),
]),
        lesson('types-and-conversion', 'Types and deliberate conversion',
`Data entering a program often arrives as text. A quantity from a form may look numeric while still being a string. JavaScript operators act on the actual values they receive. Addition is especially important: when one operand is a string, the + operator can concatenate text instead of adding quantities. The expression "8" + 2 produces "82", whereas Number("8") + 2 produces 10. Guessing from how a value looks is an unreliable execution model.

Conversion should happen at a deliberate boundary. First decide which input forms the application accepts, then convert, then validate the result. Number converts an entire string; Number("8x") produces NaN. NaN is a numeric value representing an invalid numeric result, and Number.isNaN is a direct way to recognize it. Number.isFinite additionally rejects positive and negative Infinity. A successful conversion alone may still violate a domain rule such as requiring a nonnegative integer.

The worked example separates text handling from arithmetic. Trimming detects a blank entry before Number turns it into zero. That order matters because an empty field and an explicit zero can mean different things. Do not scatter conversion through every arithmetic expression. A single normalization step gives the core computation a simpler contract and gives error reporting a clear location. Type checking and domain validation answer related but distinct questions.`,
`function readQuantity(text) {
  if (text.trim() === '') return { ok: false };
  const value = Number(text);
  if (!Number.isInteger(value) || value < 0) return { ok: false };
  return { ok: true, value };
}
// readQuantity(' 8 ') -> { ok: true, value: 8 }
// readQuantity('8x')  -> { ok: false }`,
'Truthy does not mean numerically valid. The string "0" is truthy, NaN is not a valid quantity, and Number("") is zero even when a blank field should be rejected.',
'Transfer practice: specify whether your application accepts whitespace, decimals, and negative quantities before writing conversion code. Explain why converting first would lose the distinction between a blank string and the text "0".',
[
q('What is the value of "6" + 4?', '"64"', ['10', 'NaN', 'A TypeError'], 'The string operand makes + concatenate. Convert deliberately before performing numeric addition.'),
q('Why check for blank text before calling Number?', 'Number turns an empty or whitespace-only string into zero.', ['Number always throws for whitespace.', 'Trimming converts the text to an integer.', 'Blank text is already the number zero.'], 'The conversion merges two input cases that the domain may need to distinguish.'),
q('A conversion yields 2.5, but the contract requires whole units. Which additional check fits?', 'Number.isInteger(value)', ['Boolean(value)', 'typeof value === "string"', 'value !== null'], 'Being numeric does not establish that a value is an integer. Domain constraints require their own checks.'),
]),
        lesson('expressions-precedence', 'Expressions and evaluation order',
`An expression computes a value from smaller expressions. To understand one, identify the operators, group operands according to precedence, and compute intermediate results. Multiplication binds more tightly than addition, so 4 + 3 * 2 is 10. Parentheses change that grouping: (4 + 3) * 2 is 14. Parentheses can also document a business rule even when the language would group the expression the same way without them.

Grouping and evaluation are different ideas. Precedence determines which operands belong to an operator; it does not authorize rearranging operations with side effects. A reliable beginner strategy is to name intermediate values. The example turns a pricing sentence into subtotal, discounted subtotal, and final total. Each name records a decision about what is included at that stage. The shipping fee is added after the discount, because the rule says to discount merchandise only.

Units are part of reasoning even though JavaScript does not enforce them. A discount fraction of 0.2 is not the integer 20; a price in cents is not a price in dollars. Write down the expected unit of each intermediate value and check whether the next operation preserves it. For this lesson, use whole-number examples that avoid rounding policy. Real payment calculations require an explicit representation and rounding rule, which is a separate contract decision.`,
`const unitPrice = 20;
const quantity = 3;
const discountFraction = 0.1;
const shipping = 5;
const subtotal = unitPrice * quantity;       // 60
const discounted = subtotal * (1 - discountFraction); // 54
const total = discounted + shipping;         // 59`,
'A compact expression is not automatically a clearer expression. Names can expose whether a discount applies before shipping and whether a value is a percentage or a fraction.',
'Retrieval practice: calculate both (100 + 10) * 0.8 and 100 * 0.8 + 10. Describe the different pricing rule each expression implements. Rewrite a formula you know using named intermediate values and units.',
[
q('What is 2 + 5 * 3?', '17', ['21', '13', '30'], 'Multiplication groups first, giving 2 + 15. Parentheses would be needed for (2 + 5) * 3.'),
q('Which expression discounts merchandise by 20% and then adds shipping?', 'subtotal * 0.8 + shipping', ['(subtotal + shipping) * 0.8', 'subtotal * 20 + shipping', 'subtotal - 0.8 + shipping'], 'Multiplying by 0.8 retains 80% of merchandise value. Adding shipping afterward excludes it from the discount.'),
q('Why name intermediate values in a formula?', 'To make the intended stages and units easier to inspect.', ['To change operator precedence automatically.', 'To guarantee exact decimal arithmetic.', 'To make all operations execute simultaneously.'], 'Names communicate reasoning. They do not alter number representation or execution semantics.'),
]),
        lesson('boolean-logic', 'Boolean logic as a requirements language',
`A boolean expression answers a yes-or-no question. Comparisons such as age >= 18 produce booleans; logical operators combine conditions. Read && as requiring both conditions and || as requiring at least one condition. The word “or” in ordinary conversation can sometimes mean exactly one, but JavaScript || also accepts the case where both conditions are true. If a requirement means exactly one, that distinction needs to be expressed explicitly.

Translate requirements by naming the smaller claims first. In the example, a request is allowed when the account is active and either payment or a trial entitlement exists. The parentheses preserve the relationship between the two alternatives. Without them, operator precedence could attach the activity requirement only to payment and let an inactive trial through. A four-row or eight-row truth table is often more convincing than reading a complicated condition repeatedly.

Negation reverses a boolean result. De Morgan's laws help when expressing rejection: not (A and B) is the same as (not A) or (not B). These transformations are useful for checking whether an error condition really is the complement of an acceptance condition. Keep the terms boolean during initial reasoning. JavaScript logical operators can return operands rather than literal booleans, so a condition used to select a value deserves separate attention from a pure truth-table exercise.`,
`const active = true;
const paid = false;
const trial = true;
const allowed = active && (paid || trial); // true
const denied = !active || (!paid && !trial); // false`,
'The condition active && paid || trial means (active && paid) || trial. A true trial can therefore bypass active. Parentheses should reflect the requirement, not just visual preference.',
'Transfer practice: enumerate all combinations of active, paid, and trial. Mark the accepted rows before evaluating the expression. Then explain aloud why denial uses OR between inactivity and the absence of both entitlements.',
[
q('Which condition requires an active account and at least one entitlement?', 'active && (paid || trial)', ['active || (paid && trial)', '(active && paid) || trial', 'active && paid && trial'], 'The active requirement applies to the entire entitlement alternative, so that alternative must be grouped.'),
q('If A and B are booleans, what is equivalent to !(A && B)?', '!A || !B', ['!A && !B', 'A || B', '!A === !B'], 'A conjunction fails when either part fails, including when both fail, so the negated parts are joined with OR.'),
q('When does boolean A || B evaluate to true?', 'When at least one of A and B is true.', ['Only when exactly one is true.', 'Only when both are true.', 'Whenever A and B are equal.'], 'Inclusive OR includes the both-true case as well as either one-true case; exclusive OR would reject the both-true case.'),
], lab('Input is an object {active, paid, trial} containing booleans. Return a boolean indicating whether the account is active and has paid access or a trial.',
`function solve(input) { return input.paid || input.trial; }`,
`function solve(input) { return input.active && (input.paid || input.trial); }`,
[['paid active', {active:true,paid:true,trial:false},true],['trial active',{active:true,paid:false,trial:true},true],['no entitlement',{active:true,paid:false,trial:false},false],['inactive paid',{active:false,paid:true,trial:false},false],['inactive trial',{active:false,paid:false,trial:true},false],['both entitlements',{active:true,paid:true,trial:true},true]],
['Name the two requirements: activity and entitlement.', 'Group the two alternatives before combining them with activity.'],
'Compute whether either entitlement exists. Combine that boolean with active using &&. Testing inactive accounts with each entitlement catches the missing activity guard.')),
        lesson('decision-partitions', 'Partitioning a decision into complete cases',
`A decision tree should assign every permitted input to exactly the intended outcome. Begin with the domain, then identify boundaries, then choose an order for the conditions. For example, a numeric temperature can be below zero, from zero through twenty, or above twenty. These ranges cover the entire stated domain without overlapping when written carefully. Boundary values are where natural-language phrases such as “at least” and “more than” become actual operators.

An if / else if chain evaluates conditions in order and executes the first matching branch. A broad early condition can hide a narrower later condition. If a score of 95 qualifies for both score >= 60 and score >= 90, placing the pass branch first prevents the distinction from being reached. Ordering from the highest threshold downward is one sound approach. Another is to write explicit disjoint ranges, though that may repeat conditions unnecessarily.

The example classifies a validated score between zero and one hundred. Because earlier branches have already excluded higher scores, the final else can represent the remaining low range. This is useful implicit knowledge: at the second branch, you know score is below 90. Write that knowledge in a trace rather than treating each condition as isolated. Validation of an out-of-domain input is a separate concern; the branch tree here assumes its contract has already been satisfied.`,
`function classify(score) {
  if (score >= 90) return 'excellent';
  if (score >= 60) return 'pass';
  return 'retry';
}
// 90 -> excellent; 60 -> pass; 59 -> retry`,
'Two independent if statements can both execute. An else-if chain or early-return chain chooses the first matching outcome. Select the structure that matches whether categories overlap.',
'Retrieval practice: list the exact ranges assigned to each return. Predict the result at 59, 60, 89, and 90. Then explain what breaks if the pass condition appears before the excellent condition.',
[
q('Why test score >= 90 before score >= 60 in a first-match classifier?', 'Every score at least 90 also satisfies score >= 60.', ['JavaScript requires larger constants first.', 'The second condition runs faster.', 'Scores below 60 would otherwise throw.'], 'The predicates overlap. The more specific high-score case must be selected before the broader passing case.'),
q('What does reaching the final return imply in the example?', 'The score is below 60.', ['The score is exactly 60.', 'The score is undefined.', 'Both earlier conditions were true.'], 'Both earlier returns were skipped, including score >= 60, so the validated score lies below that threshold.'),
q('Which fixture is most directly about the pass boundary?', 'A score of exactly 60.', ['A score of 75.', 'A score of 100.', 'A score of 20.'], 'Exact thresholds distinguish >= from >. Interior examples do not isolate that difference.'),
], lab('Input is an integer score from 0 through 100. Return "excellent" for 90–100, "pass" for 60–89, and "retry" for 0–59.',
`function solve(score) { if (score >= 60) return 'pass'; return 'retry'; }`,
`function solve(score) { if (score >= 90) return 'excellent'; if (score >= 60) return 'pass'; return 'retry'; }`,
[['minimum',0,'retry'],['below pass',59,'retry'],['pass boundary',60,'pass'],['below excellent',89,'pass'],['excellent boundary',90,'excellent'],['maximum',100,'excellent']],
['Write the three intervals before writing conditions.', 'Test the highest overlapping threshold first.'],
'The first condition consumes 90 through 100. The second consumes the remaining values at least 60. Everything left is below 60. Each threshold has a fixture on both sides.')),
      ]},
      { key: 'iteration-boundaries', title: 'Iteration, termination, and boundaries', lessons: [
        lesson('short-circuit-guards', 'Short-circuit evaluation and safe guards',
`Logical operators evaluate only as much as needed to determine their result. With &&, a falsy left operand makes the entire expression falsy, so the right operand is skipped. With ||, a truthy left operand already determines the result, so the right operand is skipped. This is called short-circuit evaluation. It affects which expressions run, making order important when the second expression requires a precondition.

The example checks that a value is an array before reading its length as an array-specific condition. If the first check fails, the second expression is unnecessary. A guard clause makes this reasoning even more explicit by returning early for an invalid case. Both forms are useful, but a long chain of guarded side effects can obscure which operations actually occur. Prefer statements when each action deserves its own explanation.

JavaScript && and || return selected operand values, not necessarily true or false. The expression count || 10 substitutes 10 when count is zero because zero is falsy. Nullish coalescing, ??, substitutes only for null or undefined, so it preserves zero and an empty string. Choose the operator from the data contract: an absent value and a present value that happens to be falsy are different cases. Boolean expressions in an if condition are interpreted for truthiness, but the original returned value still matters if you store it.`,
`function hasItems(value) {
  return Array.isArray(value) && value.length > 0;
}
const requestedCount = 0;
const wrongDefault = requestedCount || 10; // 10
const preserved = requestedCount ?? 10;   // 0`,
'A default with || replaces every falsy value, including 0, false, and "". Use ?? when only null and undefined mean missing, and still validate the resulting value if required.',
'Retrieval practice: predict the values of 0 || 5, 0 ?? 5, null ?? 5, and "" || "fallback". Explain which operand is skipped in false && expensiveCheck() and why the function is not called.',
[
q('What does 0 ?? 10 return?', '0', ['10', 'true', 'null'], 'Zero is present and is not null or undefined, so nullish coalescing preserves it.'),
q('In false && run(), what happens to run?', 'It is not called.', ['It is called and must return false.', 'It runs after the expression completes.', 'It always throws.'], 'The falsy left side already determines &&, so evaluation skips the right side.'),
q('Why place Array.isArray(value) before value.length > 0 in a guard?', 'The second condition is evaluated only after the array precondition succeeds.', ['The ordering sorts the array.', 'The length property converts any value to an array.', '&& evaluates the right side first.'], 'Short-circuiting lets a preceding check establish the conditions needed by a later expression.'),
]),
        lesson('loop-state-traces', 'Loops as repeated state transitions',
`A loop repeats a state transition until a stopping condition fails. To reason about it, list the state before an iteration, check the condition, execute the body, and record the resulting state. A for loop packages initialization, condition, and update, but the underlying sequence is still precise. Initialization runs once. The condition runs before every attempted iteration. The update runs after each completed body unless control exits the loop.

The running-total example has two changing quantities: index and total. Before iteration index, total contains the sum of the earlier elements. The body adds the element at the current index; the update advances the index. After processing the final element, index equals the array length, so the strict less-than condition fails. The loop never reads the position at length because valid indexes stop one position earlier.

A trace is a reasoning tool, not merely a debugging ritual. It shows whether the body uses the old or new state and reveals accidentally skipped elements. Choose a tiny input whose values differ; an array of identical values can conceal an indexing mistake. Include an empty input in your mental model: the initial condition is already false, so the body never runs and total stays at its identity value, zero. That result follows naturally from the algorithm rather than requiring a special case.`,
`const values = [4, -1, 3];
let total = 0;
for (let index = 0; index < values.length; index += 1) {
  total += values[index];
}
// before body: (index,total) = (0,0), (1,4), (2,3)
// after loop: (index is out of scope, total = 6)`,
'A loop condition is checked before the body. For an empty array, index < values.length is false immediately; there is no first element to process.',
'Transfer practice: trace [2, 7] with columns for index, element, and total after the body. Predict the result for [] without adding a special branch. Explain why <= length would attempt one extra read.',
[
q('How many times does the body run for an array of length 3 with index starting at 0 and index < length?', '3', ['2', '4', 'It depends on the element values.'], 'The body runs for indexes 0, 1, and 2. At 3, the condition fails.'),
q('What is the initial total for summing an empty array?', '0', ['1', 'undefined', 'The first element'], 'Zero is the additive identity and the untouched accumulator when there are no iterations.'),
q('In a standard for loop, when does the update expression run?', 'After the body, before the next condition check.', ['Before initialization.', 'Only after the condition becomes false.', 'Before the first condition check.'], 'After initialization, the repeating cycle is condition, body, update, and then the next condition check.'),
], lab('Input is an array of integers. Return their numeric sum. The empty array sums to 0. Do not mutate the input.',
`function solve(values) { return values.length; }`,
`function solve(values) { let total = 0; for (let i = 0; i < values.length; i += 1) total += values[i]; return total; }`,
[['empty',[],0],['single',[7],7],['mixed',[4,-1,3],6],['all negative',[-2,-5],-7],['zero values',[0,0,0],0],['cancellation',[10,-10,5],5]],
['Initialize the accumulator with the additive identity.', 'Read indexes starting at zero and stopping before length.'],
'The accumulator begins at zero. Each iteration adds one element exactly once, preserving the sum of the processed prefix. The empty prefix already has the correct sum.')),
        lesson('half-open-ranges', 'Half-open ranges and off-by-one errors',
`A half-open range includes its start and excludes its end. The notation [start, end) describes this convention. It is useful because the number of integer positions is end - start when end is at least start. Adjacent ranges meet without overlap: [0, 3) and [3, 5) cover [0, 5). An empty range has equal endpoints, so there is no need to invent a special last position.

Array traversal naturally uses [0, length). An array with four elements has indexes zero through three, and the stopping boundary is four. Confusing the last valid index with the stopping boundary produces many off-by-one errors. The worked example visits positions two, three, and four; it does not visit five. Writing the expected positions first can be easier than deciding immediately whether a condition needs < or <=.

When translating inclusive requirements, convert them deliberately. The integers from two through five inclusive can be represented as [2, 6). That conversion adds one to the upper endpoint, so it should only be used where the domain permits that operation. For the small integer ranges in this course, the conversion is straightforward. A good range contract also says what happens when start exceeds end. This lesson chooses an empty result rather than silently counting downward; a descending range would be a separate behavior with a different progress rule.`,
`function positions(start, end) {
  const result = [];
  for (let i = start; i < end; i += 1) result.push(i);
  return result;
}
// positions(2, 5) -> [2, 3, 4]
// positions(3, 3) -> []`,
'“Last valid index” and “exclusive end” differ by one for a nonempty array. For an empty array there is no valid last index, which is another reason to reason with boundaries.',
'Retrieval practice: write all integers in [-2, 2). Split that range at zero and verify that no number is duplicated. Explain why the equal-endpoint case executes zero loop iterations.',
[
q('Which values belong to [2, 5)?', '2, 3, 4', ['2, 3, 4, 5', '3, 4, 5', '3, 4'], 'A half-open range includes the start, two, and excludes the end, five, leaving exactly these three integers.'),
q('How many positions are in [4, 9)?', '5', ['4', '6', '9'], 'For an ordered integer range, the count is end - start, or 9 - 4.'),
q('Which loop visits every valid index of an array exactly once?', 'Start at 0 and continue while i < array.length.', ['Start at 1 and continue while i <= array.length.', 'Start at 0 and continue while i <= array.length.', 'Start at 1 and continue while i < array.length.'], 'Valid indexes form [0, length). The alternatives skip index zero, include an invalid endpoint, or both.'),
], lab('Input is {start, end}, both integers between -100 and 100. Return the integers in the half-open range [start, end) in ascending order. If start >= end, return [].',
`function solve(input) { return [input.start, input.end]; }`,
`function solve(input) { const result = []; for (let n = input.start; n < input.end; n += 1) result.push(n); return result; }`,
[['ordinary',{start:2,end:5},[2,3,4]],['equal',{start:3,end:3},[]],['reversed',{start:5,end:2},[]],['cross zero',{start:-2,end:2},[-2,-1,0,1]],['single',{start:7,end:8},[7]],['negative',{start:-4,end:-2},[-4,-3]]],
['The exclusive end never belongs in the output.', 'The same loop condition can handle equal and reversed endpoints.'],
'Start at the inclusive boundary and append each current integer while it is below the end. Increasing by one makes progress. Equal or reversed boundaries fail the condition before any append.')),
        lesson('termination-progress', 'Proving that a loop makes progress',
`A loop needs more than a condition that looks reasonable: it needs a reason that repeated execution eventually makes the condition false. Identify a progress measure that moves toward a bound. In a countdown, remaining work is a nonnegative integer and decreases each iteration. In an index traversal, the distance from index to length decreases. This reasoning is a small termination argument.

The example repeatedly removes up to three tasks. Because remaining starts as a nonnegative integer and each iteration reduces it by at least one whenever it is positive, the loop terminates. Math.max keeps the model from becoming negative. The number of batches is a separate piece of state that increases exactly once per removal. A trace with seven tasks gives remaining values seven, four, one, zero and a final batch count of three.

Look for branches that bypass the update. A continue statement returns control to the next iteration; in a while loop, it can skip a manual decrement and create an infinite loop for one input class. Also inspect updates that move in the wrong direction or leave the condition unchanged. A condition such as value !== 0 is only safe when the update is guaranteed to reach exactly zero. If it jumps from one to negative one, the condition can remain true indefinitely. State the permitted inputs before attempting a termination proof.`,
`function countBatches(taskCount) {
  let remaining = taskCount;
  let batches = 0;
  while (remaining > 0) {
    remaining = Math.max(0, remaining - 3);
    batches += 1;
  }
  return batches;
}
// 7 -> remaining 7, 4, 1, 0 -> 3 batches`,
'An update somewhere in the loop is insufficient. Every path that continues looping must make progress, or a particular branch can repeat forever.',
'Transfer practice: explain why subtracting two under while (n !== 0) fails for a positive odd n. Repair the condition for a rule that should stop at or below zero, and identify the decreasing progress measure.',
[
q('Which progress measure supports the batch loop termination argument?', 'The nonnegative remaining task count decreases whenever the loop runs.', ['The source code contains a while keyword.', 'The batches variable starts at zero.', 'Math.max always returns a boolean.'], 'A nonnegative integer measure that strictly decreases on every iteration must eventually reach zero, preventing indefinite repetition.'),
q('Why can while (n !== 0) with n -= 2 fail for n = 3?', 'The sequence passes zero without ever equaling it.', ['The first subtraction throws.', 'Odd numbers cannot be loop conditions.', '!== changes n automatically.'], 'The values become 3, 1, -1, -3, and so on. Exact equality is never reached.'),
q('What risk does continue create in a while loop with a decrement at the bottom?', 'It can skip the decrement and repeat the same state.', ['It always terminates the loop.', 'It resets all bindings.', 'It runs the decrement twice.'], 'continue skips the rest of the current body. A manual progress step below it will not execute.'),
]),
        lesson('control-flow-contracts', 'From a requirement to an executable contract',
`Before choosing a loop or a branch, write down what the function promises. An input contract describes the values callers may supply. An output contract describes the result for every allowed case. A side-effect contract says whether the function changes outside state. These statements turn vague words such as “find the first match” into decisions about order, equality, missing results, and mutation.

The example finds the first strictly positive number in an array of numbers. First means the smallest index, positive means greater than zero, and absence is represented by null. The loop returns immediately when the condition succeeds. A return exits the entire function, while break would only leave the loop and require a later return. Because zero is not positive, it does not satisfy the condition. Negative numbers are skipped without changing the array.

Once the contract is explicit, derive cases before implementation: empty input, no match, a match at the beginning, a match at the end, and multiple matches. These cases test separate obligations. Several middle-of-the-array examples do not replace a missing empty case. Tracing the contract also helps avoid accidental requirements: if sorting is unnecessary and would change which match is first, do not sort. The simplest implementation often appears after the meaning is precise. A short function can still have a rich contract, and knowing that contract is what makes reuse safe.`,
`function firstPositive(values) {
  for (const value of values) {
    if (value > 0) return value;
  }
  return null;
}
// [-3, 0, 5, 2] -> 5
// [-3, 0] -> null`,
'Returning zero for “not found” would be ambiguous if zero were a valid result in a different search. Choose an absence representation that is outside the successful result domain.',
'Retrieval practice: change the requirement from first positive value to first positive index. State how the output and missing-result contract should change. Explain why sorting before searching would violate the original meaning of first.',
[
q('For [-2, 0, 4, 1], what is the first strictly positive value?', '4', ['0', '1', '-2'], 'Strict positivity excludes zero. First refers to original traversal order, not smallest magnitude.'),
q('What does return inside a loop do?', 'It exits the containing function with a result.', ['It only skips the current iteration.', 'It only exits the loop.', 'It restarts the function.'], 'return exits the function. continue skips an iteration, and break exits the loop.'),
q('Which case specifically checks the absence contract?', 'An array containing only negative numbers and zero.', ['An array with one positive at the front.', 'An array with two positives.', 'An array with a positive at the end.'], 'A no-match input checks whether the function produces the specified absence representation.'),
]),
      ]},
    ],
  },
  {
    key: 'foundations-functions-state', title: 'Programming Foundations: Functions, Scope, and State',
    description: 'Design function contracts, trace scope and closures, isolate state changes, and reason about recursion.',
    language: 'javascript', difficulty: 'BEGINNER',
    topicTags: ['fundamentals-deep-dive', 'functions', 'scope', 'state'],
    outcomes: ['Separate parameters, local bindings, returned values, and observable effects.', 'Explain lexical scope and how closures preserve access to bindings.', 'Model state transitions as pure functions and prove recursive progress.'], prerequisites: [],
    modules: [
      { key: 'function-boundaries', title: 'Function boundaries and composition', lessons: [
        lesson('function-input-output', 'Functions as explicit input-output contracts',
`A function packages a computation behind a name. Its callers should understand what inputs it accepts and what result it returns without tracing every line of its body. Parameters are local names for the supplied arguments. A return statement supplies the result of a call. Calling a function and defining a function are different operations: the definition describes work; a call performs that work for particular inputs.

Consider a clamp operation that keeps a number within an inclusive interval. Its contract accepts a finite number, a lower bound, and an upper bound with lower <= upper. It returns the lower bound when the number is below the interval, the upper bound when it is above, and the original number otherwise. This description resolves the exact-boundary cases before code is written. It also states which malformed inputs the implementation does not need to handle in this exercise.

Good contracts specify meaning rather than implementation. A caller cares that clamping 12 to [0, 10] returns 10, not whether the function uses Math.min or conditional statements. This freedom allows an implementation to change without disrupting callers. At the same time, a contract should not promise more than the code provides. If a function assumes ordered bounds, either validate them at a trusted boundary or make that precondition explicit. Silent guessing about swapped bounds is a different behavior, not an automatic improvement.`,
`function clamp(value, lower, upper) {
  if (value < lower) return lower;
  if (value > upper) return upper;
  return value;
}
const position = clamp(12, 0, 10); // 10`,
'A parameter name is not a required caller variable name. clamp(currentPosition, minimum, maximum) passes values; the function receives them through its own local parameter bindings.',
'Retrieval practice: specify the result for a value equal to each bound and for equal bounds. Explain the difference between an input precondition and an output promise using the ordered-bounds requirement.',
[
q('Which statement is a precondition for this clamp contract?', 'The lower bound is at most the upper bound.', ['The result always equals the lower bound.', 'The implementation must use two if statements.', 'The caller must name its variable value.'], 'A precondition restricts accepted inputs. Return guarantees and implementation choices serve different roles in a contract.'),
q('What should clamp(5, 5, 5) return?', '5', ['0', 'null', 'It must throw because bounds are equal.'], 'Equal bounds are allowed by lower <= upper, and their interval contains exactly one numeric value.'),
q('Why describe the result independently from the chosen algorithm?', 'Callers can rely on stable behavior while the implementation changes.', ['It removes the need for any tests.', 'It makes parameters global.', 'It guarantees all inputs are valid.'], 'A behavioral contract separates a caller’s expectations from internal mechanics without removing validation or testing obligations.'),
], lab('Input is {value, lower, upper}, containing finite numbers with lower <= upper. Return value clamped to the inclusive interval [lower, upper].',
`function solve(input) { return input.value; }`,
`function solve(input) { if (input.value < input.lower) return input.lower; if (input.value > input.upper) return input.upper; return input.value; }`,
[['inside',{value:4,lower:0,upper:10},4],['below',{value:-2,lower:0,upper:10},0],['above',{value:12,lower:0,upper:10},10],['lower boundary',{value:0,lower:0,upper:10},0],['equal bounds',{value:7,lower:3,upper:3},3],['negative interval',{value:-5,lower:-8,upper:-2},-5]],
['Divide accepted inputs into below, inside, and above the interval.', 'Inclusive boundaries preserve the supplied value.'],
'Return the lower bound only for a strict undershoot, the upper bound only for a strict overshoot, and the original value otherwise. Equal bounds work without a special case.')),
        lesson('parameters-local-bindings', 'Parameters, arguments, and local rebinding',
`Arguments are the values supplied at a call site, while parameters are the local bindings introduced by the function definition. When a function receives a primitive number, reassigning its parameter does not reassign the caller's variable. The parameter and the caller's binding are distinct names. This distinction explains why a function that calculates a new number must return it if the caller is expected to use the result.

The example increments a local parameter and returns the new value. The caller keeps original unchanged and stores the returned number in updated. If it called increment(original) without assigning or otherwise using the result, the calculation would still occur but the caller's original binding would remain the same. Console output is also separate from returning: logging a value displays it, while returning makes it available to the surrounding expression.

Objects require one extra distinction. The argument value can refer to an object, and both the caller and parameter can refer to that same object. Rebinding the parameter to a different object still does not rebind the caller's variable. Mutating a property through the shared reference, however, changes the shared object. Avoid the misleading phrase “everything is passed by reference.” JavaScript passes values; an object reference is one kind of value. Drawing separate boxes for bindings and a shared box for the object makes the observable behavior much easier to predict.`,
`function increment(amount) {
  amount = amount + 1;
  return amount;
}
const original = 4;
const updated = increment(original);
// original is 4; updated is 5`,
'Returning and logging serve different audiences. console.log shows information to a person; return supplies a value to the caller. A function with no executed value-returning statement produces undefined.',
'Transfer practice: draw a caller binding and a separate parameter binding for a number. Then draw two bindings pointing to one object. Predict the difference between assigning the parameter a new object and updating a property on the shared object.',
[
q('After increment(original), why does original remain 4?', 'Reassigning the local parameter does not reassign the caller’s binding.', ['Functions cannot calculate new numbers.', 'return restores all previous values.', 'const makes every passed argument immutable.'], 'The parameter is a separate local binding initialized from the argument value at the time of the call.'),
q('What does a function call return if no value-returning statement executes?', 'undefined', ['The last logged value.', 'The first argument.', 'An empty object.'], 'JavaScript does not automatically return the last expression or the value passed to console.log.'),
q('Why can property mutation inside a function affect a caller’s object?', 'Both bindings may hold references to the same object.', ['Parameter reassignment changes the caller’s variable.', 'Objects are copied deeply for every call.', 'All function bindings are global.'], 'Sharing the object reference permits shared-object mutation even though the caller and parameter bindings remain distinct.'),
]),
        lesson('return-paths', 'Return paths and guard clauses',
`A function can have several routes through its body, and each route must satisfy the output contract. A common defect is returning the right type in the obvious branch while falling through without a return in another branch. Trace every accepted input category, including absence and boundary cases. JavaScript allows mixed return types, but that flexibility does not make an accidental undefined useful to callers.

Guard clauses handle a special case early and leave the main computation easier to read. In the example, an empty text receives an explicit absence result before the first character is read. The remaining lines can rely on the fact that the string is nonempty. A guard is most valuable when it establishes a concrete fact for the code below it. It should not become a pile of unrelated checks whose failures are indistinguishable to callers.

An early return exits the entire current function. Statements after that return on the same path do not run. This is different from returning from a callback passed into another function: a callback has its own function boundary. When tracing nested calls, label which function each return belongs to. A return inside a forEach callback does not return from the outer function. If you want a search to stop as soon as it finds a value, an ordinary loop with an outer return often expresses that control flow more directly.`,
`function firstCharacter(text) {
  if (text.length === 0) return null;
  return text[0];
}
// firstCharacter('cat') -> 'c'
// firstCharacter('') -> null`,
'A return belongs to the function containing it, including when that function is a callback. Indentation inside another function does not merge the two return boundaries.',
'Retrieval practice: draw the two paths through firstCharacter and label the returned type on each. Explain what callers would observe if the empty-string guard used return with no value instead of return null.',
[
q('What fact holds after the empty-string guard has been passed?', 'The text has at least one character.', ['The text must contain only letters.', 'The result has already been returned.', 'The text has been changed.'], 'Failing the empty condition establishes nonemptiness, but it says nothing about character classes or mutation.'),
q('What does return inside a forEach callback exit?', 'That callback invocation.', ['The function that originally called forEach.', 'Every currently running function.', 'The JavaScript process.'], 'Each callback is its own function boundary; its return does not exit the surrounding caller.'),
q('Why check every path through a function?', 'An unhandled path may return undefined and violate the promised result.', ['Every path must run on every call.', 'JavaScript requires exactly one return.', 'Guard clauses eliminate all invalid inputs automatically.'], 'Only the chosen path executes, and each permitted path must produce the output behavior the contract promises.'),
]),
        lesson('decomposition-composition', 'Decomposing and composing computations',
`Decomposition splits a problem into operations with clear responsibilities. Composition connects their outputs and inputs into a larger computation. The aim is not to create the greatest possible number of functions. A useful boundary gives a piece of reasoning a name, reduces repeated work, or isolates a policy that might change independently. Tiny helpers with vague names can add navigation without adding understanding.

The duration example separates converting hours into minutes from converting a complete duration into seconds. The intermediate value has a clear unit, which prevents a common mistake of adding hours directly to seconds. For a compact exercise, the final expression can be written in one function; the decomposition is valuable because it exposes the units and the steps, not because multiple calls are inherently better.

Compose functions only when their contracts fit. If one helper returns a formatted string such as "90 minutes" while the next expects a number, connecting them directly violates that boundary. Keep data transformation separate from presentation so numeric results can be reused. The caller should decide whether the result is displayed as a label, saved, or used in another calculation. Work from a concrete example: one hour, two minutes, and three seconds should become 3723 seconds. That example makes each conversion factor visible and gives you an independent check on the implementation. Include all-zero and single-component cases to identify mistakes that combined inputs might conceal.`,
`function hoursToMinutes(hours) { return hours * 60; }
function durationToSeconds(hours, minutes, seconds) {
  const totalMinutes = hoursToMinutes(hours) + minutes;
  return totalMinutes * 60 + seconds;
}
// durationToSeconds(1, 2, 3) -> 3723`,
'Formatting is a separate responsibility from arithmetic. Returning "3723 seconds" from a numeric conversion makes later addition ambiguous and can trigger string concatenation.',
'Transfer practice: label every intermediate value with its unit. Explain why (hours * 60 + minutes) * 60 is valid but hours + minutes * 60 is not a total number of seconds.',
[
q('Which numeric expression converts hours, minutes, and seconds to total seconds?', '(hours * 60 + minutes) * 60 + seconds', ['hours + minutes + seconds', 'hours * 60 + minutes + seconds', '(hours + minutes + seconds) * 60'], 'Hours require two factors of sixty, minutes require one, and seconds already have the target unit.'),
q('What must be true when composing two helpers?', 'The first helper’s output must satisfy the second helper’s input contract.', ['Both helpers must have the same name.', 'Both helpers must return strings.', 'The second helper must mutate the first result.'], 'Composition relies on compatible boundaries, including types, units, allowed ranges, and absence behavior between helpers.'),
q('When is extracting a helper especially useful?', 'When it names a coherent rule that callers can understand and reuse.', ['Whenever it increases the function count.', 'Only when it contains a loop.', 'Only when it writes to a global variable.'], 'A meaningful responsibility justifies a boundary; the number of lines or functions alone does not.'),
], lab('Input is {hours, minutes, seconds}, containing nonnegative integers. Return the numeric total number of seconds. Components may exceed 59; do not format a string.',
`function solve(input) { return input.hours + input.minutes + input.seconds; }`,
`function solve(input) { return (input.hours * 60 + input.minutes) * 60 + input.seconds; }`,
[['zero',{hours:0,minutes:0,seconds:0},0],['mixed',{hours:1,minutes:2,seconds:3},3723],['hours only',{hours:2,minutes:0,seconds:0},7200],['minutes only',{hours:0,minutes:90,seconds:0},5400],['seconds only',{hours:0,minutes:0,seconds:75},75],['all components',{hours:3,minutes:15,seconds:9},11709]],
['Convert hours to minutes before combining them.', 'Only add quantities after they share the same unit.'],
'Multiply hours by sixty and add minutes. Convert the resulting total minutes to seconds, then add the already measured seconds. The contract allows overflowing components, so no normalization branch is needed.')),
        lesson('lexical-scope', 'Lexical scope and name lookup',
`Scope determines where a binding can be accessed. JavaScript uses lexical scope for ordinary variable lookup: the location of a function's definition determines which surrounding bindings it can access. The location from which that function is later called does not rewrite its environment. When reading a name, look in the current scope first, then work outward through enclosing scopes until the binding is found.

The example defines readLabel beside the outer label binding. Calling readLabel from inside another function with its own label parameter still reads the outer label. The caller's parameter is not lexically surrounding the definition. This distinction is easiest to see by drawing nested regions around the source code, rather than following the current call stack upward and assuming all callers' variables are available.

let and const also have block scope. A binding declared inside an if block cannot be used outside that block merely because the branch executed. Shadowing occurs when an inner scope declares a name already used outside. It is legal, but readers must identify which binding each occurrence denotes. Prefer distinct names when two meanings need to be compared at the same time. Accessing a lexical binding before its initialization causes an error; declarations do not give you a safe initialized value throughout the entire block. Scope answers where a binding belongs, while execution order answers whether it has been initialized at the moment of access.`,
`const label = 'outer';
function readLabel() { return label; }
function caller(label) {
  return readLabel();
}
// caller('inner') -> 'outer'`,
'The caller’s local names do not become the callee’s local names. Use parameters to pass information deliberately; relying on call-stack proximity misunderstands lexical scope.',
'Retrieval practice: mark the lexical parent of readLabel in the example. Move its definition inside caller on paper and predict the new result. Explain why moving a definition changes the binding that lookup reaches.',
[
q('What does caller("inner") return in the example?', '"outer"', ['"inner"', 'undefined', 'An array containing both labels.'], 'readLabel was defined in the outer environment and resolves label there, regardless of its caller.'),
q('What is shadowing?', 'An inner scope declares a binding with the same name as an outer binding.', ['A function deletes an outer binding.', 'Two different names always hold the same object.', 'A return statement hides a function definition.'], 'Shadowing changes which binding lookup finds in an inner region without deleting the outer binding.'),
q('Can a let binding declared only inside an if block be accessed outside that block?', 'No, its scope is the block where it was declared.', ['Yes, whenever the branch executed.', 'Yes, if the value is a number.', 'Only if the condition was false.'], 'Block scope is determined by source structure, not by whether a branch happened to execute.'),
]),
      ]},
      { key: 'state-and-reuse', title: 'Closures, state, and predictable behavior', lessons: [
        lesson('closures-binding-lifetime', 'Closures and the lifetime of a binding',
`A closure is a function together with access to the lexical environment in which it was created. A function can keep using an outer local binding after the outer function has returned. The binding remains available because the returned function still needs it. This makes closures useful for configured functions and private state, but it also means repeated calls can depend on previous calls.

The counter factory creates a new count binding on each invocation. The returned function reads and updates that particular binding. Two counters created by separate factory calls do not share their count just because the source code has the same variable name. In contrast, two variables referring to the same returned counter function do share its captured state. Distinguish a new factory invocation from another reference to an existing closure.

A closure captures access to a binding, not a frozen screenshot of a primitive's current value. If the captured binding changes, later calls observe its current value. This is useful for a counter and surprising when someone expects a historical snapshot. To capture a stable configuration, use a binding you do not reassign or deliberately copy the required primitive value. The lifetime of the environment follows reachable functions, not just the time spent executing the factory. When debugging, record which factory call produced a function and which calls have already modified its state.`,
`function makeCounter() {
  let count = 0;
  return function next() { count += 1; return count; };
}
const a = makeCounter();
const b = makeCounter();
// a() -> 1, a() -> 2, b() -> 1`,
'Calling a factory again creates a fresh environment. Assigning const alias = a does not create a new environment; alias and a call the same closure and share its state.',
'Transfer practice: predict a(), alias(), and b() after setting alias = a. Draw one count box for each factory invocation. Explain how a configured multiplier closure could remain predictable without changing captured state.',
[
q('Why does b() return 1 after a() has returned 1 and 2?', 'Each makeCounter call created a separate count binding.', ['Every call resets all counters globally.', 'b automatically copies a’s last result.', 'Closures cannot preserve numbers.'], 'The two returned functions retain different environments created by distinct executions of the counter factory.'),
q('If alias = a, what state does alias use?', 'The same captured state used by a.', ['A new count starting at zero.', 'The state used by b.', 'No state because aliases cannot close over bindings.'], 'Copying a function reference does not execute the factory again or duplicate its retained environment.'),
q('What does a closure retain access to?', 'Bindings from its lexical environment.', ['Only a screenshot of values from the last call.', 'All local variables of every caller.', 'Only globally declared constants.'], 'Closures preserve lexical access, and later reads can observe updated values of those retained bindings.'),
]),
        lesson('pure-functions-effects', 'Pure computations and observable effects',
`A pure function produces the same result for the same inputs and does not change observable state outside itself. Arithmetic helpers and transformations can often be written this way. A function that reads the current time, consumes randomness, changes a shared object, or writes to an external system has additional influences or effects. Those operations may be necessary, but keeping them at clear boundaries makes the rest of the program easier to reason about.

The worked example computes a discounted price from an explicit price and discount. It does not fetch a discount from a mutable global setting. That explicit dependency means the result can be explained using only the call. If a policy changes, callers pass a different discount; tests can supply exact values without configuring hidden state. Purity is therefore about the relationship between inputs, outputs, and effects, not about avoiding all local variables.

Local mutation can be compatible with a pure interface. Building a new local result object and filling it before returning does not affect a caller's existing objects. Mutating an object supplied by the caller does. Similarly, a function returning a freshly created object can be pure even though repeated calls produce different object identities, provided the returned data is equivalent under the intended observation. Be precise about what callers can observe. Separating calculation from effects also makes a failure easier to reproduce because a calculation can be replayed with recorded inputs.`,
`function discountedPrice(price, discountFraction) {
  const multiplier = 1 - discountFraction;
  return price * multiplier;
}
// discountedPrice(80, 0.25) -> 60
// The discount is an input, not a hidden global setting.`,
'Pure does not mean “contains no assignments.” Updating a private accumulator is different from mutating caller-owned data or reading an unlisted changing dependency.',
'Retrieval practice: identify the hidden inputs of a function that reads Date.now() and a global tax rate. Redesign its signature so the calculation can be replayed exactly with recorded values.',
[
q('Which change makes a calculation easier to replay deterministically?', 'Pass the current time as an explicit input instead of reading it internally.', ['Read a different global clock.', 'Log the result without returning it.', 'Use randomness to vary test inputs inside the function.'], 'Explicit inputs allow a test or caller to reproduce the same conditions without depending on changing external state.'),
q('Can a pure function use a local accumulator?', 'Yes, if that local mutation has no externally observable side effect.', ['No, every assignment makes a function impure.', 'Only if the accumulator is global.', 'Only if the function returns undefined.'], 'Purity concerns observable dependencies and effects, not whether implementation-local bindings change during a call.'),
q('Why is reading a mutable global discount a hidden dependency?', 'The same explicit arguments can produce different results when the global changes.', ['Global values always have the wrong type.', 'Reading a global necessarily deletes it.', 'Discounts cannot be represented as parameters.'], 'The function’s result depends on state not listed in its arguments, making the apparent contract incomplete.'),
]),
        lesson('pure-state-transitions', 'Modeling state changes without mutation',
`A state transition takes a current state and an event, then calculates the next state. This model is useful even when a real application must eventually save the result. Separating the calculation from saving lets you test the rule without a database, interface, or clock. The transition can be a pure function: its result describes the proposed next state while the caller decides when and where to store it.

The inventory example accepts a nonnegative stock count and an integer change. Positive changes add stock, negative changes request removal, and a request that would make stock negative is rejected. The result includes both the next stock and whether the operation was accepted. On rejection, the original stock is retained. That choice is part of the business rule; clamping to zero would silently accept a different quantity and therefore implement a different rule.

For object-shaped state, return a new object instead of modifying the supplied state. The example preserves a label while replacing stock. A spread copy is shallow, so nested objects would still need deliberate handling if they changed. Pure transitions do not by themselves solve concurrent updates in a persistent system, but they make the local decision precise. Start by testing a transition in isolation, then test a sequence by feeding each result into the next call. Sequence tests reveal whether accepted and rejected events leave the correct state for later operations.`,
`function applyChange(state, change) {
  const proposed = state.stock + change;
  if (proposed < 0) return { ...state, accepted: false };
  return { ...state, stock: proposed, accepted: true };
}
// ({ label: 'pens', stock: 3 }, -4)
// -> { label: 'pens', stock: 3, accepted: false }`,
'Rejecting an impossible removal differs from clamping the stock to zero. The former preserves the whole request as unperformed; the latter partially applies it without stating that policy.',
'Transfer practice: trace stock 5 through changes -2, -8, and +1 under the rejection rule. Explain why the rejected event must leave 3 available for the final event to produce 4.',
[
q('Starting with stock 3, what should a change of -4 produce under the stated rule?', 'Stock 3 with accepted false.', ['Stock 0 with accepted true.', 'Stock -1 with accepted true.', 'Stock 4 with accepted false.'], 'The rule rejects the entire removal when the proposed stock is negative and preserves the previous count.'),
q('Why return a new state object?', 'The caller can inspect the transition without losing or mutating the original state.', ['A new object guarantees database concurrency safety.', 'JavaScript forbids changing object properties.', 'Object identity is the only meaningful result.'], 'Keeping the original state enables comparison and deterministic testing, though persistence and concurrency still require separate design.'),
q('How can a sequence of transitions be tested?', 'Use each returned next state as the current state for the next event.', ['Always restart from the first state.', 'Ignore rejected events without checking their result.', 'Mutate all fixtures before calling the function.'], 'Feeding results forward exercises the actual state progression, including the effect of preserving state on rejection.'),
], lab('Input is {stock, change}, with nonnegative integer stock and integer change. If stock + change is negative, return {stock: originalStock, accepted: false}; otherwise return {stock: stock + change, accepted: true}. Do not mutate input.',
`function solve(input) { return { stock: Math.max(0, input.stock + input.change), accepted: true }; }`,
`function solve(input) { const next = input.stock + input.change; return next < 0 ? {stock: input.stock, accepted: false} : {stock: next, accepted: true}; }`,
[['add',{stock:3,change:4},{stock:7,accepted:true}],['remove',{stock:5,change:-2},{stock:3,accepted:true}],['exact depletion',{stock:5,change:-5},{stock:0,accepted:true}],['reject',{stock:3,change:-4},{stock:3,accepted:false}],['zero change',{stock:0,change:0},{stock:0,accepted:true}],['empty reject',{stock:0,change:-1},{stock:0,accepted:false}]],
['Compute the proposed stock before choosing a result.', 'A rejected transition returns the original count, not a clamped count.'],
'Calculate next once. A strict negative result selects the rejection object. Zero is valid and accepted. Constructing either result object leaves the supplied input intact.')),
        lesson('recursive-decomposition', 'Recursion, base cases, and shrinking inputs',
`A recursive function solves a problem by calling itself on a smaller instance of the same problem. Three questions organize the reasoning: what case can be answered directly, how does the recursive call become smaller, and how is that smaller answer combined into the current answer? A base case without guaranteed progress is insufficient, just as a loop condition without progress can run forever.

The digit-sum example uses a nonnegative integer. Zero is a direct base case with sum zero. For a positive integer, n % 10 gives the last digit and Math.floor(n / 10) removes that digit. The recursive result sums the remaining digits, and the current call adds the removed digit. For 204, the nested problem is 20, then 2, then 0. Unwinding returns zero, two, two, and finally six. The zero digit still participates correctly by contributing zero.

Each call has its own parameters and local state. Returning from the smallest call does not instantly finish all callers; each waiting caller still performs its addition. This is why drawing the call stack helps distinguish descent from unwinding. Recursion also consumes stack space in ordinary JavaScript execution, so deeply recursive inputs can fail even when the mathematical process terminates. The lab restricts numbers to a small safe domain. An iterative implementation is also valid for the same contract; choose the form that makes the structure easiest to reason about.`,
`function digitSum(n) {
  if (n === 0) return 0;
  const last = n % 10;
  const rest = Math.floor(n / 10);
  return last + digitSum(rest);
}
// digitSum(204) = 4 + (0 + (2 + 0)) = 6`,
'The recursive call must receive the smaller input. Calling digitSum(n) again inside digitSum(n) repeats the same problem and never reaches the base case for positive n.',
'Retrieval practice: draw descent and unwinding for 501. Identify the progress measure and explain why integer truncation matters. Compare how a loop would store the partial sum instead of keeping pending additions on the stack.',
[
q('What makes the digit-sum recursive call smaller for positive integers?', 'Math.floor(n / 10) removes the last decimal digit.', ['n % 10 always equals zero.', 'Adding last reduces n.', 'The return keyword automatically decreases parameters.'], 'Integer division by ten reduces every positive integer toward zero and therefore reaches the direct base case.'),
q('What remains for a caller after its recursive call returns?', 'It adds its own last digit to the returned smaller result.', ['It restarts all previous calls.', 'It discards its own last digit.', 'It must return zero.'], 'Each waiting call keeps its own local digit and combines it during the unwinding phase.'),
q('Why can mathematically terminating recursion still fail for very deep inputs?', 'The runtime call stack has finite capacity.', ['Base cases disable return values.', 'Recursive calls cannot have local variables.', 'Termination proofs require global variables.'], 'Termination describes eventual progress, while resource limits can stop execution before that eventual result is reached.'),
], lab('Input is an integer n from 0 through 999999999. Return the sum of its decimal digits as a number. Zero has digit sum 0. A recursive or iterative solution is acceptable.',
`function solve(n) { return n % 10; }`,
`function solve(n) { if (n === 0) return 0; return (n % 10) + solve(Math.floor(n / 10)); }`,
[['zero',0,0],['single',7,7],['internal zero',204,6],['trailing zeros',9000,9],['repeated digits',999,27],['mixed digits',123456789,45]],
['Separate the last digit using remainder by ten.', 'Remove that digit with Math.floor(n / 10) and combine the smaller result.'],
'Zero supplies the base case. Each positive call contributes its final digit and recurses on the remaining prefix. The input bound keeps the recursion depth small and integer arithmetic exact.')),
        lesson('absence-error-results', 'Representing absence and failure deliberately',
`A function can fail to find a value without encountering a programming error. Searching a collection may legitimately find no match; parsing user input may discover invalid text. A contract should distinguish expected absence, rejected input, and unexpected failures. Otherwise callers may confuse a valid zero with failure or allow an undefined value to travel far from its source.

One approach is a tagged result object. The example returns {ok: true, value} for success and {ok: false, reason} for rejected input. The ok field tells callers which other field has meaning. This keeps a valid value of zero distinct from failure and provides a useful explanation. It also makes every branch explicit enough to test. The representation is a convention, so every caller must follow it consistently.

Exceptions are another mechanism and are useful when an operation cannot fulfill its contract and normal local handling is inappropriate. Throwing transfers control to a matching handler; it does not return an ordinary value. Do not catch every exception and replace it with null simply to keep the program moving. That can hide a programming defect as a normal missing result. Choose a result form based on what callers are expected to do. A predictable validation rejection often fits a tagged value, while an unexpected invariant violation should remain visible. The essential skill is preserving distinctions that matter, rather than memorizing one universal error-handling style.`,
`function parseWhole(text) {
  if (text.trim() === '') return { ok: false, reason: 'blank' };
  const value = Number(text);
  if (!Number.isInteger(value)) return { ok: false, reason: 'not-whole' };
  return { ok: true, value };
}
// parseWhole('0') -> { ok: true, value: 0 }`,
'A truthiness check on result.value would reject the valid result zero. Check the explicit success tag before reading the successful value or the failure reason.',
'Transfer practice: design a result contract for finding a username that may not exist. State whether absence is expected and what callers should display. Explain why returning an empty string may be ambiguous if empty names are allowed.',
[
q('Why include an ok tag in a result object?', 'It identifies whether the value or the failure reason is meaningful.', ['It makes all possible exceptions disappear.', 'It converts every result to a boolean.', 'It guarantees the input was nonempty before the call.'], 'The tag preserves the distinction between success and rejection, allowing callers to interpret the remaining fields correctly.'),
q('Why is if (result.value) unsuitable for detecting successful parsing of zero?', 'Zero is falsy even when it is a valid parsed value.', ['Zero cannot be represented by Number.', 'Objects cannot contain zero.', 'The condition always throws for numbers.'], 'Truthiness describes boolean coercion, not the domain-specific success or failure of a parsing operation.'),
q('What is the risk of catching every exception and returning null?', 'Unexpected defects may become indistinguishable from normal absence.', ['null automatically rethrows every exception.', 'The original function becomes mathematically pure.', 'Every caller receives the original error message.'], 'Collapsing all failures into one absence value can hide diagnostic information and allow broken assumptions to persist.'),
]),
      ]},
    ],
  },
  {
    key: 'foundations-data-transformations', title: 'Programming Foundations: Arrays, Objects, and Transformations',
    description: 'Choose data shapes deliberately and build transformations whose order, ownership, and empty cases are explicit.',
    language: 'javascript', difficulty: 'BEGINNER',
    topicTags: ['fundamentals-deep-dive', 'arrays', 'objects', 'data-transformations'],
    outcomes: ['Distinguish ordered sequences, records, and keyed lookups.', 'Transform and aggregate data without mutating caller-owned structures.', 'Specify ordering, missing values, and identity rules for composed data operations.'], prerequisites: [],
    modules: [
      { key: 'data-shapes', title: 'Data shapes and ownership', lessons: [
        lesson('ordered-sequences', 'Arrays as ordered sequences',
`An array represents a sequence: each position has an index, and order is part of the data. The value at index zero is the first value, and an array of length n has ordinary element positions zero through n - 1. A value can occur more than once at different positions. Replacing a sequence with a set would remove that multiplicity and therefore change its meaning.

The example uses three readings in time order. Accessing readings[1] selects the middle observation, not the observation whose value equals one. Updating that position replaces one reading without changing the array's length. Appending with push adds a new final element and increases the length. These operations have different effects, so a function's contract should state whether it preserves order, preserves length, or changes either.

For this course, arrays are dense: every position from zero up to length has an element. JavaScript also permits holes and assignments beyond the current end, but those complicate iteration and are unnecessary for the contracts here. Reading an out-of-range index normally yields undefined, which can silently enter later arithmetic. Keep the valid index range explicit instead of assuming a failed read throws. When a task says “first,” “next,” or “previous,” ask which order defines those relationships. Stored order, numeric sort order, and chronological order are not automatically the same, even when a small example happens to align them.`,
`const readings = [12, 9, 14];
const middle = readings[1]; // 9
readings[1] = 10;
readings.push(8);
// readings -> [12, 10, 14, 8]
// readings[4] -> undefined`,
'An index is a position, not a value or a human counting label. The second element is at index one, and reading at length is already outside the ordinary valid range.',
'Retrieval practice: write the indexes beside [6, 6, 2] and explain why the two sixes are distinct sequence entries. Describe what information would be lost if the sequence were replaced by a collection of unique values.',
[
q('In [12, 9, 14], what does index 1 identify?', 'The value 9 in the second position.', ['The value 12 in the first position.', 'The value 1 wherever it appears.', 'The array length.'], 'Indexes are zero-based positions, so index one selects the second entry regardless of its stored value.'),
q('What does push change when adding an element to a dense array?', 'It adds an element at the end and increases length.', ['It replaces the first element.', 'It sorts all existing elements.', 'It removes duplicate values.'], 'Appending preserves existing order and positions while extending the sequence by one final element.'),
q('Why can converting an array to unique values violate its contract?', 'Repeated entries and their multiplicity may be meaningful.', ['Arrays never contain duplicate numbers.', 'Unique collections always preserve every index.', 'All repeated values are necessarily mistakes.'], 'A sequence can encode repeated events or quantities; removing duplicates changes that information even if values look redundant.'),
]),
        lesson('objects-as-records', 'Objects as records with named fields',
`A record groups related facts under meaningful field names. An object such as {name: "Mira", score: 8} communicates more than a two-element array because callers do not need to remember which position means what. Use arrays for sequences of similar entries and records for facts with different roles. A collection can combine both shapes: an array of records is common when each ordered item has several attributes.

Dot access selects a literal property name, while bracket access evaluates an expression to obtain the key. In the example, student[field] uses the value of field, so it reads score. student.field would ask for a property literally named field. This distinction matters when the selected column comes from input or configuration. Reading a missing property generally returns undefined, which is different from a property explicitly containing null or zero.

Destructuring introduces local bindings for selected fields; it does not make the entire object immutable or clone nested objects. A default in destructuring applies when the selected value is undefined, not whenever it is falsy. That behavior preserves valid zero scores. A good record contract states required fields, permitted value types, and the meaning of optional fields. Avoid carrying two fields for the same fact unless their relationship is enforced. For example, storing both total and its independently editable components can allow contradictions. Derive values when practical, or define which representation is authoritative.`,
`const student = { name: 'Mira', score: 0 };
const field = 'score';
const chosen = student[field]; // 0
const { score = 10 } = student; // 0, not 10
const missing = student.level; // undefined`,
'student[field] and student.field ask different questions. The brackets evaluate field; the dot uses the literal property name. A dynamic selector therefore belongs inside brackets.',
'Transfer practice: redesign ["Mira", 8, true] as a record with field names. Identify which fields are required. Explain why a default score should preserve zero and why a missing score may need a different policy.',
[
q('If field is "score", what does student[field] read?', 'The property named score.', ['The property literally named field.', 'The first property in insertion order.', 'Every numeric property.'], 'Bracket notation evaluates the expression to determine the property key, unlike literal dot notation.'),
q('When does a destructuring default apply?', 'When the selected property value is undefined.', ['Whenever the selected value is falsy.', 'Only when the object is empty.', 'Whenever the property value is zero.'], 'Destructuring defaults preserve null, false, zero, and empty strings; only undefined activates the default value.'),
q('Why use an object for a student’s name and score?', 'Named fields communicate the distinct meaning of each fact.', ['Objects automatically validate all field types.', 'An object cannot contain missing fields.', 'Arrays cannot contain strings or numbers together.'], 'The advantage is semantic clarity; choosing an object does not automatically enforce validation or completeness.'),
]),
        lesson('aliasing-and-copies', 'Aliasing, shallow copies, and nested updates',
`Two bindings can refer to the same object. This relationship is called aliasing. Assigning const second = first copies the reference value, not the entire object graph. A property change made through second is visible through first because both names lead to the same object. The const keyword prevents rebinding either name, but it does not prevent property mutation through those names.

A shallow copy creates a new outer container while reusing references to nested objects. In the example, spreading original copies its top-level fields into copy. Changing copy.name would not change original.name, because those are fields on different outer objects. Changing copy.address.city would change the shared address object, however. The copy boundary did not extend to that nested level. Draw separate outer boxes with arrows to one shared address box to make the relationship visible.

For an immutable update, copy every container along the path being changed. A new outer record plus a new address record lets you change the city while preserving the original nested data. You do not need to copy unrelated immutable branches simply to change one field, though callers must respect their ownership. Deep copying every object is not a substitute for understanding the contract: some values have special behavior or identity, and indiscriminate copying can be expensive. First identify which objects are shared, which are owned locally, and which path the operation needs to update.`,
`const original = { name: 'Mira', address: { city: 'Oslo' } };
const shallow = { ...original };
// shallow.address === original.address -> true
const updated = {
  ...original,
  address: { ...original.address, city: 'Lima' },
};
// original.address.city remains 'Oslo'`,
'Spread syntax copies one container level. It does not recursively clone nested objects. A new outer identity therefore does not prove that every nested value is independently owned.',
'Retrieval practice: draw the object graph before and after each spread. Predict what happens if shallow.address.city is assigned "Lima". Then explain which two containers must be new to preserve the original city.',
[
q('After const b = a for an object a, what does b hold?', 'A reference to the same object.', ['A deep independent copy.', 'A frozen version of a.', 'Only the first property value.'], 'Assignment copies the reference value, so both bindings reach the same object and observe its property mutations.'),
q('What does { ...original } copy in the example?', 'The outer record, while reusing the nested address reference.', ['Every nested object recursively.', 'Only the address record.', 'Nothing, because const objects cannot be copied.'], 'Object spread creates a shallow outer copy; nested object references are copied as values without recursive cloning.'),
q('How can city be updated while preserving the original nested address?', 'Create a new outer object and a new address object along the changed path.', ['Change original.address.city before copying.', 'Only rename the outer binding.', 'Use const for the shallow copy.'], 'Copying each container on the modified path prevents the update from reaching a caller-owned shared object.'),
]),
        lesson('mapping-one-to-one', 'Mapping one item to one result',
`Mapping transforms each input item into one output item while preserving positional correspondence. If the input contains four records, a standard map over a dense array produces four results. The callback receives each item and computes its replacement. This is a different operation from filtering, which decides whether an item is retained at all. Choosing the operation from the desired output shape makes the code easier to read.

The example projects assessment records into a simpler report. Each report contains the original name and a boolean passed value derived from score. Constructing a new record inside the callback avoids changing the input record. The order of reports matches the order of assessments, so a caller can relate each result to its original position. The transformation intentionally omits score because the output contract does not request it.

A callback with braces needs an explicit return statement unless you use a concise expression arrow. Forgetting return can produce an array of undefined values while still executing every callback. Also remember that map creates a new outer array but does not automatically copy objects returned unchanged. If the callback returns the original item, input and output still share that item. Mapping is most predictable when the callback only computes its result. Mutating external totals inside a map callback mixes a one-to-one transformation with aggregation and hides an extra responsibility that deserves its own operation.`,
`const assessments = [{ name: 'Mira', score: 7 }, { name: 'Noah', score: 4 }];
const reports = assessments.map(item => ({
  name: item.name,
  passed: item.score >= 5,
}));
// [{name:'Mira', passed:true}, {name:'Noah', passed:false}]`,
'A new array does not imply new nested records. Return newly constructed records when the transformation must avoid sharing mutable item objects with its input.',
'Transfer practice: predict the output length for an empty input and for three repeated names. Explain why duplicate names should remain separate entries here and why filter alone cannot produce the requested report shape.',
[
q('What length does map produce for a dense input array of length 4?', '4', ['Only the number of truthy callback results.', 'At most 3.', 'Always 1.'], 'Mapping computes one output position per input position; truthiness does not determine whether a result is retained.'),
q('What happens if a block-bodied map callback never returns a value?', 'Its output positions contain undefined.', ['The original items are automatically returned.', 'Those positions are filtered out.', 'The entire map call always throws.'], 'A callback without an executed value-returning statement returns undefined, and map stores that result at its position.'),
q('Why construct a new report object in the callback?', 'The output has its own requested fields without mutating the input record.', ['It sorts reports alphabetically.', 'It guarantees unique names.', 'It changes map into a filter.'], 'Constructing the result makes the projection explicit and avoids modifying caller-owned records during the transformation.'),
], lab('Input is an array of records {name: string, score: integer}. Return an equally ordered array of new records {name, passed}, where passed is true exactly when score >= 5. Preserve duplicates and do not mutate input.',
`function solve(records) { return records.map(item => ({name: item.name, passed: item.score > 5})); }`,
`function solve(records) { return records.map(item => ({name: item.name, passed: item.score >= 5})); }`,
[['empty',[],[]],['below',[{name:'Mira',score:4}],[{name:'Mira',passed:false}]],['boundary',[{name:'Noah',score:5}],[{name:'Noah',passed:true}]],['above',[{name:'Jo',score:8}],[{name:'Jo',passed:true}]],['mixed order',[{name:'B',score:7},{name:'A',score:2}],[{name:'B',passed:true},{name:'A',passed:false}]],['duplicate names',[{name:'A',score:0},{name:'A',score:5}],[{name:'A',passed:false},{name:'A',passed:true}]]],
['Mapping retains one result for every input record.', 'The passing threshold is inclusive, including a score of exactly five.'],
'Map each input record to a new object containing only name and passed. Compare score with >= 5 so the exact threshold succeeds. No sorting or deduplication is part of the contract.')),
        lesson('filtering-subsets', 'Filtering a subset without changing its order',
`Filtering selects the items that satisfy a predicate. A predicate is a function used as a yes-or-no test. For a dense input array, filter visits items in order and retains those whose predicate result is truthy. Retained items remain in their original relative order. Unlike map, filter does not replace each retained item with the predicate's return value; it keeps the original item.

The example keeps readings within an inclusive interval. Both boundaries matter: a reading equal to minimum or maximum belongs in the result. The conjunction requires both comparisons to succeed. Using OR would accept nearly every number when the bounds are ordered, because a number outside one side typically satisfies the other comparison. Write a few values below, inside, and above the interval to test the logical meaning before coding.

Filtering produces a new outer array, but retained object entries remain references to the original objects. That is harmless when the result is treated as read-only, but later mutation through the filtered array can affect the source records. Filtering also preserves duplicates; two equal values that satisfy the predicate are two retained entries. An empty result is a normal outcome and should not automatically be treated as an error. Clarify whether the consumer wants all matches, the first match, or merely whether any match exists. Those questions have different result shapes and may justify different traversal strategies.`,
`const readings = [2, 5, 8, 5, 11];
const minimum = 5;
const maximum = 8;
const selected = readings.filter(value => value >= minimum && value <= maximum);
// selected -> [5, 8, 5]`,
'filter keeps the original item when the predicate succeeds. It does not put true into the result, and it does not remove duplicates unless uniqueness is separately requested.',
'Retrieval practice: test the interval predicate with minimum - 1, minimum, maximum, and maximum + 1. Explain why OR fails. Then describe the difference between filtering all matches and searching for one match.',
[
q('Which predicate selects an inclusive interval?', 'value >= minimum && value <= maximum', ['value >= minimum || value <= maximum', 'value > minimum && value < maximum', 'value === minimum && value === maximum'], 'Both range constraints must hold, and inclusive comparison operators retain values exactly equal to either boundary.'),
q('What does filter preserve for retained entries?', 'Their original relative order and repeated occurrences.', ['Only one occurrence of each value.', 'Ascending numeric order.', 'Only the predicate’s boolean values.'], 'Filtering selects a subsequence; it neither sorts nor deduplicates and retains the original matching entries.'),
q('If filtering records, are retained records automatically deep-copied?', 'No, the new array still contains references to the retained original records.', ['Yes, every nested object is copied.', 'Only records with true properties are copied.', 'filter converts every record to a string.'], 'The outer result array is new, but filter retains each selected element value, including shared object references.'),
], lab('Input is {values, minimum, maximum}, with an integer array and integer bounds satisfying minimum <= maximum. Return values inside the inclusive interval, preserving order and duplicates. Do not mutate input.',
`function solve(input) { return input.values.filter(v => v > input.minimum && v < input.maximum); }`,
`function solve(input) { return input.values.filter(v => v >= input.minimum && v <= input.maximum); }`,
[['empty',{values:[],minimum:0,maximum:2},[]],['boundaries',{values:[-1,0,2,3],minimum:0,maximum:2},[0,2]],['ordered duplicates',{values:[8,5,8,2],minimum:5,maximum:8},[8,5,8]],['none',{values:[1,9],minimum:3,maximum:5},[]],['equal bounds',{values:[4,5,5,6],minimum:5,maximum:5},[5,5]],['negative interval',{values:[-2,-5,0,-3],minimum:-5,maximum:-2},[-2,-5,-3]]],
['A value must satisfy both comparisons.', 'Use inclusive operators and preserve the original traversal order.'],
'Apply a predicate with >= minimum and <= maximum joined by &&. Filter naturally returns an empty array for no matches and retains duplicates and original order.')),
      ]},
      { key: 'combining-transformations', title: 'Aggregation, lookup, and transformation pipelines', lessons: [
        lesson('folds-accumulators', 'Aggregating with an explicit accumulator',
`Aggregation combines many inputs into a summary. A sum uses one numeric accumulator, but a useful summary may need several related facts. The example tracks count and total together. Before processing each item, those fields summarize the already processed prefix. Processing the next item increases count by one and adds its value to total. This invariant explains the algorithm more clearly than memorizing a reduce expression.

An initial accumulator defines the empty-input result. Here the empty sequence has count zero and total zero. Providing that initial state also keeps the accumulator's shape consistent from the first iteration. JavaScript reduce without an initial value uses an array element as its initial accumulator and fails on an empty array. That behavior is easy to overlook when all sample inputs contain multiple elements.

You can implement the same aggregation with reduce or a loop. Choose the version whose state transition is easiest for the team to inspect. A mutable accumulator created inside the function can preserve a pure interface because it does not modify input objects or shared state. If you return a new accumulator each iteration, consider the copying cost for growing containers. Finally, distinguish a total from an average. An average divides total by count and requires an explicit policy for count zero. Do not invent a result for the empty average merely because the empty total is well defined; they are different mathematical questions with different contracts.`,
`function summarize(values) {
  const summary = { count: 0, total: 0 };
  for (const value of values) {
    summary.count += 1;
    summary.total += value;
  }
  return summary;
}
// [3, -1, 5] -> {count: 3, total: 7}`,
'An empty sum is zero, but an empty average needs a separate domain decision. Dividing zero by zero does not create a useful average contract.',
'Transfer practice: write the accumulator after each item in [3, -1, 5]. Explain which fields are enough to compute an average later and state a deliberate absence policy for an empty average.',
[
q('What initial accumulator matches a count-and-total summary?', '{ count: 0, total: 0 }', ['{ count: 1, total: 1 }', 'The first element with no empty case.', '{ count: 0, total: undefined }'], 'Both fields summarize an empty processed prefix, so zero is the correct initial value for each.'),
q('What is the main purpose of an explicit initial value in reduce?', 'It defines the empty result and the accumulator shape from the start.', ['It automatically sorts the input.', 'It guarantees constant memory for every reducer.', 'It makes every callback pure.'], 'Initialization establishes a valid starting state; purity and memory usage still depend on the callback implementation.'),
q('Why does average require more policy than total for an empty array?', 'The count is zero, so total divided by count has no ordinary numeric average.', ['An empty total must always be one.', 'Arrays cannot report their own length.', 'Averages require input mutation.'], 'The additive identity defines an empty sum, but division by zero leaves an empty average without that natural result.'),
], lab('Input is an array of integers. Return {count, total}, where count is its length and total is its sum. Empty input returns {count: 0, total: 0}. Do not mutate input.',
`function solve(values) { return {count: values.length, total: 0}; }`,
`function solve(values) { const result = {count: 0, total: 0}; for (const value of values) { result.count += 1; result.total += value; } return result; }`,
[['empty',[],{count:0,total:0}],['single',[8],{count:1,total:8}],['mixed',[3,-1,5],{count:3,total:7}],['negative',[-3,-2],{count:2,total:-5}],['zeros',[0,0],{count:2,total:0}],['cancel',[9,-9,2,-2],{count:4,total:0}]],
['Track the number processed and the sum processed as separate fields.', 'Initialize both fields to describe the empty prefix.'],
'Create a fresh accumulator with two zero fields. For each value, increment the count and add to the total. This returns the correct empty result without branching and never mutates the supplied array.')),
        lesson('keyed-lookups', 'Choosing keyed lookup instead of positional search',
`An array is useful when position and order matter. A keyed lookup is useful when the question is “which value belongs to this key?” JavaScript Map stores associations between keys and values. Calling set establishes an association, get retrieves it, and has asks whether the key is present. These operations express a different data model from repeatedly scanning a list for a matching field.

The example stores a score of zero for one identifier. A truthiness test on get would incorrectly treat that score as absent, so the code uses has to distinguish presence from value. The distinction also matters when undefined is intentionally stored as a value. A key should represent the identity the application needs, not a convenient display label that can collide. Two students may share a name while having distinct identifiers.

Building a lookup requires a duplicate-key policy. Calling set again for an existing key replaces its associated value; it does not retain both records. Sometimes last-wins behavior is desired, but sometimes duplicates indicate an error or should be grouped. State the policy before using a Map as an index. Plain objects can also represent string-keyed records, yet inherited properties and key conversion introduce additional concerns for arbitrary external keys. A Map is a straightforward choice when the collection itself is a dynamic dictionary. Keep the structure's purpose visible so callers do not mistake overwritten values for complete historical data.`,
`const scoreById = new Map();
scoreById.set('s-17', 0);
scoreById.set('s-18', 8);
const exists = scoreById.has('s-17'); // true
const score = scoreById.get('s-17'); // 0
scoreById.set('s-18', 9); // replaces the score for this key`,
'A key’s presence is different from its value’s truthiness. Use an explicit presence operation when zero, false, an empty string, or undefined can be stored meaningfully.',
'Retrieval practice: choose a key for records containing id and displayName, allowing repeated display names. State what should happen when two records have the same id. Explain why a lookup cannot silently decide that product rule for you.',
[
q('How should presence be checked when a Map may store zero?', 'Use map.has(key).', ['Use Boolean(map.get(key)).', 'Compare map.get(key) with true.', 'Assume zero means no key.'], 'has checks membership independently of the stored value, so valid falsy values do not appear absent.'),
q('What does set do when a Map already contains the key?', 'It replaces the value associated with that key.', ['It creates a second identical key entry.', 'It always throws an error.', 'It sorts every key alphabetically.'], 'A Map has one associated value per key, so duplicate insertion follows replacement rather than automatic grouping.'),
q('Why is a stable id often better than a display name for indexing?', 'Different records may share a display name while retaining distinct identities.', ['Names cannot be used as strings.', 'Ids automatically prevent all invalid records.', 'Map accepts only numeric keys.'], 'The key must match the intended uniqueness rule; human-facing labels may collide or change independently of identity.'),
]),
        lesson('stable-frequency-groups', 'Grouping by value while preserving first-seen order',
`Grouping reorganizes entries by a shared key, while counting records how many entries belong to each group. The contract must state both key equality and group order. In this lesson, inputs are strings, equal strings belong to the same group, and groups appear in the order their values are first encountered. That final requirement differs from sorting alphabetically and should be tested with an intentionally unsorted example.

The worked example processes red, blue, red. The first red creates a count of one. Blue creates its own group. The second red increases the existing count without moving red behind blue. JavaScript Map retains insertion order for keys, making it a useful accumulator for this contract. Converting its entries into records produces a plain array suitable for returning from a small function.

Keep the grouping key separate from its displayed count. An empty string is still a valid key, and strings such as "__proto__" should behave as ordinary data rather than interact with an object's inherited properties. A Map avoids those plain-object key hazards for this exercise. Counting is local mutation of a new accumulator, so it need not mutate the input or any caller-owned record. An empty input yields no groups. Once the basic count is correct, related tasks can accumulate totals or full lists, but each extension changes the accumulator's meaning and its memory use. Derive the summary the consumer actually needs instead of retaining all source records by default.`,
`const counts = new Map();
for (const value of ['red', 'blue', 'red']) {
  counts.set(value, (counts.get(value) ?? 0) + 1);
}
const groups = Array.from(counts, ([value, count]) => ({ value, count }));
// [{value:'red', count:2}, {value:'blue', count:1}]`,
'Alphabetical order and first-seen order are different contracts. Sorting the groups at the end would violate this lesson’s contract even if every count remained correct.',
'Transfer practice: manually group ["b", "a", "b", "c", "a"]. Explain why updating b does not create a second b group. Consider how the output contract would change if complete lists rather than counts were required.',
[
q('What group order follows from ["b", "a", "b"] under the contract?', 'b followed by a.', ['a followed by b.', 'b followed by a followed by b.', 'The order must change on every run.'], 'Groups follow first appearance; later occurrences update an existing group instead of changing its position.'),
q('Why is Map useful for arbitrary string group keys?', 'Keys such as "__proto__" behave as ordinary keys without inherited-property collisions.', ['It automatically converts all strings to numbers.', 'It removes the need to count occurrences.', 'It sorts keys on every insertion.'], 'Map separates stored key associations from ordinary object prototype properties, avoiding special-name collisions in a dynamic dictionary.'),
q('What should grouping an empty sequence produce?', 'An empty array of groups.', ['One group with count zero and an invented key.', 'null regardless of the contract.', 'A group for every possible string.'], 'No values were encountered, so the output contains no groups under the stated first-seen grouping contract.'),
], lab('Input is an array of strings, including possibly empty strings. Return [{value, count}, ...] with one record per distinct string, ordered by first occurrence. Count every occurrence and do not mutate input.',
`function solve(values) { return values.map(value => ({value, count: 1})); }`,
`function solve(values) { const counts = new Map(); for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1); return Array.from(counts, ([value, count]) => ({value, count})); }`,
[['empty',[],[]],['single',['x'],[{value:'x',count:1}]],['repeat',['red','blue','red'],[{value:'red',count:2},{value:'blue',count:1}]],['first order',['b','a','b','c','a'],[{value:'b',count:2},{value:'a',count:2},{value:'c',count:1}]],['empty string',['','x',''],[{value:'',count:2},{value:'x',count:1}]],['special key',['__proto__','constructor','__proto__'],[{value:'__proto__',count:2},{value:'constructor',count:1}]]],
['A Map can store the count associated with each complete string.', 'Create a group on first occurrence and update only its count afterward.'],
'Traverse the strings once and increment a Map entry for each value. Missing entries begin at zero. Map iteration follows insertion order, so converting entries to records gives the requested first-seen ordering.')),
        lesson('sorting-and-comparators', 'Sorting, comparators, and ownership',
`Sorting changes order according to a comparison rule. JavaScript's array sort method mutates the array it is called on. If a function promises to preserve its input, copy the outer array before sorting it. That protects the sequence order, but it does not deep-copy object elements. A comparator should inspect elements without changing them, so shared records remain safe.

The default sort compares string representations, which can surprise a numeric caller: 10 comes before 2 in text order. For finite numbers, a comparator returning a - b expresses ascending numeric order. A negative result means a should precede b, a positive result means b should precede a, and zero means the two are equivalent under this ordering rule. Returning a boolean instead of a signed result fails to express all three relationships reliably.

For records, decide what should happen on ties. The example orders by score and then by identifier, making the secondary rule explicit. A useful comparator is consistent: comparing an item with itself gives equality, reversing two items reverses the sign, and the ordering does not form cycles. Do not read changing external state or use randomness inside a comparator. Even a short sort expression encodes a policy, and readers should be able to explain it. Before sorting, ask whether the consumer really needs sorted data; preserving original order may be essential for chronology, priority, or first-match behavior.`,
`const values = [10, 2, 7];
const ordered = [...values].sort((a, b) => a - b);
// ordered -> [2, 7, 10]; values remains [10, 2, 7]
const byScoreThenId = (a, b) => a.score - b.score || a.id - b.id;`,
'A boolean comparator such as (a, b) => a > b returns only zero or one. It never supplies a negative result, so it does not correctly encode a three-way ordering.',
'Retrieval practice: compare 2 and 10 as strings and then as numbers. Trace the sign of a - b in both argument orders. Explain which container must be copied to preserve the original array order.',
[
q('Why does [10, 2].sort() not guarantee ascending numeric order?', 'The default sort compares string representations.', ['sort always reverses numeric arrays.', 'Numbers cannot be sorted in JavaScript.', 'Arrays of length two cannot be compared.'], 'Text ordering places the leading character 1 before 2; a numeric comparator expresses numeric magnitude instead.'),
q('What does a negative comparator result mean?', 'The first argument should come before the second.', ['The first argument should be removed.', 'Both arguments must be negative numbers.', 'The entire array is already sorted.'], 'Comparator result signs describe relative order, not the numeric signs or validity of the compared elements.'),
q('Why use [...values].sort(...) in a nonmutating transformation?', 'sort mutates its receiver, so copying protects the original array order.', ['Spread recursively clones every element.', 'sort otherwise refuses numeric comparators.', 'The copy guarantees every key is unique.'], 'The new outer array receives the reordering while the caller’s sequence remains intact; nested objects can still be shared.'),
]),
        lesson('pipelines-and-information', 'Composing transformations without losing needed information',
`A transformation pipeline connects stages such as filtering, mapping, and aggregation. Each stage has an input shape and an output shape. Write those shapes down before chaining methods. A field discarded by an early projection is unavailable to later stages unless it can be reconstructed. This is an information-flow issue, not simply a syntax issue.

The example selects active orders, computes their line totals, and adds those totals. Filtering occurs while the active field is still present. Mapping then projects each retained record into a number, because later aggregation needs only numeric totals. Reversing those stages would remove the active field before the predicate could use it. Likewise, filtering on unit price and filtering on line total are different business rules, even when a small sample produces the same selection.

Pure stages are easier to reorder only when their contracts permit it. Do not assume every map and filter commute. If a transformation changes the property tested by the filter, swapping the stages changes the answer. Empty arrays should pass through predictably: filtering and mapping keep them empty, and an aggregation with an explicit zero seed produces zero. Pipelines can improve clarity, but a long chain can hide intermediate meaning and make inspection difficult. Introduce named stages when they explain a business concept, and use a loop when several tightly related facts must be accumulated together. The best form makes the data's meaning visible at each boundary.`,
`const orders = [
  { active: true, quantity: 2, unitPrice: 5 },
  { active: false, quantity: 3, unitPrice: 7 },
];
const activeOrders = orders.filter(order => order.active);
const lineTotals = activeOrders.map(order => order.quantity * order.unitPrice);
const total = lineTotals.reduce((sum, value) => sum + value, 0); // 10`,
'Mapping records to numbers discards the other fields. A later filter cannot inspect active unless that information was deliberately preserved or used before the projection.',
'Transfer practice: annotate the type and meaning after each stage in the example. Explain how the pipeline must change to keep only active orders whose line total exceeds ten, and test a case with quantity greater than one.',
[
q('Why filter active orders before mapping them to numeric totals?', 'The active field is no longer present after projection to numbers.', ['filter can never accept numeric arrays.', 'map automatically activates every order.', 'reduce requires its original records.'], 'Projection intentionally discards fields, so any rule requiring those fields must run while the information is available.'),
q('Can arbitrary map and filter stages always be swapped?', 'No, the map may change or remove information used by the predicate.', ['Yes, because both methods return arrays.', 'Yes, whenever the array is nonempty.', 'No, because filter always sorts its result.'], 'Reordering is a semantic question about the transformation and predicate, not a consequence of their shared array interface.'),
q('What does the example’s pipeline return for an empty orders array?', '0', ['undefined', 'null', 'It throws because reduce has no seed.'], 'Empty filter and map results remain empty, and the explicit zero seed defines the aggregation’s empty result.'),
]),
      ]},
    ],
  },
  {
    key: 'foundations-debugging-reasoning', title: 'Programming Foundations: Debugging, Testing, and Algorithm Reasoning',
    description: 'Turn failures into evidence, design meaningful tests, and justify algorithms with invariants and cost models.',
    language: 'javascript', difficulty: 'INTERMEDIATE',
    topicTags: ['fundamentals-deep-dive', 'debugging', 'testing', 'algorithms'],
    outcomes: ['Reproduce and minimize failures before changing code.', 'Derive independent expected results and boundary-focused regression tests.', 'Explain loop invariants, binary-search progress, and input-dependent work.'], prerequisites: [],
    modules: [
      { key: 'evidence-and-tests', title: 'Debugging with evidence and useful tests', lessons: [
        lesson('reproduce-minimize', 'Reproducing and minimizing a failure',
`Debugging begins by making a discrepancy observable: for a specific input and environment, what did you expect, and what actually happened? A report such as “sometimes the total is wrong” is a starting point, not a reproducible case. Record the smallest input you know still fails, the exact output, and the expected output with a reason. Keep the failing case available while investigating so a later change can be checked against the same evidence.

The example totals line items but accidentally overwrites the accumulator. A single-item input passes, while two nonzero items expose the problem. Reducing a large failing order to two items removes unrelated details without removing the triggering behavior. Minimization should preserve the failure, not merely make the input small. An empty array would be smaller but would no longer demonstrate this particular defect.

Once the failure is stable, separate hypotheses from observations. “The second item overwrites the first contribution” is a hypothesis; the trace of total becoming five and then seven is an observation that supports it. Change one suspected cause at a time when possible. A broad rewrite may remove the symptom while leaving you unsure which assumption was wrong. After the fix, keep the minimized example as a regression test and add a nearby case that distinguishes the corrected rule from a special-case patch. Good debugging produces both a repair and a clearer explanation of the program.`,
`function brokenTotal(items) {
  let total = 0;
  for (const item of items) total = item;
  return total;
}
// [5] -> 5: passes accidentally
// [5, 7] -> 7: expected 12
// trace after each body: total 5, then 7`,
'A smaller input is useful only if it still reproduces the defect. Removing all but one item hides this overwrite bug and produces false confidence.',
'Retrieval practice: write a bug report for the two-item failure with input, expected output, actual output, and one hypothesis. Explain why [0, 7] is a weaker regression case for this defect than [5, 7].',
[
q('What must a minimized failing input preserve?', 'The behavior that demonstrates the original defect.', ['Every field from the original production record.', 'The largest possible data volume.', 'A passing result after simplification.'], 'Minimization removes irrelevant detail while retaining the discrepancy, so the remaining case still supports investigation and regression testing.'),
q('Why does a single-item test miss the overwrite defect?', 'Assigning the only item produces the same result as summing it.', ['Single-item arrays never execute loops.', 'The function automatically chooses a different algorithm.', 'The expected sum must be zero.'], 'The defective and correct computations coincide for one item, so that input does not distinguish their behavior.'),
q('Which statement is an observation rather than a hypothesis?', 'For [5, 7], the function returned 7 instead of the expected 12.', ['The loop probably overwrites the accumulator.', 'The runtime must have skipped an instruction.', 'The data source might be corrupt.'], 'An observation reports reproducible input and output; hypotheses propose explanations that require further evidence.'),
]),
        lesson('hypotheses-and-traces', 'Tracing the earliest divergence',
`A failing final result tells you that something went wrong, but it may not reveal where. Compare expected and actual intermediate states to locate the earliest divergence. Start at the function boundary, verify the input shape, then follow the calculation through meaningful checkpoints. If the input is already wrong, debugging later arithmetic may waste effort. If the input is correct but one state transition differs, focus on that transition.

The example intends to accumulate prices. Its trace records the index, current value, and total after the update. A useful trace states what each number means; an unlabeled stream of values is harder to connect to the algorithm. Before running the code, predict the trace for a tiny input. Differences between your prediction and observation test your mental model and can expose incorrect assumptions about branch order or assignment.

Prefer hypotheses that make distinct predictions. “Something is wrong with the loop” is too broad to guide a check. “The first element is skipped because indexing starts at one” predicts the first trace row and predicts that a single-element array returns the initial accumulator. That prediction gives you a discriminating experiment. Logging itself can sometimes change timing or clutter output, so use focused checkpoints and remove temporary noise after the cause is understood. For these synchronous exercises, deterministic traces are enough. The broader habit is to gather evidence that separates plausible causes instead of repeatedly editing until a symptom disappears.`,
`const prices = [4, 9];
let total = 0;
const trace = [];
for (let i = 1; i < prices.length; i += 1) {
  total += prices[i];
  trace.push({ index: i, value: prices[i], total });
}
// [{index:1, value:9, total:9}]
// Expected first processed index: 0`,
'A trace should reveal state meaning and order. Adding many unlabeled console logs can create more output without producing evidence that distinguishes your competing hypotheses.',
'Transfer practice: predict the trace for a one-element array under the defective loop. Then propose a separate experiment that distinguishes a skipped first element from an accumulator that resets on every iteration.',
[
q('Why locate the earliest divergence rather than only inspecting the final result?', 'It narrows the investigation to the first broken assumption or transition.', ['Later results never matter.', 'The first line is always defective.', 'It removes the need to reproduce the failure.'], 'The earliest incorrect state identifies a smaller causal region, while downstream errors may merely follow from it.'),
q('What does a useful debugging hypothesis provide?', 'A prediction that can distinguish it from other explanations.', ['A vague statement that the code is broken.', 'A guarantee that no test is needed.', 'A requirement to rewrite the entire module.'], 'A testable prediction guides an experiment whose result supports or weakens a specific explanation.'),
q('What does starting at index 1 predict for a one-element array?', 'The body never runs, leaving the initial total unchanged.', ['The only element is added twice.', 'The loop automatically switches to index zero.', 'The length becomes two.'], 'The initial condition 1 < 1 is false, so the loop performs no state transition at all.'),
]),
        lesson('boundary-partitions', 'Selecting tests by input partitions',
`A useful test suite covers different behaviors, not merely many inputs. Partition the input domain into categories that could exercise different logic: empty versus nonempty, negative versus nonnegative, exact threshold versus either side, and one match versus several. Choose examples that distinguish plausible incorrect implementations. Ten positive examples may all miss the same assumption about negative numbers.

The maximum problem illustrates this sharply. Initializing best to zero appears to work for arrays containing a positive number, but fails for an all-negative array. The value zero did not come from the input and is not a valid maximum when every supplied value is below it. A correct nonempty initialization can use the first element. Empty input then requires an explicit result policy, which this lesson sets to null.

Boundary tests should be derived from the contract rather than from the implementation's current branches alone. If you read the code first and copy its assumptions, you may preserve the defect in your expected results. Write the expected maximum manually for a small sequence and explain why it is both a member of the input and at least as large as every member. Repeated maximum values test ties without requiring a unique winning position. A single negative element is a compact witness against the zero-initialization bug. Pair that witness with empty, mixed-sign, zero-only, and ordinary positive cases to cover distinct obligations.`,
`function maximum(values) {
  if (values.length === 0) return null;
  let best = values[0];
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] > best) best = values[i];
  }
  return best;
}
// [-8, -3, -5] -> -3`,
'Zero is not a neutral starting maximum for arbitrary numbers. It silently inserts a candidate that was never in the input and fails on all-negative data.',
'Retrieval practice: identify the smallest fixture that rejects zero initialization. Then write one test each for absence, ties, mixed signs, and an exact zero maximum. Explain the separate obligation checked by each.',
[
q('Which fixture most directly exposes initializing maximum to zero?', '[-4]', ['[4]', '[0, 4]', '[1, 2, 3]'], 'A single negative value has a negative maximum, so an invented zero candidate immediately produces an incorrect result.'),
q('Why handle the empty array before selecting values[0]?', 'The first element does not exist, and the contract requires null for absence.', ['Empty arrays cannot be passed to functions.', 'values[0] would always equal zero.', 'The maximum of every empty array is one.'], 'The empty case has no candidate element, so its output must follow the separately stated absence policy.'),
q('What makes several tests meaningfully different?', 'They exercise distinct contract obligations or distinguish different plausible defects.', ['They use different variable names only.', 'They repeat the same values in the same order.', 'They are all larger than the previous test.'], 'Test value comes from behavioral discrimination, not merely from fixture count, naming, or input size.'),
], lab('Input is an array of finite integers. Return its largest value, or null when the array is empty. Do not mutate input. The largest value may be negative or zero.',
`function solve(values) { let best = 0; for (const value of values) if (value > best) best = value; return best; }`,
`function solve(values) { if (values.length === 0) return null; let best = values[0]; for (let i = 1; i < values.length; i += 1) if (values[i] > best) best = values[i]; return best; }`,
[['empty',[],null],['single negative',[-4],-4],['all negative',[-8,-3,-5],-3],['mixed',[-2,7,0,3],7],['zero maximum',[-2,0,-1],0],['ties',[5,1,5],5]],
['An empty input has a separate result contract.', 'For a nonempty array, initialize best from a real input element.'],
'Return null before reading the first element of an empty array. For a nonempty array, the first value is a valid initial candidate. Replace it only when a larger value is encountered.')),
        lesson('independent-oracles', 'Expected results and independent test oracles',
`A test compares observed behavior with an expected result. The rule that determines the expected result is often called an oracle. For small examples, manual reasoning is a strong oracle because it can be independent of the implementation. If a test computes its expected result by calling the same defective helper, agreement proves very little. The expected value must have a trustworthy reason of its own.

The example compares two integer sequences and reports the first index where they differ. When their shared prefix matches but their lengths differ, the first missing position is the mismatch. If the sequences are equal, the result is -1. These rules make a useful exercise in constructing expected outputs: [3, 8] and [3, 9] differ at index one, while [3] and [3, 8] also first differ at index one because one side is missing there.

Comparison itself has a contract. JavaScript === compares object identity, so two separately created arrays with the same contents are not equal under that operator. A data-oriented assertion needs to compare structure or compare relevant primitive fields. Node provides structural assertions, but the runnable exercise here requires no library. Be cautious when using serialization as a universal equality test: it has representation limitations and can collapse distinctions outside JSON-compatible data. Define the value domain first, choose a comparison that matches it, and keep expected fixtures independently authored. When a test fails, report the input, expected result, and actual result so the discrepancy can be reproduced.`,
`const first = [3, 8];
const second = [3, 8];
// first === second -> false: different array objects
// Their integer contents are equal position by position.
// [3, 8] versus [3, 9] -> first mismatch index 1
// [3] versus [3, 8] -> first mismatch index 1`,
'An expected value generated by the same algorithm as the actual value can reproduce the same bug. Use small manually reasoned fixtures or a simpler independently designed reference.',
'Transfer practice: calculate the mismatch index for [], [], then [], [0], then [1, 2], [1]. Explain why object identity is not the comparison you want when checking two independently built arrays of integers.',
[
q('Why is actual === expected insufficient for separate arrays with equal contents?', 'It compares array object identity rather than element-by-element contents.', ['Arrays can never contain equal values.', '=== always converts arrays to strings.', 'The operator mutates both arrays.'], 'Two independently created arrays have distinct identities even when corresponding elements have exactly the same primitive values.'),
q('What is the first mismatch index for [3] and [3, 8]?', '1', ['0', '-1', '2'], 'Index zero matches, but index one exists only in the second sequence, so that is the earliest mismatch.'),
q('What makes a test oracle independent?', 'Its expected result is justified separately from the implementation being tested.', ['It is copied from the same function body.', 'It never includes boundary cases.', 'It changes expectations whenever the implementation changes.'], 'Independent reasoning can reveal shared-assumption defects that arise when both actual and expected values use the same algorithm.'),
], lab('Input is {left, right}, each a dense array of integers. Return the first index where values differ or where only one array has an element. Return -1 when arrays have equal length and equal values throughout. Do not mutate input.',
`function solve(input) { for (let i = 0; i < Math.min(input.left.length, input.right.length); i += 1) if (input.left[i] !== input.right[i]) return i; return -1; }`,
`function solve(input) { const limit = Math.max(input.left.length, input.right.length); for (let i = 0; i < limit; i += 1) if (input.left[i] !== input.right[i]) return i; return -1; }`,
[['both empty',{left:[],right:[]},-1],['equal',{left:[3,8],right:[3,8]},-1],['value mismatch',{left:[3,8],right:[3,9]},1],['left shorter',{left:[3],right:[3,8]},1],['right shorter',{left:[1,2],right:[1]},1],['first mismatch',{left:[2,3],right:[4,3]},0],['one empty',{left:[],right:[0]},0]],
['A length difference can create a mismatch after the shared prefix.', 'The dense integer contract lets an out-of-range undefined differ from every permitted element.'],
'Inspect indexes through the longer sequence. For a shared position, compare the integers. Past one array’s end, undefined differs from the other side’s integer, identifying the first missing position. Return -1 only after every position agrees.')),
        lesson('regressions-and-mutations', 'Regression tests that resist superficial fixes',
`A regression test records a behavior that previously failed so the same mistake is easier to detect later. The test should state the intended rule, not merely freeze the current output. After fixing a defect, ask whether a deliberately wrong implementation could still pass. This thought experiment, sometimes formalized as mutation testing, reveals whether the suite distinguishes the important alternatives.

The example classifies a threshold inclusively. An interior success case such as twelve cannot distinguish >= 10 from > 10. The boundary case ten can. A below-boundary case nine also checks that the implementation is not simply returning true for every input. You do not need to generate hundreds of mutations to benefit from this reasoning. Consider a missing branch, a changed comparison, a skipped first element, an incorrect default, or a constant return value.

Keep fixtures readable and explain why they exist. A test named “case 17” provides less guidance than one named “exact threshold is accepted.” Avoid overfitting a repair to the single reported input: if an implementation special-cases ten but rejects eleven, it satisfies one fixture while violating the general rule. Add a nearby case or a property that captures the intended interval. Also avoid tests that only mirror private implementation details. A valid refactor may change helper structure while preserving public behavior. The strongest regression suite protects observable contracts and meaningful side effects, giving maintainers freedom to improve the internals safely.`,
`const fixtures = [
  { name: 'below threshold', input: 9, expected: false },
  { name: 'exact threshold', input: 10, expected: true },
  { name: 'above threshold', input: 11, expected: true },
];
// Intended rule: input >= 10
// Mutant input > 10 fails the exact-threshold fixture.`,
'A passing regression test proves that one recorded case works. It does not by itself prove that the general rule is implemented, especially if a fix special-cases that input.',
'Retrieval practice: propose a wrong implementation that passes only the above-threshold fixture. Then identify the smallest additional fixture that rejects it. Repeat for an implementation that always returns true.',
[
q('Which fixture distinguishes >= 10 from > 10?', 'Input 10.', ['Input 12.', 'Input 100.', 'Input -5 only.'], 'Only the exact threshold has different truth values under inclusive and exclusive comparisons at that boundary.'),
q('What does trying a deliberately wrong implementation reveal?', 'Whether the tests detect that particular class of behavioral defect.', ['Whether every possible defect is impossible.', 'Whether source formatting is correct.', 'Whether all tests should use random data.'], 'A surviving mutation indicates a gap for that specific distinction, while a rejected mutation demonstrates targeted test sensitivity.'),
q('Why prefer tests of public behavior over private helper structure?', 'Internal refactoring can preserve the contract while changing the implementation shape.', ['Private helpers can never contain bugs.', 'Public behavior does not need expected results.', 'Refactoring always changes the output.'], 'Contract-focused tests protect what callers rely on without rejecting valid changes to internal organization or implementation strategy.'),
]),
      ]},
      { key: 'algorithm-arguments', title: 'Invariants, complexity, and algorithm arguments', lessons: [
        lesson('loop-invariants', 'Using an invariant to track a contiguous run',
`A loop invariant is a statement that remains true at a chosen point in every iteration. It connects local updates to the final result. To use one, establish it before the loop, show how one iteration preserves it, and explain what it implies when the loop ends. An invariant should describe the meaning of state, not merely repeat the variable assignments.

The worked example finds the length of the longest contiguous nondecreasing run. Contiguous means adjacent entries, and nondecreasing permits equal neighbors. Two counters have different meanings: current is the length of the run ending at the latest processed position, while best is the longest run seen anywhere in the processed prefix. If the next value is at least the previous value, extend current. Otherwise reset current to one, because the new value starts a fresh run. Then update best.

For [2, 2, 1, 3, 4], current takes values one, two, one, two, three, and best ends at three. The earlier length-two run is not lost when current resets because best records historical progress. Empty input has answer zero; a nonempty initialization sets both counters to one. Confusing current with best is a common defect: returning only the final run fails when the longest run occurs earlier. The invariant identifies exactly which information each variable must retain and therefore guides both the code and the tests.`,
`function longestRun(values) {
  if (values.length === 0) return 0;
  let current = 1;
  let best = 1;
  for (let i = 1; i < values.length; i += 1) {
    current = values[i] >= values[i - 1] ? current + 1 : 1;
    best = Math.max(best, current);
  }
  return best;
}`, 
'A contiguous run cannot skip an intervening decrease. A subsequence problem may skip positions and is a different task with a different algorithm and contract.',
'Transfer practice: trace current and best for [1, 2, 3, 0]. Explain why returning current would be wrong. Then test equal neighbors and identify the comparison that implements nondecreasing rather than strictly increasing.',
[
q('What does current represent after processing position i?', 'The length of the nondecreasing run ending at position i.', ['The longest run anywhere in the entire input.', 'The number of distinct values seen.', 'The final array length.'], 'current is local to the latest endpoint; best separately retains the maximum over all processed endpoints.'),
q('Why reset current to one after a decrease?', 'The new element starts a fresh run containing itself.', ['A decrease removes the element from the array.', 'Every run must contain at least two items.', 'best must also reset to one.'], 'Contiguity prevents joining across the decrease, but the current element still forms a valid single-item run.'),
q('Which comparison allows equal neighbors in a nondecreasing run?', 'values[i] >= values[i - 1]', ['values[i] > values[i - 1]', 'values[i] === values[i - 1] only', 'values[i] < values[i - 1]'], 'Nondecreasing includes equality as well as increases; a strict greater-than check would break runs at equal neighbors.'),
], lab('Input is a dense array of integers. Return the length of its longest contiguous nondecreasing run; equal neighboring values may extend a run. Return 0 for empty input. Do not mutate input.',
`function solve(values) { return values.length; }`,
`function solve(values) { if (values.length === 0) return 0; let current = 1; let best = 1; for (let i = 1; i < values.length; i += 1) { current = values[i] >= values[i - 1] ? current + 1 : 1; best = Math.max(best, current); } return best; }`,
[['empty',[],0],['single',[4],1],['increasing',[1,2,3],3],['decreasing',[3,2,1],1],['ties',[2,2,2],3],['longest early',[1,2,3,0],3],['longest late',[2,2,1,3,4],3]],
['Track the current run and the best run separately.', 'A decrease starts a new run of length one; equality extends it.'],
'Handle empty input first. Initialize both counters to one for a nonempty input. Compare each value with its immediate predecessor, extend or restart current, then retain the largest current value in best.')),
        lesson('cost-models', 'Reasoning about time and space growth',
`Algorithmic complexity describes how resource use grows with input size under a stated cost model. It is not a stopwatch measurement. For a dense array of n numbers, a loop that inspects each element once performs work proportional to n, commonly described as linear time or O(n). Constant factors still matter in real programs, but growth reasoning helps compare approaches as the input becomes larger.

The example checks every unordered pair by letting j begin at i + 1. It performs n(n - 1) / 2 comparisons, so the work grows quadratically even though it avoids checking each pair twice. For four entries there are six comparisons; doubling to eight entries gives twenty-eight, not twelve. Count the iterations rather than assuming that any two loops imply quadratic work. Two separate full traversals cost about 2n and remain linear; nested bounds determine the actual multiplication.

Space complexity needs its own account. A few scalar counters use constant auxiliary space, while a result array containing n items uses space proportional to n. State whether you include the returned output or only temporary storage, because different conventions can otherwise sound contradictory. A faster method may use an index or set that consumes more memory. The appropriate choice depends on required behavior, input scale, and measured bottlenecks. Start with a correct, clear solution; use growth analysis to identify likely limits, then measure the real workload before optimizing details that may not matter.`,
`function pairCount(values) {
  let comparisons = 0;
  for (let i = 0; i < values.length; i += 1) {
    for (let j = i + 1; j < values.length; j += 1) comparisons += 1;
  }
  return comparisons;
}
// length 4 -> 6; length 8 -> 28`,
'Two loops in a function do not automatically mean quadratic time. Sequential traversals add their work; nested traversals require inspecting how often the inner body actually runs.',
'Retrieval practice: count comparisons for lengths zero through five and recognize the pair formula. Compare two sequential n-step loops with one loop containing another n-step loop. State whether an output array is included in your space accounting.',
[
q('What is the growth class of two sequential full traversals of n items?', 'O(n).', ['O(n squared).', 'O(log n).', 'O(1).'], 'The traversals add to roughly 2n operations, and constant factors do not change the linear growth class.'),
q('How many unordered pairs exist among four positions?', '6', ['4', '8', '16'], 'The distinct pairs count is 4 times 3 divided by 2, avoiding self-pairs and reversed duplicates.'),
q('Why specify whether output storage counts in space complexity?', 'Including or excluding a returned n-item array changes the reported space bound.', ['Space complexity never includes arrays.', 'Output size always equals one.', 'Time complexity automatically determines space complexity.'], 'Auxiliary-space and total-space conventions answer different questions, so the accounting boundary must be explicit.'),
]),
        lesson('binary-search-boundaries', 'Binary search with a shrinking candidate interval',
`Binary search uses sorted data to discard a large portion of the remaining candidates after each comparison. The difficult part is often the boundary contract, not computing the midpoint. This lesson asks for the lower-bound position: the first index whose value is at least a target, or the array length if every value is smaller. With duplicates, the first qualifying position matters.

Maintain a half-open candidate interval [low, high). Positions before low are known to be too small, and positions at or after high are known to qualify, with array length serving as the legal end position. Initially low is zero and high is length. If the middle value is smaller than the target, the middle position and everything before it can be excluded, so set low to middle + 1. Otherwise the middle may be the first qualifying position, so keep it by setting high to middle.

The interval length strictly decreases until low equals high. That shared boundary is the answer. For [2, 4, 4, 7] and target 4, the algorithm must return one rather than the arbitrary matching index two. Returning immediately on equality would violate the lower-bound contract. Sortedness is a precondition: the comparison only permits discarding a region because all values in that region follow the order. An unsorted input can produce an incorrect answer without any runtime error, showing why preconditions are part of correctness rather than optional documentation.`,
`function lowerBound(values, target) {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (values[middle] < target) low = middle + 1;
    else high = middle;
  }
  return low;
}
// lowerBound([2,4,4,7], 4) -> 1`,
'Returning at the first equality found gives an arbitrary matching position. Lower bound must continue toward the left boundary so duplicates return their first qualifying index.',
'Transfer practice: trace low, high, and middle for [2, 4, 4, 7] with target 4. Repeat with target 9 and with an empty array. Explain why both update branches strictly shrink the interval.',
[
q('What lower-bound index should [2, 4, 4, 7] return for target 4?', '1', ['2', '3', '-1'], 'Lower bound means the first value at least the target, so the earlier duplicate at index one is required.'),
q('Why set low to middle + 1 when values[middle] < target?', 'The middle position and every earlier candidate are too small.', ['The target must equal the next value.', 'The array must be shortened by mutation.', 'The middle position could still be the lower bound.'], 'Sortedness proves that none of those excluded positions can satisfy the threshold, so keeping middle would be unnecessary.'),
q('What is the lower bound when every value is smaller than the target?', 'The array length.', ['Always -1.', 'The last valid index.', 'Always zero.'], 'The contract uses the end insertion position when no existing element qualifies, including the empty-array case.'),
], lab('Input is {values, target}, with values a dense array of integers sorted in nondecreasing order and target an integer. Return the first index with values[index] >= target, or values.length if none exists. Do not mutate input. Implement binary search with a shrinking interval.',
`function solve(input) { const index = input.values.indexOf(input.target); return index < 0 ? input.values.length : index; }`,
`function solve(input) { let low = 0; let high = input.values.length; while (low < high) { const middle = low + Math.floor((high - low) / 2); if (input.values[middle] < input.target) low = middle + 1; else high = middle; } return low; }`,
[['empty',{values:[],target:4},0],['duplicates',{values:[2,4,4,7],target:4},1],['below all',{values:[2,4,7],target:1},0],['between',{values:[2,4,7],target:5},2],['above all',{values:[2,4,7],target:9},3],['negative',{values:[-5,-2,-2,3],target:-3},1],['single equal',{values:[6],target:6},0]],
['Use [low, high) with high initially equal to length.', 'Discard middle only when its value is too small; otherwise retain it as the upper boundary.'],
'Search a half-open candidate interval. Too-small midpoint values move low beyond that midpoint. Qualifying midpoint values move high to the midpoint. Both moves reduce the interval; when the boundaries meet, they identify the first qualifying or end position.')),
        lesson('simple-reference-algorithms', 'Using a simple reference to check an optimized solution',
`An optimized algorithm is easier to trust when a simpler independent method can check small cases. A brute-force reference may enumerate candidates directly, using more time but fewer clever assumptions. For a lower-bound query, a linear scan is a natural reference for binary search. Both implement the same contract, yet their different control flow makes it less likely that one boundary-update defect appears in both.

The example's scan returns the first qualifying index or the length. Its correctness follows directly from visiting indexes in increasing order and returning at the first success. The binary search from the previous lesson should agree with it for empty arrays, duplicates, gaps, and targets outside the data range. You can enumerate a modest set of short sorted arrays and targets rather than relying on nondeterministic random tests. Deterministic cases are easy to reproduce when a mismatch appears.

Agreement is evidence, not a proof that both implementations match the real requirement. If both use the wrong threshold, they may agree while violating the contract. Keep a few manually calculated fixtures that anchor the semantics independently. Also avoid using the production helper inside the reference, since that recreates shared failure modes. A reference implementation belongs in tests or reasoning tools when its slower cost is unsuitable for the main workload. This technique is especially valuable during optimization: preserve the public contract, compare against the simple baseline, and separately confirm that the optimized structure actually improves the intended cost.`,
`function linearLowerBound(values, target) {
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] >= target) return i;
  }
  return values.length;
}
// Independent small-case oracle for a binary-search implementation.`,
'Two implementations can agree on the same mistaken contract. Keep manually justified examples that establish what equality, duplicates, and absence are supposed to mean.',
'Transfer practice: propose six sorted arrays of length at most three that challenge lower-bound behavior. Choose targets below, equal to, between, and above values. Explain why the scan should not call a helper from the binary-search implementation.',
[
q('Why use a linear scan to check binary search on small inputs?', 'It implements the same contract through simpler, different control flow.', ['It guarantees both algorithms share every boundary update.', 'It is always faster on every input size.', 'It eliminates the need to specify sortedness.'], 'Independent control flow can expose optimized boundary defects while the small test size keeps the slower method practical.'),
q('Does agreement between two implementations prove the specification is correct?', 'No, both can encode the same mistaken interpretation.', ['Yes, matching results prove every requirement.', 'Only if both functions have the same name.', 'Yes, provided the arrays contain duplicates.'], 'Cross-checking implementations tests consistency, while manually reasoned fixtures and explicit requirements still establish the intended semantics.'),
q('Why avoid calling production logic from the reference oracle?', 'A shared defect can make actual and expected results wrong in the same way.', ['Functions cannot call other functions in tests.', 'Reference code must contain no loops.', 'Shared code automatically makes tests nondeterministic.'], 'The reference should supply independent evidence rather than reproduce the same internal computation being evaluated.'),
]),
        lesson('correctness-explanations', 'Explaining a solution so another person can check it',
`A useful solution explanation connects the contract, the algorithm's state, and the evidence. Start by stating what the function must return and which inputs it assumes. Then name the meaning of each important variable. Explain why each update preserves that meaning, why execution finishes, and how the final state implies the requested result. This structure is more informative than paraphrasing every line of code.

The example counts transitions between neighboring values. The state count means the number of unequal adjacent pairs in the processed prefix. Starting the index at one is correct here because each iteration compares the current element with its predecessor. That same starting index was a bug in the earlier summation example. Code patterns cannot be judged independently of their contract: a boundary choice is justified by what each iteration represents.

Testing adds concrete evidence to the explanation. Empty and singleton sequences have no adjacent pair; repeated equal values produce zero transitions; alternating values produce one transition per neighbor pair. A test suite should make those obligations visible. Complexity can then be stated from the traversal: n - 1 comparisons for nonempty input and a few scalar variables. Finally, record limitations rather than hiding them. The example compares primitive integer values with strict inequality; comparing nested records would require a chosen equality rule. A clear explanation makes those assumptions inspectable so a reviewer can challenge the right question instead of guessing at the author's intent.`,
`function countChanges(values) {
  let count = 0;
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] !== values[i - 1]) count += 1;
  }
  return count;
}
// [2, 2, 5, 5, 2] -> 2`,
'A loop starting at one is not inherently wrong. It is appropriate when each iteration represents a pair with a predecessor, and wrong when every element must be processed independently.',
'Retrieval practice: explain countChanges without reading its code line by line. State its invariant, termination argument, empty result, and cost. Then identify which part of the contract must change before comparing nested object values.',
[
q('Why does the adjacent-pair loop begin at index one?', 'Each iteration needs a current value and its existing predecessor.', ['The first value is always invalid.', 'JavaScript arrays start at index one.', 'Index zero can never participate in a comparison.'], 'The first pair consists of positions zero and one, so position one is the first valid current endpoint.'),
q('How many adjacent pairs are present in a nonempty sequence of length n?', 'n - 1.', ['n.', 'n squared.', 'Always two.'], 'Every position after the first contributes exactly one pair with its predecessor, giving one fewer pair than elements.'),
q('What should a correctness explanation include beyond example outputs?', 'State meaning, preservation, termination, and the connection to the output contract.', ['Only a line-by-line restatement of syntax.', 'Only the author’s confidence level.', 'Only the number of helper functions.'], 'Examples provide evidence, while an algorithm argument explains why its behavior follows for the entire stated input domain.'),
]),
      ]},
    ],
  },
];

// Supplementary language references; examples and teaching prose above are original.
const referenceByCourse = {
  'foundations-values-control': ['MDN logical AND reference', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Logical_AND'],
  'foundations-functions-state': ['MDN guide to functions', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions'],
  'foundations-data-transformations': ['MDN Array.map reference', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map'],
  'foundations-debugging-reasoning': ['Node.js assertion documentation', 'https://nodejs.org/api/assert.html'],
};
for (const course of courses) {
  const firstLab = course.modules.flatMap(module => module.lessons).find(item => item.lab);
  const [label, url] = referenceByCourse[course.key];
  firstLab.blocks.push({ type: 'prose', body: `Further reference: [${label}](${url}). Use the reference to check language or assertion behavior, then explain the worked example in your own words before attempting the lab.` });
}
