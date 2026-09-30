export function invoicePageCount(totalItems: number, pageSize: number): number {
  return Math.floor(totalItems / pageSize);
}
