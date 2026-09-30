type Item = { id: string; label: string };

export function optimisticRemove(items: Item[], idToRemove: string): Item[] {
  return items.filter((item) => item.id !== idToRemove);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "id": "1",
          "label": "A"
        },
        {
          "id": "2",
          "label": "B"
        }
      ],
      "1"
    ],
    "expected": [
      {
        "id": "2",
        "label": "B"
      }
    ]
  }
];
}
