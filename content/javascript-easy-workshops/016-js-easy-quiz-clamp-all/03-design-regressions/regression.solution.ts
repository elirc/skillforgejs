export function quizClampAll(values: number[], min: number, max: number): number[] {
  return values.map((value) => Math.min(Math.max(value, min), max));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        45,
        80,
        105
      ],
      50,
      100
    ],
    "expected": [
      50,
      80,
      100
    ]
  }
];
}
