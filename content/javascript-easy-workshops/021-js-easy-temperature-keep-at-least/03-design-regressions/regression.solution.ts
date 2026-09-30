export function temperatureKeepAtLeast(values: number[], minimum: number): number[] {
  return values.filter((value) => value >= minimum);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        4,
        5,
        7
      ],
      5
    ],
    "expected": [
      5,
      7
    ]
  }
];
}
