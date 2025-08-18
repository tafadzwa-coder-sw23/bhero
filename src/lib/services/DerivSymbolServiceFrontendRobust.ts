import { DerivSymbol } from './DerivSymbolService';

// Robust Frontend Deriv Symbol Service
// Handles WebSocket connection issues gracefully with fallback data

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

export class DerivSymbolServiceFrontendRobust {
  private static instance: DerivSymbolServiceFrontendRobust;
  private symbols: FrontendSymbol[] = [];
  private categories: Map<string, SymbolCategory> = new Map();
  private subscribers: Set<(symbols: FrontendSymbol[]) => void> = new Set();
  private isConnected = false;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): DerivSymbolServiceFrontendRobust {
    if (!DerivSymbolServiceFrontendRobust.instance) {
      DerivSymbolServiceFrontendRobust.instance = new DerivSymbolServiceFrontendRobust();
    }
    return DerivSymbolServiceFrontendRobust.instance;
  }

  /**
   * Initialize and load symbols with fallback handling
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Try to load from saved data first
      await this.loadFromLocalStorage();
      
      if (this.symbols.length === 0) {
        // Try WebSocket connection
        await this.connectWebSocket();
      }
      
      if (this.symbols.length === 0) {
        // Use built-in fallback
        this.useBuiltInFallback();
      }
      
      this.isInitialized = true;
    } catch (error) {
      console.error('Error initializing:', error);
      this.useBuiltInFallback();
      this.isInitialized = true;
    }
  }

  /**
   * Try WebSocket connection
   */
  private async connectWebSocket(): Promise<void> {
    return new Promise((resolve) => {
      try {
        const ws = new WebSocket('wss://ws.derivws.com/websockets/v3?app_id=80727');
        
        const timeout = setTimeout(() => {
          ws.close();
          resolve();
        }, 3000);

        ws.onopen = () => {
          clearTimeout(timeout);
          ws.send(JSON.stringify({ active_symbols: 'brief', product_type: 'basic' }));
        };

        ws.onmessage = (event) => {
          try {
            const response = JSON.parse(event.data);
            if (response.active_symbols) {
              this.processSymbols(response.active_symbols);
              this.saveToLocalStorage(response.active_symbols);
              this.isConnected = true;
            }
          } catch (error) {
            console.error('Error processing symbols:', error);
          }
          ws.close();
          resolve();
        };

        ws.onclose = () => {
          clearTimeout(timeout);
          resolve();
        };

        ws.onerror = () => {
          clearTimeout(timeout);
          resolve();
        };

      } catch (error) {
        console.error('WebSocket error:', error);
        resolve();
      }
    });
  }

  /**
   * Load symbols from localStorage
   */
  private async loadFromLocalStorage(): Promise<void> {
    try {
      const saved = localStorage.getItem('deriv-symbols');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.timestamp && Date.now() - new Date(data.timestamp).getTime() < 3600000) { // 1 hour cache
          this.processSymbols(data.symbols);
          console.log('Loaded symbols from cache');
        }
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error);
    }
  }

  /**
   * Save symbols to localStorage
   */
  private saveToLocalStorage(symbols: any[]): void {
    try {
      localStorage.setItem('deriv-symbols', JSON.stringify({
        symbols,
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  }

  /**
   * Use built-in fallback symbols
   */
  private useBuiltInFallback(): void {
    console.log('Using built-in fallback symbols...');
    
    const fallbackSymbols: DerivSymbol[] = [
      // Volatility Indices
      { symbol: 'R_10', display_name: 'Volatility 10 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_25', display_name: 'Volatility 25 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_50', display_name: 'Volatility 50 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_75', display_name: 'Volatility 75 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_100', display_name: 'Volatility 100 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'RDBEAR', display_name: 'Bear Market Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'RDBULL', display_name: 'Bull Market Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      
      // Crash/Boom Indices
      { symbol: 'BOOM500', display_name: 'Boom 500 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'crash_boom', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'BOOM1000', display_name: 'Boom 1000 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'crash_boom', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'CRASH500', display_name: 'Crash 500 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'crash_boom', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'CRASH1000', display_name: 'Crash 1000 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'crash_boom', submarket_display_name: 'Crash/Boom Indices' },
      
      // Forex Major Pairs
      { symbol: 'frxEURUSD', display_name: 'EUR/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxGBPUSD', display_name: 'GBP/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxUSDJPY', display_name: 'USD/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxAUDUSD', display_name: 'AUD/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxUSDCAD', display_name: 'USD/CAD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxUSDCHF', display_name: 'USD/CHF', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxEURGBP', display_name: 'EUR/GBP', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxEURJPY', display_name: 'EUR/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxGBPJPY', display_name: 'GBP/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      
      // Cryptocurrencies
      { symbol: 'cryBTCUSD', display_name: 'BTC/USD', symbol_type: 'cryptocurrency', market: 'cryptocurrency', market_display_name: 'Cryptocurrencies', pip: 0.01, is_trading_suspended: 0, submarket: 'non_stable_coin', submarket_display_name: 'Non-Stable Coin' },
      { symbol: 'cryETHUSD', display_name: 'ETH/USD', symbol_type: 'cryptocurrency', market: 'cryptocurrency', market_display_name: 'Cryptocurrencies', pip: 0.01, is_trading_suspended: 0, submarket: 'non_stable_coin', submarket_display_name: 'Non-Stable Coin' },
      { symbol: 'cryLTCUSD', display_name: 'LTC/USD', symbol_type: 'cryptocurrency', market: 'cryptocurrency', market_display_name: 'Cryptocurrencies', pip: 0.01, is_trading_suspended: 0, submarket: 'non_stable_coin', submarket_display_name: 'Non-Stable Coin' },
      
      // Commodities
      { symbol: 'frxXAUUSD', display_name: 'Gold/USD', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.01, is_trading_suspended: 0, submarket: 'metals', submarket_display_name: 'Metals' },
      { symbol: 'frxXAGUSD', display_name: 'Silver/USD', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.001, is_trading_suspended: 0, submarket: 'metals', submarket_display_name: 'Metals' },
      { symbol: 'frxUSDOIL', display_name: 'USD/OIL', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.01, is_trading_suspended: 0, submarket: 'energy', submarket_display_name: 'Energy' },
      
      // OTC Indices
      { symbol: 'OTC_DJI', display_name: 'Wall Street 30', symbol_type: 'stockindex', market: 'indices', market_display_name: 'Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'americas_OTC', submarket_display_name: 'Americas OTC' },
      { symbol: 'OTC_SPC', display_name: 'US 500', symbol_type: 'stockindex', market: 'indices', market_display_name: 'Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'americas_OTC', submarket_display_name: 'Americas OTC' },
      { symbol: 'OTC_NDX', display_name: 'US Tech 100', symbol_type: 'stockindex', market: 'indices', market_display_name: 'Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'americas_OTC', submarket_display_name: 'Americas OTC' }
    ];
    
    this.processSymbols(fallbackSymbols);
  }
