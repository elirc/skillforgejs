export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join("-");
}

export function regressionCases(): { args: unknown[]; expected: unknown }[] {
  return [];
}
