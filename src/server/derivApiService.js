import { derivApiClient } from './derivApiClient-fixed';

export const derivApiService = {
  async getActiveSymbols() {
    try {
      await derivApiClient.connect();
      const response = await derivApiClient.getActiveSymbols();
      return response.active_symbols || [];
    } catch (error) {
      console.error('Error fetching active symbols:', error);
      return [];
    }
  },

  async getPriceHistory(symbol: string, timeframe: string, limit: number) {
    try {
      await derivApiClient.connect();
      const response = await derivApiClient.getPriceHistory(symbol, timeframe, limit);
      return response.tick_history?.ticks || [];
    } catch (error) {
      console.error('Error fetching price history:', error);
      return [];
    }
  },

  async getSymbolDetails(symbol: string) {
    try {
      await derivApiClient.connect();
      const response = await derivApiClient.getSymbolDetails(symbol);
      return response.active_symbols?.find((s: any) => s.symbol === symbol) || null;
    } catch (error) {
      console.error('Error fetching symbol details:', error);
      return null;
    }
  },

  async getActiveSymbols() {
    try {
      await derivApiClient.connect();
      const response = await derivApiClient.getActiveSymbols();
      return response.active_symbols || [];
    } catch (error) {
      console.error('Error fetching active symbols:', error);
      return [];
    }
  }
};
