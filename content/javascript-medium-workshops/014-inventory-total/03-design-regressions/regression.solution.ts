type InventoryItem = { quantity: number; price: number };

export function inventoryTotal(items: InventoryItem[]): number {
  return items.reduce((total, item) => total + item.quantity * item.price, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "quantity": 2,
          "price": 5
        },
        {
          "quantity": 3,
          "price": 4
        }
      ]
    ],
    "expected": 22
  }
];
}
