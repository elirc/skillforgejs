export function inventoryClampAll(values: number[], min: number, max: number): number[] {
  return values.map((value) => Math.min(Math.max(value, min), max));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        -5,
        10,
        35
      ],
      0,
      30
    ],
    "expected": [
      0,
      10,
      30
    ]
  }
];
}
