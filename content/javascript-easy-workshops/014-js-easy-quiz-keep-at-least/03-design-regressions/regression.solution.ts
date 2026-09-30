export function quizKeepAtLeast(values: number[], minimum: number): number[] {
  return values.filter((value) => value >= minimum);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        79,
        80,
        82
      ],
      80
    ],
    "expected": [
      80,
      82
    ]
  }
];
}
