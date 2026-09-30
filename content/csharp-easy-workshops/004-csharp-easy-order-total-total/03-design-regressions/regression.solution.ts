type Order = { total: number };

export function orderTotalTotal(items: Order[]): number {
  return items.reduce((total, item) => total + item.total, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "total": 10
        },
        {
          "total": 15
        }
      ]
    ],
    "expected": 25
  }
];
}
