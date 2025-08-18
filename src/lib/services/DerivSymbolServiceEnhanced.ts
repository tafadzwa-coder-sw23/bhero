// Enhanced Deriv Symbol Service - Comprehensive symbol retrieval and management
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
  display_name: string;
  symbols: DerivSymbol[];
}

export interface SymbolCategory {
  name: string;
  display_name: string;
  symbols: DerivSymbol[];
}

export class DerivSymbolServiceEnhanced {
  private static instance: DerivSymbolServiceEnhanced;
  private symbols: DerivSymbol[] = [];
  private symbolGroups: Map<string, SymbolGroup> = new Map();
  private isInitialized = false;

  // Comprehensive symbol mapping based on your provided list
  private readonly COMPREHENSIVE_SYMBOLS = {
    volatility: {
      name: 'volatility',
      display_name: 'Volatility Indices',
      symbols: [
        'R_10', 'R_10S', 'R_25', 'R_25S', 'R_50', 'R_50S', 
        'R_75', 'R_75S', 'R_100', 'R_100S', 'RDBEAR', 'RDBULL'
      ]
    },
    crash_boom: {
      name: 'crash_boom',
      display_name: 'Crash/Boom Indices',
      symbols: [
        'CRASH300', 'CRASH500', 'CRASH1000',
        'BOOM300', 'BOOM500', 'BOOM1000'
      ]
    },
    forex_major: {
      name: 'forex_major',
      display_name: 'Forex Major Pairs',
      symbols: [
        'frxAUDJPY', 'frxAUDUSD', 'frxEURCAD', 'frxEURCHF',
        'frxEURGBP', 'frxEURJPY', 'frxEURUSD', 'frxGBPJPY',
        'frxGBPUSD', 'frxUSDCAD', 'frxUSDCHF', 'frxUSDJPY'
      ]
    },
    commodities: {
      name: 'commodities',
      display_name: 'Commodities',
      symbols: ['XAUUSD', 'XAGUSD', 'USDOIL']
    },
    crypto: {
      name: 'crypto',
      display_name: 'Cryptocurrencies',
      symbols: ['cryBTCUSD', 'cryETHUSD']
    }
  };

  private constructor() {}

  public static getInstance(): DerivSymbolServiceEnhanced {
    if (!DerivSymbolServiceEnhanced.instance) {
      DerivSymbolServiceEnhanced.instance = new DerivSymbolServiceEnhanced();
    }
    return DerivSymbolServiceEnhanced.instance;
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
        console.log(`✅ Loaded ${this.symbols.length} symbols from Deriv API`);
      }
    } catch (error) {
      console.error('❌ Error loading symbols from API:', error);
      // Fallback to comprehensive hardcoded symbols
      this.loadComprehensiveFallbackSymbols();
    }
  }

  /**
   * Organize symbols into comprehensive groups
   */
  private organizeSymbols(): void {
    const groups = new Map<string, SymbolGroup>();

    // Create comprehensive groups
    Object.entries(this.COMPREHENSIVE_SYMBOLS).forEach(([key, category]) => {
      const categorySymbols = this.symbols.filter(symbol => 
        category.symbols.includes(symbol.symbol)
      );
      
      groups.set(key, {
        name: category.name,
        display_name: category.display_name,
        symbols: categorySymbols
      });
    });

    // Add remaining symbols to appropriate groups
    const remainingSymbols = this.symbols.filter(symbol => 
      !Object.values(this.COMPREHENSIVE_SYMBOLS).some(category => 
        category.symbols.includes(symbol.symbol)
      )
    );

    // Group remaining by market
    remainingSymbols.forEach(symbol => {
      const groupName = this.getGroupName(symbol);
      if (!groups.has(groupName)) {
        groups.set(groupName, {
          name: groupName,
          display_name: symbol.market_display_name || groupName,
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
      'cryptocurrency': 'Cryptocurrencies',
      'stocks': 'Stocks',
      'etf': 'ETFs'
    };
    
    return marketMap[symbol.market] || symbol.market;
  }

  /**
   * Load comprehensive fallback symbols based on your provided list
   */
  private loadComprehensiveFallbackSymbols(): void {
    console.log('📋 Loading comprehensive fallback symbols...');
    
    const comprehensiveSymbols: DerivSymbol[] = [
      // Volatility Indices
      { symbol: 'R_10', display_name: 'Volatility 10 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_10S', display_name: 'Volatility 10 (1s) Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_25', display_name: 'Volatility 25 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_25S', display_name: 'Volatility 25 (1s) Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_50', display_name: 'Volatility 50 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_50S', display_name: 'Volatility 50 (1s) Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_75', display_name: 'Volatility 75 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_75S', display_name: 'Volatility 75 (1s) Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_100', display_name: 'Volatility 100 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'R_100S', display_name: 'Volatility 100 (1s) Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'RDBEAR', display_name: 'Bear Market Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      { symbol: 'RDBULL', display_name: 'Bull Market Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'random_index', submarket_display_name: 'Volatility Indices' },
      
      // Crash/Boom Indices
      { symbol: 'CRASH300', display_name: 'Crash 300 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'crash_index', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'CRASH500', display_name: 'Crash 500 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'crash_index', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'CRASH1000', display_name: 'Crash 1000 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'crash_index', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'BOOM300', display_name: 'Boom 300 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'boom_index', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'BOOM500', display_name: 'Boom 500 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'boom_index', submarket_display_name: 'Crash/Boom Indices' },
      { symbol: 'BOOM1000', display_name: 'Boom 1000 Index', symbol_type: 'stockindex', market: 'synthetic_index', market_display_name: 'Synthetic Indices', pip: 0.01, is_trading_suspended: 0, submarket: 'boom_index', submarket_display_name: 'Crash/Boom Indices' },
      
      // Forex Major Pairs
      { symbol: 'frxAUDJPY', display_name: 'AUD/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxAUDUSD', display_name: 'AUD/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxEURCAD', display_name: 'EUR/CAD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxEURCHF', display_name: 'EUR/CHF', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxEURGBP', display_name: 'EUR/GBP', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxEURJPY', display_name: 'EUR/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxEURUSD', display_name: 'EUR/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxGBPJPY', display_name: 'GBP/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxGBPUSD', display_name: 'GBP/USD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxUSDCAD', display_name: 'USD/CAD', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxUSDCHF', display_name: 'USD/CHF', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.00001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      { symbol: 'frxUSDJPY', display_name: 'USD/JPY', symbol_type: 'forex', market: 'forex', market_display_name: 'Forex', pip: 0.001, is_trading_suspended: 0, submarket: 'major_pairs', submarket_display_name: 'Major Pairs' },
      
      // Commodities
      { symbol: 'XAUUSD', display_name: 'Gold/USD', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.01, is_trading_suspended: 0, submarket: 'metals', submarket_display_name: 'Metals' },
      { symbol: 'XAGUSD', display_name: 'Silver/USD', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.001, is_trading_suspended: 0, submarket: 'metals', submarket_display_name: 'Metals' },
      { symbol: 'USDOIL', display_name: 'Oil/USD', symbol_type: 'commodities', market: 'commodities', market_display_name: 'Commodities', pip: 0.01, is_trading_suspended: 0, submarket: 'energy', submarket_display_name: 'Energy' },
      
      // Cryptocurrencies
      { symbol: 'cryBTCUSD', display_name: 'BTC/USD', symbol_type: 'cryptocurrency', market: 'cryptocurrency', market_display_name: 'Cryptocurrencies', pip: 0.01, is_trading_suspended: 0, submarket: 'non_stable_coin', submarket_display_name: 'Non-Stable Coin' },
      { symbol: 'cryETHUSD', display_name: 'ETH/USD', symbol_type: 'cryptocurrency', market: 'cryptocurrency', market_display_name: 'Cryptocurrencies', pip: 0.01, is_trading_suspended: 0, submarket: 'non_stable_coin', submarket_display_name: 'Non-Stable Coin' }
    ];

    this.symbols = comprehensiveSymbols;
    this.organizeSymbols();
    this.isInitialized = true;
    console.log(`✅ Loaded ${this.symbols.length} comprehensive fallback symbols`);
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
   * Get symbols by category
   */
  getSymbolsByCategory(categoryName: string): DerivSymbol[] {
    const category = this.COMPREHENSIVE_SYMBOLS[categoryName as keyof typeof this.COMPREHENSIVE_SYMBOLS];
    if (!category) return [];
    
    return this.symbols.filter(symbol => 
      category.symbols.includes(symbol.symbol)
    );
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
      'CRASH1000', 'BOOM1000',
      'frxEURUSD', 'frxGBPUSD', 'frxUSDJPY',
      'XAUUSD', 'cryBTCUSD'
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
      'R_10S', 'R_25S', 'R_50S', 'R_75S', 'R_100S',
      'cryBTCUSD', 'cryETHUSD'
    ];
    
    return this.symbols.filter(symbol => scalpingSymbols.includes(symbol.symbol));
  }

  /**
   * Get symbols suitable for day trading
   */
  getDayTradingSymbols(): DerivSymbol[] {
    const dayTradingSymbols = [
      'frxEURUSD', 'frxGBPUSD', 'frxUSDJPY', 'frxAUDUSD',
      'XAUUSD', 'USDOIL'
    ];
    
    return this.symbols.filter(symbol => dayTradingSymbols.includes(symbol.symbol));
  }

  /**
   * Get symbols suitable for swing trading
   */
  getSwingTradingSymbols(): DerivSymbol[] {
    const swingTradingSymbols = [
      'frxEURUSD', 'frxGBPUSD', 'frxUSDJPY', 'frxAUDUSD', 'frxUSDCHF',
      'XAUUSD', 'XAGUSD', 'USDOIL'
    ];
    
    return this.symbols.filter(symbol => swingTradingSymbols.includes(symbol.symbol));
  }

  /**
   * Get all symbol categories
   */
  getAllCategories(): SymbolCategory[] {
    return Object.entries(this.COMPREHENSIVE_SYMBOLS).map(([key, category]) => {
      const symbols = this.getSymbolsByCategory(key);
      return {
        name: category.name,
        display_name: category.display_name,
        symbols
      };
    });
  }

  /**
   * Get symbol statistics
   */
  getSymbolStats() {
    const stats = {
      total: this.symbols.length,
      byMarket: {} as Record<string, number>,
      byCategory: {} as Record<string, number>,
      suspended: this.symbols.filter(s => s.is_trading_suspended === 1).length
    };

    // Count by market
    this.symbols.forEach(symbol => {
      stats.byMarket[symbol.market] = (stats.byMarket[symbol.market] || 0) + 1;
    });

    // Count by category
    Object.entries(this.COMPREHENSIVE_SYMBOLS).forEach(([key, category]) => {
      const count = this.getSymbolsByCategory(key).length;
      stats.byCategory[category.display_name] = count;
    });

    return stats;
  }
}

// Export singleton instance
export const derivSymbolServiceEnhanced = DerivSymbolServiceEnhanced.getInstance();
