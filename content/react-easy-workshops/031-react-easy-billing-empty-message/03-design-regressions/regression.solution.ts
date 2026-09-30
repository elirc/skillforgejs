export function billingEmptyMessage(count: number): string {
  return count === 0 ? "No billing items" : "";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      0
    ],
    "expected": "No billing items"
  }
];
}
