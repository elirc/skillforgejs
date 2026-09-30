export function teamPageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
