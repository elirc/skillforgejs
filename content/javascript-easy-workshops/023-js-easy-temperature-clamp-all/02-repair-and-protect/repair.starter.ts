export function temperatureClampAll(values: number[], min: number, max: number): number[] {
  return values.map((value) => Math.max(Math.max(value, min), max));
}
