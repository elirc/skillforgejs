export function productPageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
