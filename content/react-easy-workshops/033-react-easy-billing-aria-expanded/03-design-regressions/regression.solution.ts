export function billingAriaExpanded(expanded: boolean): string {
  return expanded ? "true" : "false";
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
