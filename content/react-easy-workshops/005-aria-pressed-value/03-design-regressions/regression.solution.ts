export function ariaPressedValue(pressed: boolean): string {
  return pressed ? "true" : "false";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      true
    ],
    "expected": "true"
  }
];
}
