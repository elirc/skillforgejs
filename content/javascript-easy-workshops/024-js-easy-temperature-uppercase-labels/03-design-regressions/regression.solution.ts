export function temperatureUppercaseLabels(labels: string[]): string[] {
  return labels.map((label) => label.toUpperCase());
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        "open",
        "Done"
      ]
    ],
    "expected": [
      "OPEN",
      "DONE"
    ]
  }
];
}
