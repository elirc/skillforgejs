export function workoutScaleValues(values: number[], factor: number): number[] {
  return values.map((value) => value * factor);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        1,
        2,
        3
      ],
      4
    ],
    "expected": [
      4,
      8,
      12
    ]
  }
];
}
