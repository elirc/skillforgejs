export function workspacePageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
