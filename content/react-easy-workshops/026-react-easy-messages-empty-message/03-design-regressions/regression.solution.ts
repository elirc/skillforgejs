export function messagesEmptyMessage(count: number): string {
  return count === 0 ? "No messages items" : "";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      0
    ],
    "expected": "No messages items"
  }
];
}
