export function latencyClampAll(values: number[], min: number, max: number): number[] {
  return values.map((value) => Math.min(Math.max(value, min), max));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        45,
        100,
        305
      ],
      50,
      300
    ],
    "expected": [
      50,
      100,
      300
    ]
  }
];
}
