export function orderPageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
