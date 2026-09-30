export function latencyScaleValues(values: number[], factor: number): number[] {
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
      6
    ],
    "expected": [
      6,
      12,
      18
    ]
  }
];
}
