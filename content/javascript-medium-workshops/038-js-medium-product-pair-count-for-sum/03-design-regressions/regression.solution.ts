export function productPairCountForSum(values: number[], target: number): number {
  const seen = new Map<number, number>();
  let pairs = 0;
  for (const value of values) {
    pairs += seen.get(target - value) ?? 0;
    seen.set(value, (seen.get(value) ?? 0) + 1);
  }
  return pairs;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        1,
        2,
        3,
        4
      ],
      5
    ],
    "expected": 2
  }
];
}
