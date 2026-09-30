export function runningTotal(numbers: number[]): number[] {
  const totals: number[] = [];
  let sum = 0;

  for (const number of numbers) {
    sum += number;
    totals.push(sum);
  }

  return totals;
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
      ]
    ],
    "expected": [
      1,
      3,
      6,
      10
    ]
  }
];
}
