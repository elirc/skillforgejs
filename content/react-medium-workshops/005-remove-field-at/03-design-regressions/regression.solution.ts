export function removeFieldAt(fields: string[], indexToRemove: number): string[] {
  return fields.filter((_, index) => index !== indexToRemove);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        "a",
        "b",
        "c"
      ],
      1
    ],
    "expected": [
      "a",
      "c"
    ]
  }
];
}
