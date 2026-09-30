export function workoutCountAtLeast(values: number[], minimum: number): number {
  return values.filter((value) => value >= minimum).length;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        8,
        7,
        9
      ],
      8
    ],
    "expected": 2
  }
];
}
