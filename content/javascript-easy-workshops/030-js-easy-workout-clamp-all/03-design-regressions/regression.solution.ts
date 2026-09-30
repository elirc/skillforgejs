export function workoutClampAll(values: number[], min: number, max: number): number[] {
  return values.map((value) => Math.min(Math.max(value, min), max));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        -4,
        8,
        25
      ],
      1,
      20
    ],
    "expected": [
      1,
      8,
      20
    ]
  }
];
}
