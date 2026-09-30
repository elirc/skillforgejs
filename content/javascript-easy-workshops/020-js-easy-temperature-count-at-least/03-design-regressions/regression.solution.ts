export function temperatureCountAtLeast(values: number[], minimum: number): number {
  return values.filter((value) => value >= minimum).length;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        5,
        4,
        6
      ],
      5
    ],
    "expected": 2
  }
];
}
