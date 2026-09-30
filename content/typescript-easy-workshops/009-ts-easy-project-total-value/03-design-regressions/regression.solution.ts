type ProjectValue = { value: number };

export function projectTotalValue(items: ProjectValue[]): number {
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
