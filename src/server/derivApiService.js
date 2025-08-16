// Deriv API Service with provided credentials
export class DerivAPIService {
  constructor() {
    this.ws = null;
    this.isConnected = false;
    this.priceCallbacks = new Map();
    this.priceHistory = new Map();
    this.availableSymbols = [];
    this.appId = '80727'; // Provided Deriv API app ID
  }

  connect() {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(`wss://ws.binaryws.com/websockets/v3?app_id=${this.appId}`);
        
        this.ws.onopen = () => {
          this.isConnected = true;
          console.log('Connected to Deriv API with app ID:', this.appId);
          this.fetchAvailableSymbols();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error('Error parsing message:', error);
          }
        };

        this.ws.onclose = () => {
          this.isConnected = false;
          console.log('Disconnected from Deriv API');
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  fetchAvailableSymbols() {
    if (this.ws && this.isConnected) {
      // Get active symbols
      this.ws.send(JSON.stringify({
        active_symbols: 'brief',
        product_type: 'basic'
      }));
    }
  }

  handleMessage(message) {
    if (message.tick) {
      const { symbol, quote } = message.tick;
      if (this.priceCallbacks.has(symbol)) {
        this.priceCallbacks.get(symbol)(quote);
        
        // Store price history
        if (!this.priceHistory.has(symbol)) {
          this.priceHistory.set(symbol, []);
        }
        const history = this.priceHistory.get(symbol);
        history.push(quote);
        
        // Keep only last 500 prices
        if (history.length > 500) {
          history.shift();
        }
      }
    } else if (message.active_symbols) {
      // Handle available symbols response
      this.availableSymbols = message.active_symbols.map(symbol => ({
        symbol: symbol.symbol,
        display_name: symbol.display_name,
        market: symbol.market,
        market_display_name: symbol.market_display_name
      }));
      console.log('Available symbols loaded:', this.availableSymbols.length);
    }
  }

  subscribeToPrice(symbol, callback) {
    this.priceCallbacks.set(symbol, callback);
    
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify({
        ticks: symbol,
        subscribe: 1
      }));
    }
  }

  unsubscribeFromPrice(symbol) {
    this.priceCallbacks.delete(symbol);
    
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify({
        forget_all: 'ticks'
      }));
    }
  }

  getAvailableSymbols() {
    return this.availableSymbols;
  }

  getCurrentPrice(symbol) {
    const history = this.priceHistory.get(symbol);
    return history ? history[history.length - 1] || null : null;
  }

  getPriceHistoryForSymbol(symbol) {
    return this.priceHistory.get(symbol) || [];
  }

  isConnectionActive() {
    return this.isConnected;
  }
}

// Export singleton instance
export const derivApiService = new DerivAPIService();
