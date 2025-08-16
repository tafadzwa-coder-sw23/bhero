// Technical Analysis Engine for Trading Signal Bot
export interface CandlestickData {
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  timestamp: number;
}

export interface TechnicalIndicators {
  sma: number[];
  ema: number[];
  rsi: number;
  macd: { macd: number; signal: number; histogram: number };
  bollinger: { upper: number; middle: number; lower: number };
  stochastic: { k: number; d: number };
  atr: number;
  adx: number;
}

export class TechnicalAnalysisEngine {
  private priceHistory: CandlestickData[] = [];
  
  constructor() {}

  // Add new price data
  addPriceData(data: CandlestickData) {
    this.priceHistory.push(data);
    // Keep only last 500 candles for performance
    if (this.priceHistory.length > 500) {
      this.priceHistory = this.priceHistory.slice(-500);
    }
  }

  // Simple Moving Average
  calculateSMA(period: number, prices?: number[]): number[] {
    const data = prices || this.priceHistory.map(d => d.close);
    const sma: number[] = [];
    
    for (let i = period - 1; i < data.length; i++) {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(sum / period);
    }
    
    return sma;
  }

  // Exponential Moving Average
  calculateEMA(period: number, prices?: number[]): number[] {
    const data = prices || this.priceHistory.map(d => d.close);
    const ema: number[] = [];
    const multiplier = 2 / (period + 1);
    
    if (data.length === 0) return [];
    
    ema[0] = data[0];
    
    for (let i = 1; i < data.length; i++) {
      ema[i] = (data[i] * multiplier) + (ema[i - 1] * (1 - multiplier));
    }
    
    return ema;
  }

  // Relative Strength Index
  calculateRSI(period: number = 14): number {
    if (this.priceHistory.length < period + 1) return 50;
    
    const prices = this.priceHistory.map(d => d.close);
    const gains: number[] = [];
    const losses: number[] = [];
    
    for (let i = 1; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }
    
    const avgGain = gains.slice(-period).reduce((a, b) => a + b, 0) / period;
    const avgLoss = losses.slice(-period).reduce((a, b) => a + b, 0) / period;
    
    if (avgLoss === 0) return 100;
    
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }

  // MACD (Moving Average Convergence Divergence)
  calculateMACD(fastPeriod: number = 12, slowPeriod: number = 26, signalPeriod: number = 9) {
    const prices = this.priceHistory.map(d => d.close);
    const fastEMA = this.calculateEMA(fastPeriod, prices);
    const slowEMA = this.calculateEMA(slowPeriod, prices);
    
    if (fastEMA.length === 0 || slowEMA.length === 0) {
      return { macd: 0, signal: 0, histogram: 0 };
    }
    
    const macdLine = fastEMA[fastEMA.length - 1] - slowEMA[slowEMA.length - 1];
    const signalLine = this.calculateEMA(signalPeriod, [macdLine])[0] || 0;
    const histogram = macdLine - signalLine;
    
    return { macd: macdLine, signal: signalLine, histogram };
  }

  // Bollinger Bands
  calculateBollingerBands(period: number = 20, stdDev: number = 2) {
    const prices = this.priceHistory.map(d => d.close);
    if (prices.length < period) {
      const lastPrice = prices[prices.length - 1] || 0;
      return { upper: lastPrice, middle: lastPrice, lower: lastPrice };
    }
    
    const sma = this.calculateSMA(period, prices);
    const lastSMA = sma[sma.length - 1];
    
    const recentPrices = prices.slice(-period);
    const variance = recentPrices.reduce((sum, price) => sum + Math.pow(price - lastSMA, 2), 0) / period;
    const standardDeviation = Math.sqrt(variance);
    
    return {
      upper: lastSMA + (standardDeviation * stdDev),
      middle: lastSMA,
      lower: lastSMA - (standardDeviation * stdDev)
    };
  }

  // Average True Range
  calculateATR(period: number = 14): number {
    if (this.priceHistory.length < 2) return 0;
    
    const trueRanges: number[] = [];
    
    for (let i = 1; i < this.priceHistory.length; i++) {
      const current = this.priceHistory[i];
      const previous = this.priceHistory[i - 1];
      
      const tr1 = current.high - current.low;
      const tr2 = Math.abs(current.high - previous.close);
      const tr3 = Math.abs(current.low - previous.close);
      
      trueRanges.push(Math.max(tr1, tr2, tr3));
    }
    
    const recentTR = trueRanges.slice(-period);
    return recentTR.reduce((a, b) => a + b, 0) / recentTR.length;
  }

  // Stochastic Oscillator
  calculateStochastic(kPeriod: number = 14, dPeriod: number = 3) {
    if (this.priceHistory.length < kPeriod) return { k: 50, d: 50 };
    
    const recent = this.priceHistory.slice(-kPeriod);
    const highestHigh = Math.max(...recent.map(d => d.high));
    const lowestLow = Math.min(...recent.map(d => d.low));
    const currentClose = this.priceHistory[this.priceHistory.length - 1].close;
    
    const k = ((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100;
    const d = k; // Simplified - normally would be SMA of %K
    
    return { k, d };
  }

  // Get all technical indicators
  getAllIndicators(): TechnicalIndicators {
    return {
      sma: this.calculateSMA(20),
      ema: this.calculateEMA(20),
      rsi: this.calculateRSI(),
      macd: this.calculateMACD(),
      bollinger: this.calculateBollingerBands(),
      stochastic: this.calculateStochastic(),
      atr: this.calculateATR(),
      adx: 25 // Placeholder - ADX calculation is complex
    };
  }

  // Pattern Recognition
  detectPinBar(): boolean {
    if (this.priceHistory.length < 2) return false;
    
    const current = this.priceHistory[this.priceHistory.length - 1];
    const bodySize = Math.abs(current.close - current.open);
    const totalRange = current.high - current.low;
    const upperWick = current.high - Math.max(current.open, current.close);
    const lowerWick = Math.min(current.open, current.close) - current.low;
    
    // Pin bar criteria: small body, long wick
    const isSmallBody = bodySize < (totalRange * 0.3);
    const hasLongWick = Math.max(upperWick, lowerWick) > (totalRange * 0.6);
    
    return isSmallBody && hasLongWick;
  }

  detectEngulfing(): 'BULLISH' | 'BEARISH' | null {
    if (this.priceHistory.length < 2) return null;
    
    const current = this.priceHistory[this.priceHistory.length - 1];
    const previous = this.priceHistory[this.priceHistory.length - 2];
    
    const currentBullish = current.close > current.open;
    const previousBearish = previous.close < previous.open;
    const currentEngulfsPrevious = current.open < previous.close && current.close > previous.open;
    
    if (currentBullish && previousBearish && currentEngulfsPrevious) {
      return 'BULLISH';
    }
    
    const currentBearish = current.close < current.open;
    const previousBullish = previous.close > previous.open;
    const currentEngulfsPreviousBearish = current.open > previous.close && current.close < previous.open;
    
    if (currentBearish && previousBullish && currentEngulfsPreviousBearish) {
      return 'BEARISH';
    }
    
    return null;
  }

  // Support and Resistance Detection
  findSupportResistance(): { support: number[]; resistance: number[] } {
    if (this.priceHistory.length < 20) return { support: [], resistance: [] };
    
    const highs = this.priceHistory.map(d => d.high);
    const lows = this.priceHistory.map(d => d.low);
    
    const resistance: number[] = [];
    const support: number[] = [];
    
    // Simple pivot point detection
    for (let i = 2; i < highs.length - 2; i++) {
      // Resistance (pivot high)
      if (highs[i] > highs[i-1] && highs[i] > highs[i-2] && 
          highs[i] > highs[i+1] && highs[i] > highs[i+2]) {
        resistance.push(highs[i]);
      }
      
      // Support (pivot low)
      if (lows[i] < lows[i-1] && lows[i] < lows[i-2] && 
          lows[i] < lows[i+1] && lows[i] < lows[i+2]) {
        support.push(lows[i]);
      }
    }
    
    return { support: support.slice(-5), resistance: resistance.slice(-5) };
  }

  // Market Structure Analysis
  detectBreakOfStructure(): 'BOS_BULLISH' | 'BOS_BEARISH' | null {
    if (this.priceHistory.length < 10) return null;
    
    const recent = this.priceHistory.slice(-10);
    const highs = recent.map(d => d.high);
    const lows = recent.map(d => d.low);
    
    const recentHigh = Math.max(...highs.slice(-5));
    const previousHigh = Math.max(...highs.slice(0, 5));
    const recentLow = Math.min(...lows.slice(-5));
    const previousLow = Math.min(...lows.slice(0, 5));
    
    // Bullish BOS: Recent high breaks previous high
    if (recentHigh > previousHigh * 1.001) { // 0.1% threshold
      return 'BOS_BULLISH';
    }
    
    // Bearish BOS: Recent low breaks previous low
    if (recentLow < previousLow * 0.999) { // 0.1% threshold
      return 'BOS_BEARISH';
    }
    
    return null;
  }

  // Fair Value Gap Detection
  detectFairValueGap(): { type: 'BULLISH_FVG' | 'BEARISH_FVG' | null; price: number } {
    if (this.priceHistory.length < 3) return { type: null, price: 0 };
    
    const candles = this.priceHistory.slice(-3);
    const [first, second, third] = candles;
    
    // Bullish FVG: Gap between first candle's high and third candle's low
    if (first.high < third.low && second.close > second.open) {
      return { type: 'BULLISH_FVG', price: (first.high + third.low) / 2 };
    }
    
    // Bearish FVG: Gap between first candle's low and third candle's high
    if (first.low > third.high && second.close < second.open) {
      return { type: 'BEARISH_FVG', price: (first.low + third.high) / 2 };
    }
    
    return { type: null, price: 0 };
  }
}
