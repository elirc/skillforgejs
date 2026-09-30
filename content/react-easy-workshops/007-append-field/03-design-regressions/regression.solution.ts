export function appendField(fields: string[], value: string): string[] {
  return [...fields, value];
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        "a"
      ],
      "b"
    ],
    "expected": [
      "a",
      "b"
    ]
  }
];
}
