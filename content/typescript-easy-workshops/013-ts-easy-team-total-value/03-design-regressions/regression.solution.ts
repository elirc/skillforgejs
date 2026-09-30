type TeamValue = { value: number };

export function teamTotalValue(items: TeamValue[]): number {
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
