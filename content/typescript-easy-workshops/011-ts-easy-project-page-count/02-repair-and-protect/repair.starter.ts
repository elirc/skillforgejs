export function projectPageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
