export function latencyCountAtLeast(values: number[], minimum: number): number {
  return values.filter((value) => value >= minimum).length;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        100,
        99,
        101
      ],
      100
    ],
    "expected": 2
  }
];
}
