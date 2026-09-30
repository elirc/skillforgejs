export function inventoryCountAtLeast(values: number[], minimum: number): number {
  return values.filter((value) => value >= minimum).length;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        10,
        9,
        11
      ],
      10
    ],
    "expected": 2
  }
];
}
