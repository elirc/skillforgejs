export function sumArray(numbers: number[]): number {
  return numbers.reduce((total, value) => total + value, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
