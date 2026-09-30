type ProjectValue = { value: number };

export function projectTotalValue(items: ProjectValue[]): number {
  return items.reduce((total, item) => total + item.value, 0);
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
