export function temperatureStatusLabels(flags: boolean[]): string[] {
  return flags.map((flag) => (flag ? "yes" : "no"));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        true,
        false,
        true
      ]
    ],
    "expected": [
      "yes",
      "no",
      "yes"
    ]
  }
];
}
