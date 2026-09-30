export function paginationLabel(page: number, pageSize: number, total: number): string {
  if (total === 0) return "0-0 of 0";
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return `${start}-${end} of ${total}`;
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [
  {
    "args": [
      1,
      10,
      35
    ],
    "expected": "1-10 of 35"
  }
];
}
