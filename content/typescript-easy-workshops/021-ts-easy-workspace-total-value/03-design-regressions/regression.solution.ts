type WorkspaceValue = { value: number };

export function workspaceTotalValue(items: WorkspaceValue[]): number {
  return items.reduce((total, item) => total + item.value, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "value": 3
        },
        {
          "value": 7
        }
      ]
    ],
    "expected": 10
  }
];
}
