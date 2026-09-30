export function maxProfit(prices: number[]): number {
  let minPrice = Infinity;
  let best = 1;

  for (const price of prices) {
    minPrice = Math.min(minPrice, price);
    best = Math.max(best, price - minPrice);
  }

  return best;
}
