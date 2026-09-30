export function chunk(items: number[], size: number): number[][] {
  const groups: number[][] = [];
  for (let i = 0; i < items.length; i += size) {
    groups.push(items.slice(i, i + size));
  }
  return groups;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        1,
        2,
        3,
        4,
        5
      ],
      2
    ],
    "expected": [
      [
        1,
        2
      ],
      [
        3,
        4
      ],
      [
        5
      ]
    ]
  }
];
}
