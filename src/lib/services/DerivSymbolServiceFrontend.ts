import { DerivSymbol } from './DerivSymbolService';

// Frontend-optimized Deriv Symbol Service
// Uses WebSocket for real-time data and provides reactive updates

export interface FrontendSymbol extends DerivSymbol {
  category: string;
  isPopular: boolean;
  isScalping: boolean;
  isDayTrading: boolean;
  isSwingTrading: boolean;
}

export interface SymbolCategory {
  name: string;
  symbols: FrontendSymbol[];
  count: number;
}

export class DerivSymbolServiceFrontend {
  private static instance: DerivSymbolServiceFrontend;
  private symbols: FrontendSymbol[] = [];
  private categories: Map<string, SymbolCategory> = new Map();
  private subscribers: Set<(symbols: FrontendSymbol[]) => void> = new Set();
  private ws: WebSocket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  private constructor() {}

  public static getInstance(): DerivSymbolServiceFrontend {
    if (!DerivSymbolServiceFrontend.instance) {
      DerivSymbolServiceFrontend.instance = new DerivSymbolServiceFrontend();
    }
    return DerivSymbolServiceFrontend.instance;
  }

  /**
   * Connect to Deriv WebSocket and load symbols
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket('wss://ws.derivws.com/websockets/v3?app_id=80727');
        
        this.ws.onopen = () => {
          console.log('✅ Connected to Deriv WebSocket');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.loadSymbols();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const response = JSON.parse(event.data);
            if (response.active_symbols) {
              this.processSymbols(response.active_symbols);
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        this.ws.onclose = () => {
          console.log('🔌 WebSocket connection closed');
          this.isConnected = false;
          this.handleReconnection();
        };

        this.ws.onerror = (error) => {
          console.error('❌ WebSocket error:', error);
          reject(error);
        };

      } catch (error) {
        console.error('❌ Failed to connect:', error);
        reject(error);
      }
    });
  }

  /**
   * Load symbols from Deriv API
   */
  private loadSymbols(): void {
    if (!this.ws || !this.isConnected) {
      console.error('WebSocket not connected');
      return;
    }

    const request = {
      active_symbols: 'brief',
      product_type: 'basic',
      req_id: 1
    };

    this.ws.send(JSON.stringify(request));
  }

  /**
   * Process and enhance symbols with frontend metadata
   */
  private processSymbols(rawSymbols: any[]): void {
    this.symbols = rawSymbols.map(symbol => ({
      ...symbol,
      category: this.categorizeSymbol(symbol),
      isPopular: this.isPopularSymbol(symbol.symbol),
      isScalping: this.isScalpingSymbol(symbol.symbol),
      isDayTrading: this.isDayTradingSymbol(symbol.symbol),
      isSwingTrading: this.isSwingTradingSymbol(symbol.symbol)
    }));

    this.organizeCategories();
    this.notifySubscribers();
  }

  /**
   * Categorize symbols for frontend use
   */
  private categorizeSymbol(symbol: DerivSymbol): string {
    const symbolMap: { [key: string]: string } = {
      'R_': 'Volatility Indices',
      'CRASH': 'Crash Indices',
      'BOOM': 'Boom Indices',
      'frx': 'Forex',
      'cry': 'Cryptocurrency',
      'OTC': 'OTC Indices'
    };

    for (const prefix in symbolMap) {
      if (symbol.symbol.startsWith(prefix)) {
        return symbolMap[prefix];
      }
    }

    return symbol.market_display_name || symbol.market;
  }

  /**
   * Check if symbol is popular - expanded to include more symbols
   */
  private isPopularSymbol(symbolCode: string): boolean {
    const popularSymbols = [
      'R_10', 'R_25', 'R_50', 'R_75', 'R_100', 'RDBEAR', 'RDBULL',
      'frxEURUSD', 'frxGBPUSD', 'frxUSDJPY', 'frxAUDUSD', 'frxUSDCAD', 'frxUSDCHF',
      'cryBTCUSD', 'cryETHUSD', 'cryLTCUSD', 'cryXRPUSD',
      'BOOM500', 'BOOM1000', 'CRASH500', 'CRASH1000',
      'frxXAUUSD', 'frxXAGUSD'
    ];
    return popularSymbols.includes(symbolCode);
  }

  /**
   * Check if symbol is suitable for scalping - include all volatility indices
   */
  private isScalpingSymbol(symbolCode: string): boolean {
    return symbolCode.startsWith('R_') || 
           symbolCode.startsWith('cry') ||
           symbolCode.includes('BOOM') || 
           symbolCode.includes('CRASH');
  }

  /**
   * Check if symbol is suitable for day trading - include major forex pairs
   */
  private isDayTradingSymbol(symbolCode: string): boolean {
    return symbolCode.startsWith('frx') || 
           symbolCode.startsWith('cry') ||
           symbolCode.includes('OTC');
  }

  /**
   * Check if symbol is suitable for swing trading - include most symbols
   */
  private isSwingTradingSymbol(symbolCode: string): boolean {
    return !symbolCode.includes('R_10') && !symbolCode.includes('R_25');
  }

  /**
   * Organize symbols into categories
   */
  private organizeCategories(): void {
    this.categories.clear();
    
    this.symbols.forEach(symbol => {
      const categoryName = symbol.category;
      
      if (!this.categories.has(categoryName)) {
        this.categories.set(categoryName, {
          name: categoryName,
          symbols: [],
          count: 0
        });
      }
      
      this.categories.get(categoryName)!.symbols.push(symbol);
      this.categories.get(categoryName)!.count++;
    });
  }

  /**
   * Subscribe to symbol updates
   */
  subscribe(callback: (symbols: FrontendSymbol[]) => void): () => void {
    this.subscribers.add(callback);
    
    // Return unsubscribe function
    return () => {
      this.subscribers.delete(callback);
    };
  }

  /**
   * Notify all subscribers of changes
   */
  private notifySubscribers(): void {
    this.subscribers.forEach(callback => {
      callback(this.symbols);
    });
  }

  /**
   * Get all symbols
   */
  getAllSymbols(): FrontendSymbol[] {
    return this.symbols;
  }

  /**
   * Get symbols by category
   */
  getSymbolsByCategory(category: string): FrontendSymbol[] {
    return this.symbols.filter(symbol => symbol.category === category);
  }

  /**
   * Get all categories
   */
  getCategories(): SymbolCategory[] {
    return Array.from(this.categories.values());
  }

  /**
   * Search symbols
   */
  searchSymbols(query: string): FrontendSymbol[] {
    const lowerQuery = query.toLowerCase();
    return this.symbols.filter(symbol => 
      symbol.display_name.toLowerCase().includes(lowerQuery) ||
      symbol.symbol.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get popular symbols
   */
  getPopularSymbols(): FrontendSymbol[] {
    return this.symbols.filter(symbol => symbol.isPopular);
  }

  /**
   * Get scalping symbols
   */
  getScalpingSymbols(): FrontendSymbol[] {
    return this.symbols.filter(symbol => symbol.isScalping);
  }

  /**
   * Get day trading symbols
   */
  getDayTradingSymbols(): FrontendSymbol[] {
    return this.symbols.filter(symbol => symbol.isDayTrading);
  }

  /**
   * Get swing trading symbols
   */
  getSwingTradingSymbols(): FrontendSymbol[] {
    return this.symbols.filter(symbol => symbol.isSwingTrading);
  }

  /**
   * Get symbol by code
   */
  getSymbol(symbolCode: string): FrontendSymbol | undefined {
    return this.symbols.find(symbol => symbol.symbol === symbolCode);
  }

  /**
   * Handle reconnection
   */
  private handleReconnection(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 Reconnecting... Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
      
      setTimeout(() => {
        this.connect().catch(console.error);
      }, 2000 * this.reconnectAttempts);
    }
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.isConnected = false;
    }
  }

  /**
   * Check if connected
   */
  isServiceConnected(): boolean {
    return this.isConnected;
  }
}

// Export singleton instance
export const derivSymbolServiceFrontend = DerivSymbolServiceFrontend.getInstance();
