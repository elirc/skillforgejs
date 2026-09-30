export function customerPageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
