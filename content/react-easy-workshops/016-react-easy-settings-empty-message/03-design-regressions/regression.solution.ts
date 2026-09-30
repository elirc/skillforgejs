export function settingsEmptyMessage(count: number): string {
  return count === 0 ? "No settings items" : "";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      0
    ],
    "expected": "No settings items"
  }
];
}
