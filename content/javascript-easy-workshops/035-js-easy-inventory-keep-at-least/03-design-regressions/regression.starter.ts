export function inventoryKeepAtLeast(values: number[], minimum: number): number[] {
  return values.filter((value) => value >= minimum);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
