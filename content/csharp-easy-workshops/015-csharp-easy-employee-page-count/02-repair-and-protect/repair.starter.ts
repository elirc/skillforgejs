export function employeePageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
