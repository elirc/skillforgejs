export function temperatureClampAll(values: number[], min: number, max: number): number[] {
  return values.map((value) => Math.min(Math.max(value, min), max));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        -15,
        5,
        30
      ],
      -10,
      25
    ],
    "expected": [
      -10,
      5,
      25
    ]
  }
];
}
