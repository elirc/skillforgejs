export function profileEmptyMessage(count: number): string {
  return count === 0 ? "No profile items" : "";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      0
    ],
    "expected": "No profile items"
  }
];
}
