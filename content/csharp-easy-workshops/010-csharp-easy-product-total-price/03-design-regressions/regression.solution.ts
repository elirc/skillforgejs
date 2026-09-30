type Product = { price: number };

export function productTotalPrice(items: Product[]): number {
  return items.reduce((total, item) => total + item.price, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "price": 10
        },
        {
          "price": 15
        }
      ]
    ],
    "expected": 25
  }
];
}
