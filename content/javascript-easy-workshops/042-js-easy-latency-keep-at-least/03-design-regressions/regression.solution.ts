export function latencyKeepAtLeast(values: number[], minimum: number): number[] {
  return values.filter((value) => value >= minimum);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        99,
        100,
        102
      ],
      100
    ],
    "expected": [
      100,
      102
    ]
  }
];
}
