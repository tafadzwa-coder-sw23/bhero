import WebSocket from 'ws';

interface DerivPriceTick {
  tick: {
    ask: number;
    bid: number;
    epoch: number;
    quote: number;
    symbol: string;
  };
}

interface DerivConnection {
  ws: WebSocket;
  isConnected: boolean;
  subscribeToSymbol: (symbol: string) => void;
  unsubscribeFromSymbol: (symbol: string) => void;
  getPriceHistory: (symbol: string, count: number) => Promise<number[]>;
}

export class DerivAPIService {
  private ws: WebSocket | null = null;
  private isConnected = false;
  private priceCallbacks: Map<string, (price: number) => void> = new Map();
  private priceHistory: Map<string, number[]> = new Map();

  constructor(private appId: string = '1089') {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket('wss://ws.binaryws.com/websockets/v3?app_id=' + this.appId);
        
        this.ws.on('open', () => {
          this.isConnected = true;
          console.log('Connected to Deriv API');
          resolve();
        });

        this.ws.on('message', (data: WebSocket.Data) => {
          try {
            const message = JSON.parse(data.toString());
            this.handleMessage(message);
          } catch (error) {
            console.error('Error parsing message:', error);
          }
        });

        this.ws.on('close', () => {
          this.isConnected = false;
          console.log('Disconnected from Deriv API');
        });

        this.ws.on('error', (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.isConnected = false;
    }
  }

  private handleMessage(message: any) {
    if (message.tick) {
      const { symbol, quote } = message.tick;
      if (this.priceCallbacks.has(symbol)) {
        this.priceCallbacks.get(symbol)!(quote);
        
        // Store price history
        if (!this.priceHistory.has(symbol)) {
          this.priceHistory.set(symbol, []);
        }
        const history = this.priceHistory.get(symbol)!;
        history.push(quote);
        
        // Keep only last 500 prices
        if (history.length > 500) {
          history.shift();
        }
      }
    }
  }

  subscribeToPrice(symbol: string, callback: (price: number) => void) {
    this.priceCallbacks.set(symbol, callback);
    
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify({
        ticks: symbol,
        subscribe: 1
      }));
    }
  }

  unsubscribeFromPrice(symbol: string) {
    this.priceCallbacks.delete(symbol);
    
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify({
        forget_all: 'ticks'
      }));
    }
  }

  async getPriceHistory(symbol: string, count: number = 100): Promise<number[]> {
    return new Promise((resolve, reject) => {
      if (!this.ws || !this.isConnected) {
        reject(new Error('Not connected to Deriv API'));
        return;
      }

      const requestId = Math.random().toString(36).substr(2, 9);
      
      const handleHistoryResponse = (data: WebSocket.Data) => {
        try {
          const message = JSON.parse(data.toString());
          
          if (message.msg_type === 'history' && message.echo_req?.req_id === requestId) {
            const prices = message.history.prices.map((p: any) => p.close);
            resolve(prices);
            this.ws!.removeListener('message', handleHistoryResponse);
          }
        } catch (error) {
          reject(error);
          this.ws!.removeListener('message', handleHistoryResponse);
        }
      };

      this.ws.on('message', handleHistoryResponse);

      this.ws.send(JSON.stringify({
        history: 1,
        ticks_history: symbol,
        style: 'candles',
        count: count,
        end: 'latest',
        req_id: requestId
      }));
    });
  }

  getCurrentPrice(symbol: string): number | null {
    const history = this.priceHistory.get(symbol);
    return history ? history[history.length - 1] || null : null;
  }

  getPriceHistoryForSymbol(symbol: string): number[] {
    return this.priceHistory.get(symbol) || [];
  }

  isConnectionActive(): boolean {
    return this.isConnected;
  }
}

// Export singleton instance
export const derivApiService = new DerivAPIService();
