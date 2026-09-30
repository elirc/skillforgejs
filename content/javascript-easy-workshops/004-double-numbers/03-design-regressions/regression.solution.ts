export function doubleNumbers(numbers: number[]): number[] {
  return numbers.map((number) => number * 2);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      [
        1,
        2,
        3
      ]
    ],
    "expected": [
      2,
      4,
      6
    ]
  }
];
}
