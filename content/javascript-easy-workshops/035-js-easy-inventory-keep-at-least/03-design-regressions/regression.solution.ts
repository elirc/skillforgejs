export function inventoryKeepAtLeast(values: number[], minimum: number): number[] {
  return values.filter((value) => value >= minimum);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        9,
        10,
        12
      ],
      10
    ],
    "expected": [
      10,
      12
    ]
  }
];
}
