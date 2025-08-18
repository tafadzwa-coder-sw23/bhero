// Comprehensive BoS & ChoCh (Break of Structure & Change of Character) Trading Strategy
// Based on the integrated approach combining market structure masterclass with smart money concepts

export interface MarketStructure {
  trend: 'UPTREND' | 'DOWNTREND' | 'CONSOLIDATION';
  higherHighs: number[];
  higherLows: number[];
  lowerHighs: number[];
  lowerLows: number[];
  swingPoints: SwingPoint[];
}

export interface SwingPoint {
  price: number;
  timestamp: number;
  type: 'HH' | 'HL' | 'LH' | 'LL';
  index: number;
}

export interface BoSSignal {
  type: 'BOS_BULLISH' | 'BOS_BEARISH';
  price: number;
  timestamp: number;
  confidence: number;
  structureLevel: string;
}

export interface ChoChSignal {
  type: 'CHOCH_BULLISH' | 'CHOCH_BEARISH';
  price: number;
  timestamp: number;
  confidence: number;
  brokenLevel: string;
}

export interface BoSChoChSetup {
  marketStructure: MarketStructure;
  bosSignal?: BoSSignal;
  chochSignal?: ChoChSignal;
  liquiditySweep?: LiquiditySweep;
  supplyDemandZone?: SupplyDemandZone;
  entryCriteria: EntryCriteria;
}

export interface LiquiditySweep {
  price: number;
  direction: 'ABOVE' | 'BELOW';
  liquidityLevel: string;
  sweepType: 'EQUAL_HIGHS' | 'EQUAL_LOWS' | 'DOUBLE_TOP' | 'DOUBLE_BOTTOM';
}

export interface SupplyDemandZone {
  top: number;
  bottom: number;
  type: 'SUPPLY' | 'DEMAND';
  strength: number; // 1-5 based on how many times price reacted
  timeframe: string;
}

export interface EntryCriteria {
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskRewardRatio: number;
  positionSize: number;
  confidence: number;
}

export class BoSChoChStrategy {
  private priceHistory: number[] = [];
  private swingPoints: SwingPoint[] = [];
  private marketStructure: MarketStructure = {
    trend: 'CONSOLIDATION',
    higherHighs: [],
    higherLows: [],
    lowerHighs: [],
    lowerLows: [],
    swingPoints: []
  };

  constructor() {}

  // Main analysis function
  analyzeMarketStructure(prices: number[]): BoSChoChSetup {
    this.priceHistory = prices;
    this.identifySwingPoints();
    this.determineMarketStructure();
    
    const bosSignal = this.detectBreakOfStructure();
    const chochSignal = this.detectChangeOfCharacter();
    const liquiditySweep = this.detectLiquiditySweep();
    const supplyDemandZone = this.identifySupplyDemandZone();
    
    const setup: BoSChoChSetup = {
      marketStructure: this.marketStructure,
      bosSignal,
      chochSignal,
      liquiditySweep,
      supplyDemandZone,
      entryCriteria: this.calculateEntryCriteria(bosSignal, chochSignal, supplyDemandZone)
    };
    
    return setup;
  }

  // Identify swing points and classify them
  private identifySwingPoints() {
    this.swingPoints = [];
    const window = 5; // Look 2 candles left and right
    
    for (let i = 2; i < this.priceHistory.length - 2; i++) {
      const current = this.priceHistory[i];
      const left = this.priceHistory.slice(i - 2, i);
      const right = this.priceHistory.slice(i + 1, i + 3);
      
      // Check for swing high
      if (current > Math.max(...left) && current > Math.max(...right)) {
        this.swingPoints.push({
          price: current,
          timestamp: Date.now() + i * 60000, // Mock timestamp
          type: this.determineSwingType(current, 'HIGH'),
          index: i
        });
      }
      
      // Check for swing low
      if (current < Math.min(...left) && current < Math.min(...right)) {
        this.swingPoints.push({
          price: current,
          timestamp: Date.now() + i * 60000,
          type: this.determineSwingType(current, 'LOW'),
          index: i
        });
      }
    }
  }

  // Determine swing point type based on market structure
  private determineSwingType(price: number, type: 'HIGH' | 'LOW'): 'HH' | 'HL' | 'LH' | 'LL' {
    const recentSwings = this.swingPoints.slice(-5);
    
    if (type === 'HIGH') {
      const lastHigh = recentSwings.filter(s => s.type === 'HH' || s.type === 'LH').pop();
      if (!lastHigh) return 'HH';
      return price > lastHigh.price ? 'HH' : 'LH';
    } else {
      const lastLow = recentSwings.filter(s => s.type === 'HL' || s.type === 'LL').pop();
      if (!lastLow) return 'LL';
      return price > lastLow.price ? 'HL' : 'LL';
    }
  }

  // Determine overall market structure
  private determineMarketStructure() {
    const highs = this.swingPoints.filter(s => s.type === 'HH' || s.type === 'LH');
    const lows = this.swingPoints.filter(s => s.type === 'HL' || s.type === 'LL');
    
    this.marketStructure.higherHighs = highs.filter(s => s.type === 'HH').map(s => s.price);
    this.marketStructure.lowerHighs = highs.filter(s => s.type === 'LH').map(s => s.price);
    this.marketStructure.higherLows = lows.filter(s => s.type === 'HL').map(s => s.price);
    this.marketStructure.lowerLows = lows.filter(s => s.type === 'LL').map(s => s.price);
    this.marketStructure.swingPoints = this.swingPoints;
    
    // Determine trend
    if (this.marketStructure.higherHighs.length > 2 && this.marketStructure.higherLows.length > 2) {
      this.marketStructure.trend = 'UPTREND';
    } else if (this.marketStructure.lowerHighs.length > 2 && this.marketStructure.lowerLows.length > 2) {
      this.marketStructure.trend = 'DOWNTREND';
    } else {
      this.marketStructure.trend = 'CONSOLIDATION';
    }
  }

  // Detect Break of Structure (BoS)
  private detectBreakOfStructure(): BoSSignal | undefined {
    if (this.swingPoints.length < 3) return undefined;
    
    const lastSwing = this.swingPoints[this.swingPoints.length - 1];
    const secondLastSwing = this.swingPoints[this.swingPoints.length - 2];
    
    // Bullish BOS: Price breaks above previous HH in uptrend
    if (this.marketStructure.trend === 'UPTREND' && lastSwing.type === 'HH') {
      const prevHH = Math.max(...this.marketStructure.higherHighs.slice(-3, -1));
      if (lastSwing.price > prevHH * 1.001) {
        return {
          type: 'BOS_BULLISH',
          price: lastSwing.price,
          timestamp: lastSwing.timestamp,
          confidence: this.calculateBoSConfidence(lastSwing, prevHH),
          structureLevel: 'HH'
        };
      }
    }
    
    // Bearish BOS: Price breaks below previous LL in downtrend
    if (this.marketStructure.trend === 'DOWNTREND' && lastSwing.type === 'LL') {
      const prevLL = Math.min(...this.marketStructure.lowerLows.slice(-3, -1));
      if (lastSwing.price < prevLL * 0.999) {
        return {
          type: 'BOS_BEARISH',
          price: lastSwing.price,
          timestamp: lastSwing.timestamp,
          confidence: this.calculateBoSConfidence(lastSwing, prevLL),
          structureLevel: 'LL'
        };
      }
    }
    
    return undefined;
  }

  // Detect Change of Character (ChoCh)
  private detectChangeOfCharacter(): ChoChSignal | undefined {
    if (this.swingPoints.length < 3) return undefined;
    
    const lastSwing = this.swingPoints[this.swingPoints.length - 1];
    
    // Bullish ChoCh: In downtrend, price breaks above recent LH
    if (this.marketStructure.trend === 'DOWNTREND' && lastSwing.type === 'HL') {
      const recentLH = Math.max(...this.marketStructure.lowerHighs.slice(-3));
      if (lastSwing.price > recentLH * 1.001) {
        return {
          type: 'CHOCH_BULLISH',
          price: lastSwing.price,
          timestamp: lastSwing.timestamp,
          confidence: this.calculateChoChConfidence(lastSwing, recentLH),
          brokenLevel: 'LH'
        };
      }
    }
    
    // Bearish ChoCh: In uptrend, price breaks below recent HL
    if (this.marketStructure.trend === 'UPTREND' && lastSwing.type === 'LH') {
      const recentHL = Math.min(...this.marketStructure.higherLows.slice(-3));
      if (lastSwing.price < recentHL * 0.999) {
        return {
          type: 'CHOCH_BEARISH',
          price: lastSwing.price,
          timestamp: lastSwing.timestamp,
          confidence: this.calculateChoChConfidence(lastSwing, recentHL),
          brokenLevel: 'HL'
        };
      }
    }
    
    return undefined;
  }

  // Detect liquidity sweeps
  private detectLiquiditySweep(): LiquiditySweep | undefined {
    if (this.priceHistory.length < 10) return undefined;
    
    const recent = this.priceHistory.slice(-10);
    const current = recent[recent.length - 1];
    
    // Look for equal highs/lows or double tops/bottoms
    const highs = recent.map(p => p.high);
    const lows = recent.map(p => p.low);
    
    // Check for equal highs (liquidity above)
    const equalHighs = this.findEqualLevels(highs, 0.001);
    if (equalHighs.length > 0 && current > Math.max(...equalHighs) * 1.001) {
      return {
        price: current,
        direction: 'ABOVE',
        liquidityLevel: 'EQUAL_HIGHS',
        sweepType: 'EQUAL_HIGHS'
      };
    }
    
    // Check for equal lows (liquidity below)
    const equalLows = this.findEqualLevels(lows, 0.001);
    if (equalLows.length > 0 && current < Math.min(...equalLows) * 0.999) {
      return {
        price: current,
        direction: 'BELOW',
        liquidityLevel: 'EQUAL_LOWS',
        sweepType: 'EQUAL_LOWS'
      };
    }
    
    return undefined;
  }

  // Find equal or near-equal price levels
  private findEqualLevels(prices: number[], tolerance: number): number[] {
    const levels: number[] = [];
    const sorted = [...prices].sort((a, b) => a - b);
    
    for (let i = 0; i < sorted.length - 1; i++) {
      if (Math.abs(sorted[i] - sorted[i + 1]) / sorted[i] < tolerance) {
        levels.push(sorted[i]);
      }
    }
    
    return [...new Set(levels)];
  }

  // Identify supply and demand zones
  private identifySupplyDemandZone(): SupplyDemandZone | undefined {
    if (this.swingPoints.length < 3) return undefined;
    
    const recentSwings = this.swingPoints.slice(-5);
    const prices = this.priceHistory;
    
    // Find demand zone (below recent swing low)
    const lowestSwing = Math.min(...recentSwings.map(s => s.price));
    const demandBottom = lowestSwing * 0.995;
    const demandTop = lowestSwing * 1.005;
    
    // Find supply zone (above recent swing high)
    const highestSwing = Math.max(...recentSwings.map(s => s.price));
    const supplyBottom = highestSwing * 0.995;
    const supplyTop = highestSwing * 1.005;
    
    // Determine which zone is more relevant based on current price
    const currentPrice = prices[prices.length - 1];
    
    if (currentPrice < demandTop) {
      return {
        top: demandTop,
        bottom: demandBottom,
        type: 'DEMAND',
        strength: 3, // Simplified strength calculation
        timeframe: '1H'
      };
    } else if (currentPrice > supplyBottom) {
      return {
        top: supplyTop,
        bottom: supplyBottom,
        type: 'SUPPLY',
        strength: 3,
        timeframe: '1H'
      };
    }
    
    return undefined;
  }

  // Calculate entry criteria
  private calculateEntryCriteria(
    bosSignal?: BoSSignal,
    chochSignal?: ChoChSignal,
    zone?: SupplyDemandZone
  ): EntryCriteria {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const atr = this.calculateATR();
    
    let entryPrice = currentPrice;
    let stopLoss = currentPrice - atr;
    let takeProfit = currentPrice + (atr * 2);
    let confidence = 50;
    
    if (bosSignal) {
      confidence += 20;
      if (bosSignal.type === 'BOS_BULLISH') {
        entryPrice = currentPrice;
        stopLoss = bosSignal.price - atr;
        takeProfit = bosSignal.price + (atr * 2);
      } else {
        entryPrice = currentPrice;
        stopLoss = bosSignal.price + atr;
        takeProfit = bosSignal.price - (atr * 2);
      }
    }
    
    if (chochSignal) {
      confidence += 15;
    }
    
    if (zone) {
      confidence += 10;
      if (zone.type === 'DEMAND') {
        entryPrice = zone.top;
        stopLoss = zone.bottom - atr;
        takeProfit = zone.top + (atr * 2);
      } else {
        entryPrice = zone.bottom;
        stopLoss = zone.top + atr;
        takeProfit = zone.bottom - (atr * 2);
      }
    }
    
    return {
      entryPrice,
      stopLoss,
      takeProfit,
      riskRewardRatio: 2,
      positionSize: 0.02, // 2% risk
      confidence: Math.min(95, confidence)
    };
  }

  // Calculate ATR for risk management
  private calculateATR(period: number = 14): number {
    if (this.priceHistory.length < 2) return 0;
    
    const trueRanges: number[] = [];
    
    for (let i = 1; i < this.priceHistory.length; i++) {
      const current = this.priceHistory[i];
      const previous = this.priceHistory[i - 1];
      
      const tr1 = current - this.priceHistory[i].low;
      const tr2 = Math.abs(current - previous);
      const tr3 = Math.abs(this.priceHistory[i].low - previous);
      
      trueRanges.push(Math.max(tr1, tr2, tr3));
    }
    
    const recentTR = trueRanges.slice(-period);
    return recentTR.reduce((a, b) => a + b, 0) / recentTR.length;
  }

  // Calculate confidence scores
  private calculateBoSConfidence(swing: SwingPoint, level: number): number {
    const distance = Math.abs(swing.price - level) / level;
    return Math.min(95, 50 + (distance * 1000));
  }

  private calculateChoChConfidence(swing: SwingPoint, level: number): number {
    const distance = Math.abs(swing.price - level) / level;
    return Math.min(90, 40 + (distance * 1000));
  }

  // Get strategy summary
  getStrategySummary(): string {
    const trend = this.marketStructure.trend;
    const hhCount = this.marketStructure.higherHighs.length;
    const hlCount = this.marketStructure.higherLows.length;
    const lhCount = this.marketStructure.lowerHighs.length;
    const llCount = this.marketStructure.lowerLows.length;
    
    return `Market: ${trend} | HH:${hhCount} HL:${hlCount} LH:${lhCount} LL:${llCount}`;
  }
}
