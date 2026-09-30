export function readonlyTotal(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        1,
        2,
        3
      ]
    ],
    "expected": 6
  }
];
}
