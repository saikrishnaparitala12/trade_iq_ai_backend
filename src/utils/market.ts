const quotes: Record<string, { price: number; change: number }> = {
  "BTC/USD": { price: 64280, change: 2.4 },
  "ETH/USD": { price: 3418, change: 1.8 },
  "SOL/USD": { price: 142.6, change: 4.1 },
  NVDA: { price: 132.4, change: 3.2 },
  TSLA: { price: 248.3, change: -1.4 },
  AAPL: { price: 218.5, change: 0.6 },
  "XAU/USD": { price: 2340, change: 0.9 },
  "EUR/USD": { price: 1.0842, change: -0.2 },
};

export function quoteForSymbol(symbol: string) {
  const normalized = symbol.toUpperCase();
  const direct = quotes[normalized];
  if (direct) return direct;

  const seed = [...normalized].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const price = Math.round((25 + (seed % 900) + (seed % 17) / 10) * 100) / 100;
  const change = Math.round((((seed % 120) - 60) / 10) * 10) / 10;
  return { price, change };
}
