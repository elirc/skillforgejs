export function filterPassingScores(scores: number[], passingScore: number): number[] {
  return scores.filter((score) => score >= passingScore);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        60,
        61,
        59
      ],
      60
    ],
    "expected": [
      60,
      61
    ]
  }
];
}
