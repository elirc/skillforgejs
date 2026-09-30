export function accountPageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
