// Candle Range Theory (CRT) Strategy
// This strategy focuses on price action based on significant candle ranges and liquidity dynamics.

export interface CandleRange {
  high: number;
  low: number;
  range: number; // Difference between high and low
  isIndecision: boolean; // Indicates if the candle is an indecision candle
}

export interface CRTSignal {
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  confirmation: string[];
  riskRewardRatio: number;
  reasoning: string;
}

export class CandleRangeTheory {
  private priceHistory: number[] = [];
  private candleRanges: CandleRange[] = [];

  constructor() {}

  // Analyze price action using Candle Range Theory
  analyzePriceAction(prices: number[]): CRTSignal | null {
    this.priceHistory = prices;
    this.identifyCandleRanges();

    const signal = this.generateSignal();
    return signal;
  }

  // Identify candle ranges and indecision candles
  private identifyCandleRanges() {
    this.candleRanges = [];

    for (let i = 1; i < this.priceHistory.length; i++) {
      const current = this.priceHistory[i];
      const previous = this.priceHistory[i - 1];

      const range = Math.abs(current - previous);
      const isIndecision = range < (previous * 0.01); // 1% range for indecision

      this.candleRanges.push({
        high: Math.max(current, previous),
        low: Math.min(current, previous),
        range,
        isIndecision
      });
    }
  }

  // Generate trading signal based on candle ranges
  private generateSignal(): CRTSignal | null {
    const lastCandle = this.candleRanges[this.candleRanges.length - 1];
    const secondLastCandle = this.candleRanges[this.candleRanges.length - 2];

    // Check for liquidity sweep
    if (lastCandle.isIndecision && !secondLastCandle.isIndecision) {
      const direction = lastCandle.high > secondLastCandle.high ? 'LONG' : 'SHORT';
      const entryPrice = direction === 'LONG' ? lastCandle.high : lastCandle.low;
      const stopLoss = direction === 'LONG' ? lastCandle.low : lastCandle.high;
      const takeProfit = direction === 'LONG' ? entryPrice + (entryPrice - stopLoss) * 2 : entryPrice - (stopLoss - entryPrice) * 2;

      return {
        direction,
        entryPrice,
        stopLoss,
        takeProfit,
        confirmation: ['Liquidity sweep confirmed', 'Indecision candle pattern'],
        riskRewardRatio: 2,
        reasoning: `Entry based on Candle Range Theory with ${direction} direction`
      };
    }

    return null; // No valid signal
  }
}
