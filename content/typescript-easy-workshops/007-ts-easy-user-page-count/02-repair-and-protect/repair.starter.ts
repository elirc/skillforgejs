export function userPageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
