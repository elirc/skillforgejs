export function countVowels(text: string): number {
  let count = 0;
  for (const char of text.toLowerCase()) {
    if ("aeiou".includes(char)) count += 1;
  }
  return count;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "education"
    ],
    "expected": 5
  }
];
}
