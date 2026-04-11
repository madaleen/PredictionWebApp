export interface PricePoint {
  time: string;
  price: number;
}

export const priceApi = {
  /**
   * Fetches the last 24 hours of price history (hourly) from Binance Public API.
   * Symbols: BTCUSDT, DOTUSDT, ETHUSDT, etc.
   */
  getHistory: async (symbol: string): Promise<PricePoint[]> => {
    try {
      const pair = symbol.toUpperCase().endsWith("USDT")
        ? symbol.toUpperCase()
        : `${symbol.toUpperCase()}USDT`;
      const response = await fetch(
        `https://api.binance.com/api/v3/klines?symbol=${pair}&interval=1h&limit=24`,
      );

      if (!response.ok) throw new Error("Failed to fetch price data");

      const data = await response.json();
      return data.map((d: any) => ({
        time: new Date(d[0]).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        price: parseFloat(d[4]), // Closing price
      }));
    } catch (err) {
      console.error("Price API Error:", err);
      return [];
    }
  },

  /**
   * Fetches the current ticker price.
   */
  getCurrentPrice: async (symbol: string): Promise<number | null> => {
    try {
      const pair = symbol.toUpperCase().endsWith("USDT")
        ? symbol.toUpperCase()
        : `${symbol.toUpperCase()}USDT`;
      const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${pair}`);

      if (!response.ok) return null;

      const data = await response.json();
      return parseFloat(data.price);
    } catch {
      return null;
    }
  },
};
