export function orderStatusLabel(isActive: boolean): string {
  return isActive ? "Active" : "Inactive";
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
