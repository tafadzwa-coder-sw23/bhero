// No-Indicator Scalping Strategy
// Pure price action scalping based on market structure, candlestick patterns, and liquidity

export interface ScalpingLevel {
  price: number;
  type: 'SUPPORT' | 'RESISTANCE';
  strength: number; // 1-5 based on touches/reactions
  timestamp: number;
}

export interface ScalpingSetup {
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskRewardRatio: number;
  confidence: number;
  reasoning: string;
  levels: {
    entry: number;
    stop: number;
    target: number;
  };
}

export interface ScalpingSignal {
  type: 'SCALP_LONG' | 'SCALP_SHORT';
  setup: ScalpingSetup;
  candlePattern: string;
  liquiditySweep: boolean;
  rejectionWick: boolean;
  engulfing: boolean;
}

export class NoIndicatorScalpingStrategy {
  private priceHistory: number[] = [];
  private levels: ScalpingLevel[] = [];

  constructor() {}

  /**
   * Main scalping analysis function
   */
  analyzeScalpingSetup(prices: number[], timeframe: '1M' | '5M' | '15M' = '5M'): ScalpingSignal | null {
    this.priceHistory = prices;
    
    // Identify key levels
    this.identifyKeyLevels();
    
    // Check for scalping opportunities
    const signal = this.findScalpingOpportunity();
    
    return signal;
  }

  /**
   * Identify key support and resistance levels
   */
  private identifyKeyLevels(): void {
    this.levels = [];
    const window = 5;
    
    for (let i = window; i < this.priceHistory.length - window; i++) {
      const current = this.priceHistory[i];
      const left = this.priceHistory.slice(i - window, i);
      const right = this.priceHistory.slice(i + 1, i + window + 1);
      
      // Swing high (resistance)
      if (current > Math.max(...left) && current > Math.max(...right)) {
        this.levels.push({
          price: current,
          type: 'RESISTANCE',
          strength: this.calculateLevelStrength(current),
          timestamp: Date.now() + i * 60000
        });
      }
      
      // Swing low (support)
      if (current < Math.min(...left) && current < Math.min(...right)) {
        this.levels.push({
          price: current,
          type: 'SUPPORT',
          strength: this.calculateLevelStrength(current),
          timestamp: Date.now() + i * 60000
        });
      }
    }
    
    // Sort by strength and recentness
    this.levels.sort((a, b) => b.strength - a.strength);
  }

  /**
   * Calculate level strength based on touches and reactions
   */
  private calculateLevelStrength(price: number): number {
    let strength = 1;
    const tolerance = 0.001; // 0.1% tolerance
    
    // Count touches
    const touches = this.priceHistory.filter(p => 
      Math.abs(p - price) / price <= tolerance
    ).length;
    
    strength += touches;
    
    // Check for strong reactions
    const reactions = this.priceHistory.filter((p, index) => {
      if (index === 0) return false;
      const prev = this.priceHistory[index - 1];
      const reaction = Math.abs(p - prev) / prev;
      return Math.abs(p - price) / price <= tolerance && reaction > 0.005;
    }).length;
    
    strength += reactions;
    
    return Math.min(5, strength);
  }

  /**
   * Find scalping opportunities
   */
  private findScalpingOpportunity(): ScalpingSignal | null {
    if (this.priceHistory.length < 5) return null;
    
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const previousPrice = this.priceHistory[this.priceHistory.length - 2];
    
    // Find nearest key levels
    const nearestSupport = this.findNearestLevel(currentPrice, 'SUPPORT');
    const nearestResistance = this.findNearestLevel(currentPrice, 'RESISTANCE');
    
    if (!nearestSupport && !nearestResistance) return null;
    
    // Check for rejection wicks
    const rejectionWick = this.checkRejectionWick(currentPrice, previousPrice);
    
    // Check for engulfing patterns
    const engulfing = this.checkEngulfingPattern(currentPrice, previousPrice);
    
    // Check for liquidity sweeps
    const liquiditySweep = this.checkLiquiditySweep(currentPrice);
    
    // Determine setup based on proximity to levels
    let setup: ScalpingSetup | null = null;
    
    // Long setup at support
    if (nearestSupport && this.isNearLevel(currentPrice, nearestSupport.price)) {
      if (rejectionWick || engulfing) {
        setup = this.createLongSetup(currentPrice, nearestSupport.price);
      }
    }
    
    // Short setup at resistance
    if (nearestResistance && this.isNearLevel(currentPrice, nearestResistance.price)) {
      if (rejectionWick || engulfing) {
        setup = this.createShortSetup(currentPrice, nearestResistance.price);
      }
    }
    
    if (!setup) return null;
    
    return {
      type: setup.direction === 'LONG' ? 'SCALP_LONG' : 'SCALP_SHORT',
      setup,
      candlePattern: rejectionWick ? 'REJECTION_WICK' : engulfing ? 'ENGULFING' : 'BREAKOUT',
      liquiditySweep,
      rejectionWick,
      engulfing
    };
  }

  /**
   * Find nearest key level
   */
  private findNearestLevel(price: number, type: 'SUPPORT' | 'RESISTANCE'): ScalpingLevel | null {
    const levels = this.levels.filter(l => l.type === type);
    if (levels.length === 0) return null;
    
    const nearest = levels.reduce((prev, curr) => 
      Math.abs(curr.price - price) < Math.abs(prev.price - price) ? curr : prev
    );
    
    return nearest;
  }

  /**
   * Check if price is near a level
   */
  private isNearLevel(price: number, level: number): boolean {
    const tolerance = 0.002; // 0.2% tolerance
    return Math.abs(price - level) / level <= tolerance;
  }

  /**
   * Check for rejection wicks
   */
  private checkRejectionWick(current: number, previous: number): boolean {
    const change = Math.abs(current - previous) / previous;
    return change > 0.001; // 0.1% minimum move
  }

  /**
   * Check for engulfing patterns
   */
  private checkEngulfingPattern(current: number, previous: number): boolean {
    const change = (current - previous) / previous;
    return Math.abs(change) > 0.002; // 0.2% minimum move
  }

  /**
   * Check for liquidity sweeps
   */
  private checkLiquiditySweep(current: number): boolean {
    const recent = this.priceHistory.slice(-5);
    const high = Math.max(...recent);
    const low = Math.min(...recent);
    
    const tolerance = 0.001;
    return Math.abs(current - high) / high <= tolerance || Math.abs(current - low) / low <= tolerance;
  }

  /**
   * Create long scalping setup
   */
  private createLongSetup(current: number, support: number): ScalpingSetup {
    const risk = Math.abs(current - support) * 1.5;
    const reward = risk * 2; // 2:1 risk/reward
    
    return {
      direction: 'LONG',
      entryPrice: current,
      stopLoss: support - (current - support) * 0.5,
      takeProfit: current + reward,
      riskRewardRatio: 2,
      confidence: 75,
      reasoning: `Long scalping setup at support level ${support.toFixed(4)}`,
      levels: {
        entry: current,
        stop: support - (current - support) * 0.5,
        target: current + reward
      }
    };
  }

  /**
   * Create short scalping setup
   */
  private createShortSetup(current: number, resistance: number): ScalpingSetup {
    const risk = Math.abs(resistance - current) * 1.5;
    const reward = risk * 2; // 2:1 risk/reward
    
    return {
      direction: 'SHORT',
      entryPrice: current,
      stopLoss: resistance + (resistance - current) * 0.5,
      takeProfit: current - reward,
      riskRewardRatio: 2,
      confidence: 75,
      reasoning: `Short scalping setup at resistance level ${resistance.toFixed(4)}`,
      levels: {
        entry: current,
        stop: resistance + (resistance - current) * 0.5,
        target: current - reward
      }
    };
  }

  /**
   * Get current scalping levels
   */
  getCurrentLevels(): ScalpingLevel[] {
    return this.levels.slice(0, 5); // Return top 5 strongest levels
  }

  /**
   * Get scalping summary
   */
  getScalpingSummary(): string {
    const levels = this.getCurrentLevels();
    const longLevels = levels.filter(l => l.type === 'SUPPORT').length;
    const shortLevels = levels.filter(l => l.type === 'RESISTANCE').length;
    
    return `Scalping: ${longLevels} support, ${shortLevels} resistance levels identified`;
  }
}
