export function rotateArray(values: number[], k: number): number[] {
  if (values.length === 0) return [];
  const steps = k % values.length;
  if (steps === 0) return [...values];
  return [...values.slice(-steps), ...values.slice(0, -steps)];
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
      4,
      5,
      1,
      2,
      3
    ]
  }
];
}
