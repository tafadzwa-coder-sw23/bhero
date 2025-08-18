// Deriv Symbol Service - Comprehensive symbol retrieval and management
// Handles all symbol types from Deriv API including forex, indices, commodities, synthetic indices

export interface DerivSymbol {
  symbol: string;
  display_name: string;
  symbol_type: string;
  market: string;
  market_display_name: string;
  pip: number;
  is_trading_suspended: number;
  submarket: string;
  submarket_display_name: string;
}

export interface SymbolGroup {
  name: string;
  symbols: DerivSymbol[];
}

export class DerivSymbolService {
  private static instance: DerivSymbolService;
  private symbols: DerivSymbol[] = [];
  private symbolGroups: Map<string, SymbolGroup> = new Map();
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): DerivSymbolService {
    if (!DerivSymbolService.instance) {
      DerivSymbolService.instance = new DerivSymbolService();
    }
    return DerivSymbolService.instance;
  }

  /**
   * Initialize and load all symbols from Deriv API
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const response = await fetch('https://ws.derivws.com/websockets/v3?app_id=80727', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          active_symbols: 'brief',
          product_type: 'basic'
        })
      });

      const data = await response.json();
      
      if (data.active_symbols) {
        this.symbols = data.active_symbols;
        this.organizeSymbols();
        this.isInitialized = true;
      }
    } catch (error) {
      console.error('Error loading symbols:', error);
      // Fallback to hardcoded symbols
      this.loadFallbackSymbols();
    }
  }

  /**
   * Organize symbols into groups
   */
  private organizeSymbols(): void {
    const groups = new Map<string, SymbolGroup>();

    this.symbols.forEach(symbol => {
      const groupName = this.getGroupName(symbol);
      if (!groups.has(groupName)) {
        groups.set(groupName, {
          name: groupName,
          symbols: []
        });
      }
      groups.get(groupName)!.symbols.push(symbol);
    });

    this.symbolGroups = groups;
  }

  /**
   * Get group name for symbol
   */
  private getGroupName(symbol: DerivSymbol): string {
    const marketMap: { [key: string]: string } = {
      'forex': 'Forex',
      'indices': 'Indices',
      'commodities': 'Commodities',
      'synthetic_index': 'Synthetic Indices',
      'cryptocurrency': 'Cryptocurrencies'
    };
    
    return marketMap[symbol.market] || symbol.market;
  }

  /**
   * Load fallback symbols if API fails
   */
  private loadFallbackSymbols(): void {
    const fallbackSymbols: DerivSymbol[] = [
      // Synthetic Indices
      { symbol: 'R_10', display_name: 'Volatility 10 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_25', display_name: 'Volatility 25 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_50', display_name: 'Volatility 50 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_75', display_name: 'Volatility 75 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_100', display_name: 'Volatility 100 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      
      // Forex
      { symbol: 'frxEURUSD', display_name: 'EUR/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxGBPUSD', display_name: 'GBP/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxUSDJPY', display_name: 'USD/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxAUDUSD', display_name: 'AUD/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      
      // Commodities
      { symbol: 'frxXAUUSD', display_name: 'Gold/USD', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.01, is_trading_suspended: 0, submarket: 'metals', submarket_display_name: 'Metals' },
      { symbol: 'frxXAGUSD', display_name: 'Silver/USD', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.001, is_trading_suspended: 0, submarket: 'metals', submarket_display_name: 'Metals' },
      
      // Indices
      { symbol: 'OTC_DJI', display_name: 'Wall Street 30', symbol_type: 'stockindex', market: 'indices', market_display_name: 'Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'americas_OTC', submarket_display_name: 'Americas OTC' },
      { symbol: 'OTC_SPC', display_name: 'US 500', symbol_type: 'stockindex', market: 'indices', market_display_name: 'Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'americas_OTC', submarket_display_name: 'Americas OTC' },
      
      // Cryptocurrencies
      { symbol: 'cryBTCUSD', display_name: 'BTC/USD', symbol_type: 'cryptocurrency', market: 'cryptocurrency', market_display_name: 'Cryptocurrencies', pip: 0.01, is_trading_suspended: 0, submarket: 'non_stable_coin', submarket_display_name: 'Non-Stable Coin' },
      { symbol: 'cryETHUSD', display_name: 'ETH/USD', symbol_type: 'cryptocurrency', market: 'cryptocurrency', market_display_name: 'Cryptocurrencies', pip: 0.01, is_trading_suspended: 0, submarket: 'non_stable_coin', submarket_display_name: 'Non-Stable Coin' }
    ];

    this.symbols = fallbackSymbols;
    this.organizeSymbols();
    this.isInitialized = true;
  }

  /**
   * Get all symbols
   */
  getAllSymbols(): DerivSymbol[] {
    return this.symbols;
  }

  /**
   * Get symbols by market type
   */
  getSymbolsByMarket(market: string): DerivSymbol[] {
    return this.symbols.filter(symbol => symbol.market === market);
  }

  /**
   * Get symbol groups
   */
  getSymbolGroups(): SymbolGroup[] {
    return Array.from(this.symbolGroups.values());
  }

  /**
   * Get symbol by symbol code
   */
  getSymbol(symbolCode: string): DerivSymbol | undefined {
    return this.symbols.find(symbol => symbol.symbol === symbolCode);
  }

  /**
   * Get popular symbols for quick access
   */
  getPopularSymbols(): DerivSymbol[] {
    const popular = [
      'R_10', 'R_25', 'R_50', 'R_75', 'R_100',
      'frxEURUSD', 'frxGBPUSD', 'frxUSDJPY',
      'frxXAUUSD', 'OTC_DJI', 'cryBTCUSD'
    ];
    
    return this.symbols.filter(symbol => popular.includes(symbol.symbol));
  }

  /**
   * Search symbols by name or symbol
   */
  searchSymbols(query: string): DerivSymbol[] {
    const lowerQuery = query.toLowerCase();
    return this.symbols.filter(symbol => 
      symbol.display_name.toLowerCase().includes(lowerQuery) ||
      symbol.symbol.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get symbols suitable for scalping (high volatility)
   */
  getScalpingSymbols(): DerivSymbol[] {
    const scalpingSymbols = [
      'R_10', 'R_25', 'R_50', 'R_75', 'R_100',
      'cryBTCUSD', 'cryETHUSD', 'cryLTCUSD'
    ];
    
    return this.symbols.filter(symbol => scalpingSymbols.includes(symbol.symbol));
  }

  /**
   * Get symbols suitable for day trading
   */
  getDayTradingSymbols(): DerivSymbol[] {
    const dayTradingSymbols = [
      'frxEURUSD', 'frxGBPUSD', 'frxUSDJPY', 'frxAUDUSD',
      'frxXAUUSD', 'OTC_DJI', 'OTC_SPC', 'OTC_NDX'
    ];
    
    return this.symbols.filter(symbol => dayTradingSymbols.includes(symbol.symbol));
  }

  /**
   * Get symbols suitable for swing trading
   */
  getSwingTradingSymbols(): DerivSymbol[] {
    const swingTradingSymbols = [
      'frxEURUSD', 'frxGBPUSD', 'frxUSDJPY', 'frxAUDUSD', 'frxUSDCHF',
      'frxXAUUSD', 'frxXAGUSD', 'OTC_DJI', 'OTC_SPC', 'OTC_NDX'
    ];
    
    return this.symbols.filter(symbol => swingTradingSymbols.includes(symbol.symbol));
  }
}

// Export singleton instance
export const derivSymbolService = DerivSymbolService.getInstance();
