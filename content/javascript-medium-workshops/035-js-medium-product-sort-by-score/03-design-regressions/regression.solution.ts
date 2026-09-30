type ScoredItem = { id: string; score: number };

export function productSortByScore(items: ScoredItem[]): ScoredItem[] {
  return [...items].sort((a, b) => b.score - a.score);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        {
          "id": "a",
          "score": 2
        },
        {
          "id": "b",
          "score": 5
        },
        {
          "id": "c",
          "score": 3
        }
      ]
    ],
    "expected": [
      {
        "id": "b",
        "score": 5
      },
      {
        "id": "c",
        "score": 3
      },
      {
        "id": "a",
        "score": 2
      }
    ]
  }
];
}
