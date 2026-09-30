export function orderPageCount(totalItems: number, pageSize: number): number {
  return Math.ceil(totalItems / pageSize);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
