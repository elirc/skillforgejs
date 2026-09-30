type ListItem = { id?: string | number; label: string };

export function buildListKeys(items: ListItem[]): string[] {
  return items.map((item, index) => (item.id === undefined ? String(item.id) : `fallback-${index}`));
}
