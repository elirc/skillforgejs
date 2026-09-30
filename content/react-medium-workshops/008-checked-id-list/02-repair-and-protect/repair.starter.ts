export function checkedIdList(selectedIds: string[], id: string, checked: boolean): string[] {
  if (checked) return selectedIds.includes(id) ? [...selectedIds, id] : selectedIds;
  return selectedIds.filter((selectedId) => selectedId !== id);
}
