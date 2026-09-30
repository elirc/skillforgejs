export function quizCountAtLeast(values: number[], minimum: number): number {
  return values.filter((value) => value >= minimum).length;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        80,
        79,
        81
      ],
      80
    ],
    "expected": 2
  }
];
}
