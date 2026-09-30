type CartLine = { quantity: number; unitPrice: number };

export function calculateCartTotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.quantity * line.unitPrice, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "quantity": 3,
          "unitPrice": 2.5
        }
      ]
    ],
    "expected": 7.5
  }
];
}
