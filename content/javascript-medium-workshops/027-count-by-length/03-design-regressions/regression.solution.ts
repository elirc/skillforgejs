export function countByLength(words: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const word of words) {
    const key = String(word.length);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        "hi",
        "cat",
        "dog",
        "tree"
      ]
    ],
    "expected": {
      "2": 1,
      "3": 2,
      "4": 1
    }
  }
];
}
