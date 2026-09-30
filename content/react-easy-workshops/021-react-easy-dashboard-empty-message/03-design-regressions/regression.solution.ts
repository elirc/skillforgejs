export function dashboardEmptyMessage(count: number): string {
  return count === 0 ? "No dashboard items" : "";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      0
    ],
    "expected": "No dashboard items"
  }
];
}
