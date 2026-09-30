export function slugifyTitle(title: string): string {
  return title
    .toUpperCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join("-");
}
