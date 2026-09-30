export function productMergeCounts(left: Record<string, number>, right: Record<string, number>): Record<string, number> {
  const merged: Record<string, number> = { ...left };
  for (const [key, value] of Object.entries(right)) {
    merged[key] = (merged[key] ?? 0) + value;
  }
  return merged;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      {
        "open": 2,
        "done": 1
      },
      {
        "open": 3,
        "blocked": 4
      }
    ],
    "expected": {
      "open": 5,
      "done": 1,
      "blocked": 4
    }
  }
];
}
