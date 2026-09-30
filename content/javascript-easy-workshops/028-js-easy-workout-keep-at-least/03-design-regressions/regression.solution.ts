export function workoutKeepAtLeast(values: number[], minimum: number): number[] {
  return values.filter((value) => value >= minimum);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        7,
        8,
        10
      ],
      8
    ],
    "expected": [
      8,
      10
    ]
  }
];
}
