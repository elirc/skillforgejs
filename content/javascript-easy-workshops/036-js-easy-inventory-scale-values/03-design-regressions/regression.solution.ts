export function inventoryScaleValues(values: number[], factor: number): number[] {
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
      5
    ],
    "expected": [
      5,
      10,
      15
    ]
  }
];
}
