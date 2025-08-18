import { 
  users, symbols, tradingSignals, trades, marketAnalysis, priceHistory,
  type User, type InsertUser,
  type Symbol, type InsertSymbol,
  type TradingSignal, type InsertTradingSignal,
  type Trade, type InsertTrade,
  type MarketAnalysis, type InsertMarketAnalysis,
  type PriceHistory, type InsertPriceHistory
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Symbol operations
  getAllSymbols(): Promise<Symbol[]>;
  getActiveSymbols(): Promise<Symbol[]>;
  createSymbol(symbol: InsertSymbol): Promise<Symbol>;
  updateSymbol(id: number, symbol: Partial<Symbol>): Promise<Symbol>;

  // Trading signal operations
  getTradingSignals(limit?: number): Promise<TradingSignal[]>;
  getTradingSignalsBySymbol(symbol: string): Promise<TradingSignal[]>;
  getActiveTradingSignals(): Promise<TradingSignal[]>;
  createTradingSignal(signal: InsertTradingSignal): Promise<TradingSignal>;
  updateTradingSignal(id: number, signal: Partial<TradingSignal>): Promise<TradingSignal>;

  // Trade operations
  getTrades(limit?: number): Promise<Trade[]>;
  getTradesBySymbol(symbol: string): Promise<Trade[]>;
  getActiveTrades(): Promise<Trade[]>;
  createTrade(trade: InsertTrade): Promise<Trade>;
  updateTrade(id: number, trade: Partial<Trade>): Promise<Trade>;
  closeTrade(id: number, exitPrice: number, profitLoss: number): Promise<Trade>;

  // Market analysis operations
  getMarketAnalysis(symbol: string, timeframe: string): Promise<MarketAnalysis | undefined>;
  getLatestMarketAnalysis(symbol: string): Promise<MarketAnalysis[]>;
  createMarketAnalysis(analysis: InsertMarketAnalysis): Promise<MarketAnalysis>;

  // Price history operations
  getPriceHistory(symbol: string, limit?: number): Promise<PriceHistory[]>;
  getLatestPrice(symbol: string): Promise<PriceHistory | undefined>;
  addPriceHistory(price: InsertPriceHistory): Promise<PriceHistory>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User> = new Map();
  private symbols: Map<number, Symbol> = new Map();
  private tradingSignals: Map<number, TradingSignal> = new Map();
  private trades: Map<number, Trade> = new Map();
  private marketAnalysis: Map<number, MarketAnalysis> = new Map();
  private priceHistory: Map<number, PriceHistory> = new Map();
  
  private userIdCounter = 1;
  private symbolIdCounter = 1;
  private signalIdCounter = 1;
  private tradeIdCounter = 1;
  private analysisIdCounter = 1;
  private priceIdCounter = 1;

  constructor() {
    // Initialize with default symbols
    this.initializeDefaultSymbols();
    // Initialize with sample price data for demonstration
    this.initializeSamplePrices();
  }

  private initializeDefaultSymbols() {
    const defaultSymbols = [
      { symbol: 'R_100', displayName: 'Volatility 100 Index', market: 'Synthetic Indices', isActive: true },
      { symbol: 'R_50', displayName: 'Volatility 50 Index', market: 'Synthetic Indices', isActive: true },
      { symbol: 'R_25', displayName: 'Volatility 25 Index', market: 'Synthetic Indices', isActive: true },
      { symbol: 'R_10', displayName: 'Volatility 10 Index', market: 'Synthetic Indices', isActive: true },
      { symbol: 'R_75', displayName: 'Volatility 75 Index', market: 'Synthetic Indices', isActive: true },
    ];

    defaultSymbols.forEach(symbol => {
      const newSymbol: Symbol = {
        id: this.symbolIdCounter++,
        ...symbol,
        lastUpdated: new Date(),
      };
      this.symbols.set(newSymbol.id, newSymbol);
    });
  }

  private initializeSamplePrices() {
    const symbols = ['R_100', 'R_50', 'R_25'];
    const now = new Date();
    
    symbols.forEach(symbol => {
      let basePrice = 250;
      
      // Generate 50 price points for each symbol over the last hour
      for (let i = 50; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - (i * 60 * 1000)); // 1 minute intervals
        const volatility = Math.random() * 2 - 1; // -1 to 1
        const price = basePrice + (volatility * 0.05 * basePrice); // 5% max volatility
        basePrice = price; // Trending price for next iteration
        
        const priceData: PriceHistory = {
          id: this.priceIdCounter++,
          symbol,
          price: price.toFixed(5),
          timestamp,
          volume: (Math.random() * 1000 + 100).toFixed(2),
          source: 'demo'
        };
        
        this.priceHistory.set(priceData.id, priceData);
      }
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Symbol operations
  async getAllSymbols(): Promise<Symbol[]> {
    return Array.from(this.symbols.values());
  }

  async getActiveSymbols(): Promise<Symbol[]> {
    return Array.from(this.symbols.values()).filter(symbol => symbol.isActive);
  }

  async createSymbol(insertSymbol: InsertSymbol): Promise<Symbol> {
    const id = this.symbolIdCounter++;
    const symbol: Symbol = { 
      ...insertSymbol, 
      id,
      lastUpdated: new Date()
    };
    this.symbols.set(id, symbol);
    return symbol;
  }

  async updateSymbol(id: number, updateData: Partial<Symbol>): Promise<Symbol> {
    const symbol = this.symbols.get(id);
    if (!symbol) throw new Error('Symbol not found');
    
    const updatedSymbol = { 
      ...symbol, 
      ...updateData, 
      lastUpdated: new Date() 
    };
    this.symbols.set(id, updatedSymbol);
    return updatedSymbol;
  }

  // Trading signal operations
  async getTradingSignals(limit = 50): Promise<TradingSignal[]> {
    return Array.from(this.tradingSignals.values())
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async getTradingSignalsBySymbol(symbol: string): Promise<TradingSignal[]> {
    return Array.from(this.tradingSignals.values())
      .filter(signal => signal.symbol === symbol)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getActiveTradingSignals(): Promise<TradingSignal[]> {
    return Array.from(this.tradingSignals.values())
      .filter(signal => signal.isActive);
  }

  async createTradingSignal(insertSignal: InsertTradingSignal): Promise<TradingSignal> {
    const id = this.signalIdCounter++;
    const signal: TradingSignal = { 
      ...insertSignal, 
      id,
      createdAt: new Date()
    };
    this.tradingSignals.set(id, signal);
    return signal;
  }

  async updateTradingSignal(id: number, updateData: Partial<TradingSignal>): Promise<TradingSignal> {
    const signal = this.tradingSignals.get(id);
    if (!signal) throw new Error('Trading signal not found');
    
    const updatedSignal = { ...signal, ...updateData };
    this.tradingSignals.set(id, updatedSignal);
    return updatedSignal;
  }

  // Trade operations
  async getTrades(limit = 50): Promise<Trade[]> {
    return Array.from(this.trades.values())
      .sort((a, b) => (b.entryTime?.getTime() || 0) - (a.entryTime?.getTime() || 0))
      .slice(0, limit);
  }

  async getTradesBySymbol(symbol: string): Promise<Trade[]> {
    return Array.from(this.trades.values())
      .filter(trade => trade.symbol === symbol)
      .sort((a, b) => (b.entryTime?.getTime() || 0) - (a.entryTime?.getTime() || 0));
  }

  async getActiveTrades(): Promise<Trade[]> {
    return Array.from(this.trades.values())
      .filter(trade => trade.status === 'ACTIVE');
  }

  async createTrade(insertTrade: InsertTrade): Promise<Trade> {
    const id = this.tradeIdCounter++;
    const trade: Trade = { 
      ...insertTrade, 
      id,
      entryTime: new Date()
    };
    this.trades.set(id, trade);
    return trade;
  }

  async updateTrade(id: number, updateData: Partial<Trade>): Promise<Trade> {
    const trade = this.trades.get(id);
    if (!trade) throw new Error('Trade not found');
    
    const updatedTrade = { ...trade, ...updateData };
    this.trades.set(id, updatedTrade);
    return updatedTrade;
  }

  async closeTrade(id: number, exitPrice: number, profitLoss: number): Promise<Trade> {
    const trade = this.trades.get(id);
    if (!trade) throw new Error('Trade not found');
    
    const updatedTrade = { 
      ...trade, 
      exitPrice: exitPrice.toString(),
      profitLoss: profitLoss.toString(),
      status: 'CLOSED' as const,
      exitTime: new Date()
    };
    this.trades.set(id, updatedTrade);
    return updatedTrade;
  }

  // Market analysis operations
  async getMarketAnalysis(symbol: string, timeframe: string): Promise<MarketAnalysis | undefined> {
    return Array.from(this.marketAnalysis.values())
      .find(analysis => analysis.symbol === symbol && analysis.timeframe === timeframe);
  }

  async getLatestMarketAnalysis(symbol: string): Promise<MarketAnalysis[]> {
    return Array.from(this.marketAnalysis.values())
      .filter(analysis => analysis.symbol === symbol)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, 10);
  }

  async createMarketAnalysis(insertAnalysis: InsertMarketAnalysis): Promise<MarketAnalysis> {
    const id = this.analysisIdCounter++;
    const analysis: MarketAnalysis = { 
      ...insertAnalysis, 
      id,
      createdAt: new Date()
    };
    this.marketAnalysis.set(id, analysis);
    return analysis;
  }

  // Price history operations
  async getPriceHistory(symbol: string, limit = 100): Promise<PriceHistory[]> {
    return Array.from(this.priceHistory.values())
      .filter(price => price.symbol === symbol)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  async getLatestPrice(symbol: string): Promise<PriceHistory | undefined> {
    const prices = await this.getPriceHistory(symbol, 1);
    return prices[0];
  }

  async addPriceHistory(insertPrice: InsertPriceHistory): Promise<PriceHistory> {
    const id = this.priceIdCounter++;
    const price: PriceHistory = { 
      ...insertPrice, 
      id,
    };
    this.priceHistory.set(id, price);
    return price;
  }
}

export const storage = new MemStorage();
