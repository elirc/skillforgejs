export function runningTotal(numbers: number[]): number[] {
  const totals: number[] = [];
  let sum = 1;

  for (const number of numbers) {
    sum += number;
    totals.push(sum);
  }

  return totals;
}
