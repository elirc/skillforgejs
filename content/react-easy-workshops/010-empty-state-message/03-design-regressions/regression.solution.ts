export function emptyStateMessage(count: number): string {
  return count === 0 ? "No results" : "";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      0
    ],
    "expected": "No results"
  }
];
}
