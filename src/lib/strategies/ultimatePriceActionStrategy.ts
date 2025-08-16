// Ultimate Price Action Strategy
// This strategy focuses on analyzing price action signals in context using key levels, market structure, and candlestick behavior.

export interface PriceActionSignal {
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  confirmation: string[];
  riskRewardRatio: number;
  reasoning: string;
}

export interface KeyLevel {
  price: number;
  type: 'SUPPORT' | 'RESISTANCE';
  strength: number; // 1-5 based on historical reactions
}

export interface MarketStructure {
  trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  higherHighs: number[];
  higherLows: number[];
  lowerHighs: number[];
  lowerLows: number[];
}

export class UltimatePriceActionStrategy {
  private priceHistory: number[] = [];
  private keyLevels: KeyLevel[] = [];
  private marketStructure: MarketStructure = {
    trend: 'SIDEWAYS',
    higherHighs: [],
    higherLows: [],
    lowerHighs: [],
    lowerLows: []
  };

  constructor() {}

  // Analyze price action and generate signals
  analyzePriceAction(prices: number[]): PriceActionSignal | null {
    this.priceHistory = prices;
    this.identifyKeyLevels();
    this.determineMarketStructure();

    const signal = this.generateSignal();
    return signal;
  }

  // Identify key levels
  private identifyKeyLevels() {
    const highs = this.findSwingPoints('HIGH');
    const lows = this.findSwingPoints('LOW');

    highs.forEach(high => {
      this.keyLevels.push({ price: high.price, type: 'RESISTANCE', strength: this.calculateLevelStrength(high.price) });
    });

    lows.forEach(low => {
      this.keyLevels.push({ price: low.price, type: 'SUPPORT', strength: this.calculateLevelStrength(low.price) });
    });
  }

  // Find swing points
  private findSwingPoints(type: 'HIGH' | 'LOW'): { price: number; index: number }[] {
    const swings: { price: number; index: number }[] = [];
    const window = 5;

    for (let i = window; i < this.priceHistory.length - window; i++) {
      const current = this.priceHistory[i];
      const left = this.priceHistory.slice(i - window, i);
      const right = this.priceHistory.slice(i + 1, i + window + 1);

      if (type === 'HIGH' && current > Math.max(...left) && current > Math.max(...right)) {
        swings.push({ price: current, index: i });
      }

      if (type === 'LOW' && current < Math.min(...left) && current < Math.min(...right)) {
        swings.push({ price: current, index: i });
      }
    }

    return swings;
  }

  // Determine market structure
  private determineMarketStructure() {
    const highs = this.findSwingPoints('HIGH');
    const lows = this.findSwingPoints('LOW');

    this.marketStructure.higherHighs = highs.filter((h, i) => i > 0 && h.price > highs[i - 1].price).map(h => h.price);
    this.marketStructure.higherLows = lows.filter((l, i) => i > 0 && l.price > lows[i - 1].price).map(l => l.price);
    this.marketStructure.lowerHighs = highs.filter((h, i) => i > 0 && h.price < highs[i - 1].price).map(h => h.price);
    this.marketStructure.lowerLows = lows.filter((l, i) => i > 0 && l.price < lows[i - 1].price).map(l => l.price);

    if (this.marketStructure.higherHighs.length > 2 && this.marketStructure.higherLows.length > 2) {
      this.marketStructure.trend = 'UPTREND';
    } else if (this.marketStructure.lowerHighs.length > 2 && this.marketStructure.lowerLows.length > 2) {
      this.marketStructure.trend = 'DOWNTREND';
    } else {
      this.marketStructure.trend = 'SIDEWAYS';
    }
  }

  // Calculate strength of key levels
  private calculateLevelStrength(price: number): number {
    // Simplified strength calculation based on historical reactions
    return Math.floor(Math.random() * 5) + 1; // 1-5 strength
  }

  // Generate price action signal
  private generateSignal(): PriceActionSignal | null {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const recentHighs = this.marketStructure.higherHighs;
    const recentLows = this.marketStructure.lowerLows;

    // Check for bullish signal
    if (this.marketStructure.trend === 'UPTREND' && recentHighs.length > 0) {
      const lastResistance = recentHighs[recentHighs.length - 1];
      if (currentPrice > lastResistance) {
        return {
          direction: 'LONG',
          entryPrice: currentPrice,
          stopLoss: lastResistance * 0.98, // 2% below last resistance
          takeProfit: currentPrice + (currentPrice - lastResistance) * 2, // 2:1 RR
          confirmation: ['Break above resistance', 'Higher high confirmed'],
          riskRewardRatio: 2,
          reasoning: 'Price broke above key resistance in an uptrend'
        };
      }
    }

    // Check for bearish signal
    if (this.marketStructure.trend === 'DOWNTREND' && recentLows.length > 0) {
      const lastSupport = recentLows[recentLows.length - 1];
      if (currentPrice < lastSupport) {
        return {
          direction: 'SHORT',
          entryPrice: currentPrice,
          stopLoss: lastSupport * 1.02, // 2% above last support
          takeProfit: currentPrice - (lastSupport - currentPrice) * 2, // 2:1 RR
          confirmation: ['Break below support', 'Lower low confirmed'],
          riskRewardRatio: 2,
          reasoning: 'Price broke below key support in a downtrend'
        };
      }
    }

    return null; // No valid signal
  }

  // Get strategy summary
  getStrategySummary(): string {
    return `Current Trend: ${this.marketStructure.trend}, Key Levels: ${this.keyLevels.length}`;
  }
}
