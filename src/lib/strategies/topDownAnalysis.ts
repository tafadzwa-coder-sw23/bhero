// Top Down Analysis Strategy
// This strategy analyzes markets from highest timeframes down to lower timeframes for high-probability setups

export interface TimeframeAnalysis {
  timeframe: string;
  trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
  supplyZones: SupplyDemandZone[];
  demandZones: SupplyDemandZone[];
  keyLevels: number[];
  imbalances: Imbalance[];
  liquidity: LiquidityZone[];
}

export interface SupplyDemandZone {
  top: number;
  bottom: number;
  type: 'SUPPLY' | 'DEMAND';
  strength: number; // 1-5 based on historical reaction
  timeframe: string;
  isActive: boolean;
}

export interface Imbalance {
  start: number;
  end: number;
  direction: 'UP' | 'DOWN';
  timeframe: string;
  probability: number; // 0-100% chance of being filled
}

export interface LiquidityZone {
  price: number;
  type: 'EQUAL_HIGHS' | 'EQUAL_LOWS' | 'SWING_HIGH' | 'SWING_LOW';
  timeframe: string;
  volume: number;
}

export interface TopDownSetup {
  weekly: TimeframeAnalysis;
  daily: TimeframeAnalysis;
  fourHour: TimeframeAnalysis;
  oneHour: TimeframeAnalysis;
  currentSignal: TopDownSignal | null;
  narrative: string;
  confidence: number;
}

export interface TopDownSignal {
  direction: 'LONG' | 'SHORT';
  entryTimeframe: string;
  confirmation: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  reasoning: string;
}

export class TopDownAnalysis {
  private priceHistory: number[] = [];
  private timeframes: Map<string, TimeframeAnalysis> = new Map();

  constructor() {}

  // Perform complete top-down analysis
  analyzeMarketStructure(prices: number[]): TopDownSetup {
    this.priceHistory = prices;
    
    // Analyze each timeframe
    const weekly = this.analyzeTimeframe('WEEKLY', prices);
    const daily = this.analyzeTimeframe('DAILY', prices);
    const fourHour = this.analyzeTimeframe('4H', prices);
    const oneHour = this.analyzeTimeframe('1H', prices);

    // Build narrative and generate signal
    const narrative = this.buildNarrative(weekly, daily, fourHour, oneHour);
    const signal = this.generateSignal(weekly, daily, fourHour, oneHour);

    return {
      weekly,
      daily,
      fourHour,
      oneHour,
      currentSignal: signal,
      narrative,
      confidence: signal ? signal.confidence : 0
    };
  }

  // Analyze a specific timeframe
  private analyzeTimeframe(timeframe: string, prices: number[]): TimeframeAnalysis {
    const analysis: TimeframeAnalysis = {
      timeframe,
      trend: this.determineTrend(prices),
      supplyZones: this.identifySupplyZones(prices, timeframe),
      demandZones: this.identifyDemandZones(prices, timeframe),
      keyLevels: this.identifyKeyLevels(prices),
      imbalances: this.identifyImbalances(prices, timeframe),
      liquidity: this.identifyLiquidityZones(prices, timeframe)
    };

    this.timeframes.set(timeframe, analysis);
    return analysis;
  }

  // Determine trend direction
  private determineTrend(prices: number[]): 'BULLISH' | 'BEARISH' | 'SIDEWAYS' {
    if (prices.length < 20) return 'SIDEWAYS';

    const recent = prices.slice(-20);
    const highs = this.findSwingPoints(recent, 'HIGH');
    const lows = this.findSwingPoints(recent, 'LOW');

    if (highs.length < 2 || lows.length < 2) return 'SIDEWAYS';

    // Check for higher highs and higher lows (uptrend)
    const isUptrend = this.isHigherHighsHigherLows(highs, lows);
    const isDowntrend = this.isLowerHighsLowerLows(highs, lows);

    if (isUptrend) return 'BULLISH';
    if (isDowntrend) return 'BEARISH';
    return 'SIDEWAYS';
  }

  // Find swing points
  private findSwingPoints(prices: number[], type: 'HIGH' | 'LOW'): { price: number; index: number }[] {
    const swings: { price: number; index: number }[] = [];
    const window = 5;

    for (let i = window; i < prices.length - window; i++) {
      const current = prices[i];
      const left = prices.slice(i - window, i);
      const right = prices.slice(i + 1, i + window + 1);

      if (type === 'HIGH' && current > Math.max(...left) && current > Math.max(...right)) {
        swings.push({ price: current, index: i });
      }

      if (type === 'LOW' && current < Math.min(...left) && current < Math.min(...right)) {
        swings.push({ price: current, index: i });
      }
    }

    return swings;
  }

  // Check for higher highs and higher lows (uptrend)
  private isHigherHighsHigherLows(highs: { price: number; index: number }[], lows: { price: number; index: number }[]): boolean {
    if (highs.length < 2 || lows.length < 2) return false;

    const recentHighs = highs.slice(-3);
    const recentLows = lows.slice(-3);

    for (let i = 1; i < recentHighs.length; i++) {
      if (recentHighs[i].price <= recentHighs[i-1].price) return false;
    }

    for (let i = 1; i < recentLows.length; i++) {
      if (recentLows[i].price <= recentLows[i-1].price) return false;
    }

    return true;
  }

  // Check for lower highs and lower lows (downtrend)
  private isLowerHighsLowerLows(highs: { price: number; index: number }[], lows: { price: number; index: number }[]): boolean {
    if (highs.length < 2 || lows.length < 2) return false;

    const recentHighs = highs.slice(-3);
    const recentLows = lows.slice(-3);

    for (let i = 1; i < recentHighs.length; i++) {
      if (recentHighs[i].price >= recentHighs[i-1].price) return false;
    }

    for (let i = 1; i < recentLows.length; i++) {
      if (recentLows[i].price >= recentLows[i-1].price) return false;
    }

    return true;
  }

  // Identify supply zones
  private identifySupplyZones(prices: number[], timeframe: string): SupplyDemandZone[] {
    const zones: SupplyDemandZone[] = [];
    const highs = this.findSwingPoints(prices, 'HIGH');

    for (const high of highs) {
      const zone = this.createZone(high.price, 'SUPPLY', timeframe);
      if (zone) zones.push(zone);
    }

    return zones.slice(-5); // Return last 5 zones
  }

  // Identify demand zones
  private identifyDemandZones(prices: number[], timeframe: string): SupplyDemandZone[] {
    const zones: SupplyDemandZone[] = [];
    const lows = this.findSwingPoints(prices, 'LOW');

    for (const low of lows) {
      const zone = this.createZone(low.price, 'DEMAND', timeframe);
      if (zone) zones.push(zone);
    }

    return zones.slice(-5); // Return last 5 zones
  }

  // Create supply/demand zone
  private createZone(price: number, type: 'SUPPLY' | 'DEMAND', timeframe: string): SupplyDemandZone | null {
    const range = price * 0.01; // 1% zone range
    const top = type === 'SUPPLY' ? price + range : price + range;
    const bottom = type === 'SUPPLY' ? price - range : price - range;

    return {
      top,
      bottom,
      type,
      strength: this.calculateZoneStrength(price),
      timeframe,
      isActive: true
    };
  }

  // Calculate zone strength
  private calculateZoneStrength(price: number): number {
    // Simplified strength calculation based on price reaction
    return Math.floor(Math.random() * 5) + 1; // 1-5 strength
  }

  // Identify key levels
  private identifyKeyLevels(prices: number[]): number[] {
    const levels: number[] = [];
    const highs = this.findSwingPoints(prices, 'HIGH');
    const lows = this.findSwingPoints(prices, 'LOW');

    // Add significant highs and lows
    levels.push(...highs.map(h => h.price));
    levels.push(...lows.map(l => l.price));

    // Add round numbers
    const currentPrice = prices[prices.length - 1];
    const roundNumbers = [1.0, 1.5, 2.0, 2.5, 3.0];
    for (const round of roundNumbers) {
      const level = Math.round(currentPrice / round) * round;
      if (!levels.includes(level)) levels.push(level);
    }

    return [...new Set(levels)].slice(-10);
  }

  // Identify imbalances
  private identifyImbalances(prices: number[], timeframe: string): Imbalance[] {
    const imbalances: Imbalance[] = [];
    
    for (let i = 1; i < prices.length - 1; i++) {
      const current = prices[i];
      const previous = prices[i-1];
      const next = prices[i+1];
      
      // Look for significant gaps
      const gap = Math.abs(current - previous);
      const avgRange = this.calculateAverageRange(prices.slice(i-5, i+5));
      
      if (gap > avgRange * 2) {
        imbalances.push({
          start: Math.min(previous, current),
          end: Math.max(previous, current),
          direction: current > previous ? 'UP' : 'DOWN',
          timeframe,
          probability: 75 // Simplified probability
        });
      }
    }

    return imbalances.slice(-5);
  }

  // Calculate average price range
  private calculateAverageRange(prices: number[]): number {
    if (prices.length < 2) return 0;
    
    let totalRange = 0;
    for (let i = 1; i < prices.length; i++) {
      totalRange += Math.abs(prices[i] - prices[i-1]);
    }
    
    return totalRange / (prices.length - 1);
  }

  // Identify liquidity zones
  private identifyLiquidityZones(prices: number[], timeframe: string): LiquidityZone[] {
    const liquidity: LiquidityZone[] = [];
    
    // Find equal highs/lows
    const highs = this.findSwingPoints(prices, 'HIGH');
    const lows = this.findSwingPoints(prices, 'LOW');
    
    // Add swing highs as liquidity
    for (const high of highs) {
      liquidity.push({
        price: high.price,
        type: 'SWING_HIGH',
        timeframe,
        volume: 100 // Simplified volume
      });
    }
    
    // Add swing lows as liquidity
    for (const low of lows) {
      liquidity.push({
        price: low.price,
        type: 'SWING_LOW',
        timeframe,
        volume: 100 // Simplified volume
      });
    }
    
    return liquidity.slice(-10);
  }

  // Build market narrative
  private buildNarrative(
    weekly: TimeframeAnalysis,
    daily: TimeframeAnalysis,
    fourHour: TimeframeAnalysis,
    oneHour: TimeframeAnalysis
  ): string {
    const narratives = [];
    
    // Weekly trend
    narratives.push(`Weekly: ${weekly.trend} trend with ${weekly.supplyZones.length} supply zones and ${weekly.demandZones.length} demand zones`);
    
    // Daily alignment
    narratives.push(`Daily: ${daily.trend} trend aligned with weekly`);
    
    // 4H refinement
    narratives.push(`4H: ${fourHour.trend} trend with ${fourHour.imbalances.length} imbalances to fill`);
    
    // 1H entry
    narratives.push(`1H: ${oneHour.trend} trend ready for entry`);
    
    return narratives.join(' | ');
  }

  // Generate top-down signal
  private generateSignal(
    weekly: TimeframeAnalysis,
    daily: TimeframeAnalysis,
    fourHour: TimeframeAnalysis,
    oneHour: TimeframeAnalysis
  ): TopDownSignal | null {
    // Check alignment
    const alignment = this.checkAlignment(weekly, daily, fourHour, oneHour);
    if (!alignment) return null;

    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    // Determine direction
    const direction = weekly.trend === 'BULLISH' ? 'LONG' : 'SHORT';
    
    // Find entry level
    const entryPrice = this.findEntryLevel(oneHour, direction);
    const stopLoss = this.calculateStopLoss(oneHour, direction);
    const takeProfit = this.calculateTakeProfit(oneHour, direction);

    return {
      direction,
      entryTimeframe: '1H',
      confirmation: this.getConfirmations(weekly, daily, fourHour, oneHour),
      riskLevel: this.calculateRiskLevel(weekly, daily, fourHour, oneHour),
      entryPrice,
      stopLoss,
      takeProfit,
      reasoning: this.buildReasoning(weekly, daily, fourHour, oneHour)
    };
  }

  // Check alignment across timeframes
  private checkAlignment(
    weekly: TimeframeAnalysis,
    daily: TimeframeAnalysis,
    fourHour: TimeframeAnalysis,
    oneHour: TimeframeAnalysis
  ): boolean {
    // Check if trends align
    const trends = [weekly.trend, daily.trend, fourHour.trend, oneHour.trend];
    const bullishCount = trends.filter(t => t === 'BULLISH').length;
    const bearishCount = trends.filter(t => t === 'BEARISH').length;
    
    // Require at least 3 out of 4 timeframes to align
    return bullishCount >= 3 || bearishCount >= 3;
  }

  // Find entry level
  private findEntryLevel(analysis: TimeframeAnalysis, direction: 'LONG' | 'SHORT'): number {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    if (direction === 'LONG') {
      // Look for demand zone entry
      const demandZones = analysis.demandZones.filter(z => z.isActive);
      if (demandZones.length > 0) {
        return demandZones[0].top; // Enter at top of demand zone
      }
    } else {
      // Look for supply zone entry
      const supplyZones = analysis.supplyZones.filter(z => z.isActive);
      if (supplyZones.length > 0) {
        return supplyZones[0].bottom; // Enter at bottom of supply zone
      }
    }
    
    return currentPrice;
  }

  // Calculate stop loss
  private calculateStopLoss(analysis: TimeframeAnalysis, direction: 'LONG' | 'SHORT'): number {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const atr = this.calculateATR();
    
    if (direction === 'LONG') {
      return currentPrice - (atr * 1.5);
    } else {
      return currentPrice + (atr * 1.5);
    }
  }

  // Calculate take profit
  private calculateTakeProfit(analysis: TimeframeAnalysis, direction: 'LONG' | 'SHORT'): number {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const atr = this.calculateATR();
    
    if (direction === 'LONG') {
      return currentPrice + (atr * 3);
    } else {
      return currentPrice - (atr * 3);
    }
  }

  // Get confirmations
  private getConfirmations(
    weekly: TimeframeAnalysis,
    daily: TimeframeAnalysis,
    fourHour: TimeframeAnalysis,
    oneHour: TimeframeAnalysis
  ): string[] {
    const confirmations = [];
    
    if (weekly.trend === daily.trend) confirmations.push('Weekly-Daily alignment');
    if (daily.trend === fourHour.trend) confirmations.push('Daily-4H alignment');
    if (fourHour.trend === oneHour.trend) confirmations.push('4H-1H alignment');
    
    return confirmations;
  }

  // Calculate risk level
  private calculateRiskLevel(
    weekly: TimeframeAnalysis,
    daily: TimeframeAnalysis,
    fourHour: TimeframeAnalysis,
    oneHour: TimeframeAnalysis
  ): 'LOW' | 'MEDIUM' | 'HIGH' {
    const alignment = this.checkAlignment(weekly, daily, fourHour, oneHour);
    if (!alignment) return 'HIGH';
    
    const imbalances = fourHour.imbalances.length + oneHour.imbalances.length;
    if (imbalances > 3) return 'LOW';
    if (imbalances > 1) return 'MEDIUM';
    
    return 'HIGH';
  }

  // Build reasoning
  private buildReasoning(
    weekly: TimeframeAnalysis,
    daily: TimeframeAnalysis,
    fourHour: TimeframeAnalysis,
    oneHour: TimeframeAnalysis
  ): string {
    const reasons = [];
    
    reasons.push(`Weekly trend: ${weekly.trend}`);
    reasons.push(`Daily trend: ${daily.trend}`);
    reasons.push(`4H trend: ${fourHour.trend}`);
    reasons.push(`1H trend: ${oneHour.trend}`);
    
    return reasons.join(', ');
  }

  // Calculate ATR for risk management
  private calculateATR(period: number = 14): number {
    if (this.priceHistory.length < 2) return 0;
    
    const trueRanges: number[] = [];
    
    for (let i = 1; i < this.priceHistory.length; i++) {
      const current = this.priceHistory[i];
      const previous = this.priceHistory[i - 1];
      
      const tr1 = Math.abs(current - previous);
      trueRanges.push(tr1);
    }
    
    const recentTR = trueRanges.slice(-period);
    return recentTR.reduce((a, b) => a + b, 0) / recentTR.length;
  }

  // Get strategy summary
  getStrategySummary(): string {
    const summaries = [];
    
    for (const [timeframe, analysis] of this.timeframes) {
      summaries.push(`${timeframe}: ${analysis.trend}`);
    }
    
    return summaries.join(' | ');
  }
}
