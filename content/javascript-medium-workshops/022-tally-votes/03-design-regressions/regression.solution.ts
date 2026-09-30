export function tallyVotes(votes: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const vote of votes) {
    counts[vote] = (counts[vote] ?? 0) + 1;
  }
  return counts;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        "Ada",
        "Grace",
        "Ada"
      ]
    ],
    "expected": {
      "Ada": 2,
      "Grace": 1
    }
  }
];
}
