export function temperatureClampAll(values: number[], min: number, max: number): number[] {
  return values.map((value) => Math.min(Math.max(value, min), max));
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
