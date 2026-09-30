type Invoice = { amount: number };

export function invoiceTotalAmount(items: Invoice[]): number {
  return items.reduce((total, item) => total + item.amount, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "amount": 10
        },
        {
          "amount": 15
        }
      ]
    ],
    "expected": 25
  }
];
}
