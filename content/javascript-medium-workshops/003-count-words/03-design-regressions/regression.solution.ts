export function countWords(sentence: string): number {
  const trimmed = sentence.trim();
  if (trimmed === "") return 0;
  return trimmed.split(/\s+/).length;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      "the quick brown fox"
    ],
    "expected": 4
  }
];
}
