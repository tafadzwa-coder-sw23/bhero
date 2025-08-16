// Machine Learning Signal Generator for Trading Bot
import { TechnicalAnalysisEngine, CandlestickData, TechnicalIndicators } from './technicalAnalysis';

export interface MLFeatures {
  // Price features
  priceChange: number;
  priceChangePercent: number;
  volatility: number;
  
  // Technical indicators
  rsi: number;
  rsiDivergence: number;
  macdSignal: number;
  macdHistogram: number;
  bollingerPosition: number; // Where price is relative to bands
  stochasticK: number;
  stochasticD: number;
  atr: number;
  
  // Pattern features
  isPinBar: number; // 1 or 0
  isEngulfing: number; // 1 for bullish, -1 for bearish, 0 for none
  supportDistance: number;
  resistanceDistance: number;
  
  // Market structure
  bosSignal: number; // 1 for bullish BOS, -1 for bearish, 0 for none
  fvgSignal: number; // 1 for bullish FVG, -1 for bearish, 0 for none
  
  // Volume and momentum
  volumeRatio: number;
  momentumScore: number;
  trendStrength: number;
}

export interface MLSignal {
  type: 'CALL' | 'PUT';
  confidence: number; // 0-100
  strategy: string;
  entryPrice: number;
  takeProfit: number;
  stopLoss: number;
  reasoning: string;
  features: MLFeatures;
}

export class MachineLearningEngine {
  private technicalEngine: TechnicalAnalysisEngine;
  private historicalFeatures: MLFeatures[] = [];
  private signalHistory: { signal: MLSignal; outcome: number }[] = [];
  
  // Simple neural network weights (in real implementation, these would be trained)
  private weights = {
    rsi: { bullish: -0.3, bearish: 0.3 }, // RSI < 30 bullish, > 70 bearish
    macd: { bullish: 0.4, bearish: -0.4 },
    bollinger: { bullish: -0.2, bearish: 0.2 },
    stochastic: { bullish: -0.25, bearish: 0.25 },
    pinBar: { bullish: 0.3, bearish: 0.3 },
    engulfing: { bullish: 0.4, bearish: 0.4 },
    bos: { bullish: 0.5, bearish: 0.5 },
    fvg: { bullish: 0.3, bearish: 0.3 },
    momentum: { bullish: 0.2, bearish: 0.2 },
    trend: { bullish: 0.3, bearish: 0.3 }
  };
  
  constructor(technicalEngine: TechnicalAnalysisEngine) {
    this.technicalEngine = technicalEngine;
  }

  // Extract features from current market data
  extractFeatures(currentPrice: number, priceHistory: number[]): MLFeatures {
    const indicators = this.technicalEngine.getAllIndicators();
    const supportResistance = this.technicalEngine.findSupportResistance();
    const bosSignal = this.technicalEngine.detectBreakOfStructure();
    const fvgSignal = this.technicalEngine.detectFairValueGap();
    const isPinBar = this.technicalEngine.detectPinBar();
    const engulfing = this.technicalEngine.detectEngulfing();
    
    // Calculate price change
    const previousPrice = priceHistory[priceHistory.length - 2] || currentPrice;
    const priceChange = currentPrice - previousPrice;
    const priceChangePercent = (priceChange / previousPrice) * 100;
    
    // Calculate volatility (standard deviation of recent price changes)
    const recentChanges = priceHistory.slice(-20).map((price, i, arr) => 
      i > 0 ? (price - arr[i-1]) / arr[i-1] : 0
    ).slice(1);
    const volatility = this.calculateStandardDeviation(recentChanges);
    
    // RSI divergence (simplified)
    const rsiDivergence = this.calculateRSIDivergence(priceHistory, indicators.rsi);
    
    // Bollinger position (where price is relative to bands)
    const bollingerPosition = indicators.bollinger.upper !== indicators.bollinger.lower 
      ? (currentPrice - indicators.bollinger.lower) / (indicators.bollinger.upper - indicators.bollinger.lower)
      : 0.5;
    
    // Support/Resistance distance
    const nearestSupport = supportResistance.support.length > 0 
      ? Math.min(...supportResistance.support.map(s => Math.abs(currentPrice - s)))
      : Infinity;
    const nearestResistance = supportResistance.resistance.length > 0
      ? Math.min(...supportResistance.resistance.map(r => Math.abs(currentPrice - r)))
      : Infinity;
    
    // Momentum score
    const momentumScore = this.calculateMomentumScore(priceHistory);
    
    // Trend strength
    const trendStrength = this.calculateTrendStrength(indicators);
    
    return {
      priceChange,
      priceChangePercent,
      volatility,
      rsi: indicators.rsi,
      rsiDivergence,
      macdSignal: indicators.macd.signal,
      macdHistogram: indicators.macd.histogram,
      bollingerPosition,
      stochasticK: indicators.stochastic.k,
      stochasticD: indicators.stochastic.d,
      atr: indicators.atr,
      isPinBar: isPinBar ? 1 : 0,
      isEngulfing: engulfing === 'BULLISH' ? 1 : engulfing === 'BEARISH' ? -1 : 0,
      supportDistance: nearestSupport === Infinity ? 1 : nearestSupport / currentPrice,
      resistanceDistance: nearestResistance === Infinity ? 1 : nearestResistance / currentPrice,
      bosSignal: bosSignal === 'BOS_BULLISH' ? 1 : bosSignal === 'BOS_BEARISH' ? -1 : 0,
      fvgSignal: fvgSignal.type === 'BULLISH_FVG' ? 1 : fvgSignal.type === 'BEARISH_FVG' ? -1 : 0,
      volumeRatio: 1, // Placeholder - would need volume data
      momentumScore,
      trendStrength
    };
  }

  // Generate ML-powered trading signal
  generateSignal(currentPrice: number, priceHistory: number[]): MLSignal | null {
    const features = this.extractFeatures(currentPrice, priceHistory);
    this.historicalFeatures.push(features);
    
    // Keep only recent features for performance
    if (this.historicalFeatures.length > 1000) {
      this.historicalFeatures = this.historicalFeatures.slice(-1000);
    }
    
    // Calculate bullish and bearish scores
    const bullishScore = this.calculateBullishScore(features);
    const bearishScore = this.calculateBearishScore(features);
    
    // Determine signal strength and type
    const signalStrength = Math.abs(bullishScore - bearishScore);
    const minConfidence = 60; // Minimum confidence threshold
    
    if (signalStrength < 0.3) return null; // No clear signal
    
    const isBullish = bullishScore > bearishScore;
    const confidence = Math.min(95, Math.max(minConfidence, signalStrength * 100));
    
    if (confidence < minConfidence) return null;
    
    // Determine strategy based on dominant features
    const strategy = this.determineStrategy(features, isBullish);
    
    // Calculate entry, TP, and SL
    const atr = features.atr || (currentPrice * 0.001); // Fallback ATR
    const riskRewardRatio = 1.5;
    
    let entryPrice = currentPrice;
    let takeProfit: number;
    let stopLoss: number;
    
    if (isBullish) {
      takeProfit = entryPrice + (atr * riskRewardRatio);
      stopLoss = entryPrice - atr;
    } else {
      takeProfit = entryPrice - (atr * riskRewardRatio);
      stopLoss = entryPrice + atr;
    }
    
    // Generate reasoning
    const reasoning = this.generateReasoning(features, isBullish);
    
    const signal: MLSignal = {
      type: isBullish ? 'CALL' : 'PUT',
      confidence: Math.round(confidence),
      strategy,
      entryPrice,
      takeProfit,
      stopLoss,
      reasoning,
      features
    };
    
    return signal;
  }

  // Calculate bullish score using ML weights
  private calculateBullishScore(features: MLFeatures): number {
    let score = 0;
    
    // RSI oversold
    if (features.rsi < 30) score += this.weights.rsi.bullish;
    
    // MACD bullish crossover
    if (features.macdHistogram > 0) score += this.weights.macd.bullish;
    
    // Price near lower Bollinger Band
    if (features.bollingerPosition < 0.2) score += this.weights.bollinger.bullish;
    
    // Stochastic oversold
    if (features.stochasticK < 20) score += this.weights.stochastic.bullish;
    
    // Pin bar (reversal pattern)
    if (features.isPinBar === 1) score += this.weights.pinBar.bullish;
    
    // Bullish engulfing
    if (features.isEngulfing === 1) score += this.weights.engulfing.bullish;
    
    // Bullish break of structure
    if (features.bosSignal === 1) score += this.weights.bos.bullish;
    
    // Bullish fair value gap
    if (features.fvgSignal === 1) score += this.weights.fvg.bullish;
    
    // Positive momentum
    if (features.momentumScore > 0) score += this.weights.momentum.bullish;
    
    // Strong uptrend
    if (features.trendStrength > 0.5) score += this.weights.trend.bullish;
    
    // Near support level
    if (features.supportDistance < 0.01) score += 0.2;
    
    return score;
  }

  // Calculate bearish score using ML weights
  private calculateBearishScore(features: MLFeatures): number {
    let score = 0;
    
    // RSI overbought
    if (features.rsi > 70) score += this.weights.rsi.bearish;
    
    // MACD bearish crossover
    if (features.macdHistogram < 0) score += this.weights.macd.bearish;
    
    // Price near upper Bollinger Band
    if (features.bollingerPosition > 0.8) score += this.weights.bollinger.bearish;
    
    // Stochastic overbought
    if (features.stochasticK > 80) score += this.weights.stochastic.bearish;
    
    // Pin bar (reversal pattern)
    if (features.isPinBar === 1) score += this.weights.pinBar.bearish;
    
    // Bearish engulfing
    if (features.isEngulfing === -1) score += this.weights.engulfing.bearish;
    
    // Bearish break of structure
    if (features.bosSignal === -1) score += this.weights.bos.bearish;
    
    // Bearish fair value gap
    if (features.fvgSignal === -1) score += this.weights.fvg.bearish;
    
    // Negative momentum
    if (features.momentumScore < 0) score += this.weights.momentum.bearish;
    
    // Strong downtrend
    if (features.trendStrength < -0.5) score += this.weights.trend.bearish;
    
    // Near resistance level
    if (features.resistanceDistance < 0.01) score += 0.2;
    
    return score;
  }

  // Determine primary strategy based on features
  private determineStrategy(features: MLFeatures, isBullish: boolean): string {
    const strategies = [];
    
    if (features.bosSignal !== 0) strategies.push('BOS_CHOCH');
    if (features.fvgSignal !== 0) strategies.push('FVG');
    if (features.isPinBar === 1 || features.isEngulfing !== 0) strategies.push('PRICE_ACTION');
    if (features.supportDistance < 0.01 || features.resistanceDistance < 0.01) strategies.push('SUPPLY_DEMAND');
    if (features.rsi < 30 || features.rsi > 70) strategies.push('CRT');
    
    return strategies.length > 0 ? strategies[0] : 'MULTI_STRATEGY';
  }

  // Generate human-readable reasoning
  private generateReasoning(features: MLFeatures, isBullish: boolean): string {
    const reasons = [];
    
    if (isBullish) {
      if (features.rsi < 30) reasons.push('RSI oversold');
      if (features.bollingerPosition < 0.2) reasons.push('Price near lower BB');
      if (features.isEngulfing === 1) reasons.push('Bullish engulfing pattern');
      if (features.bosSignal === 1) reasons.push('Bullish break of structure');
      if (features.fvgSignal === 1) reasons.push('Bullish fair value gap');
      if (features.supportDistance < 0.01) reasons.push('Price at support');
    } else {
      if (features.rsi > 70) reasons.push('RSI overbought');
      if (features.bollingerPosition > 0.8) reasons.push('Price near upper BB');
      if (features.isEngulfing === -1) reasons.push('Bearish engulfing pattern');
      if (features.bosSignal === -1) reasons.push('Bearish break of structure');
      if (features.fvgSignal === -1) reasons.push('Bearish fair value gap');
      if (features.resistanceDistance < 0.01) reasons.push('Price at resistance');
    }
    
    if (features.isPinBar === 1) reasons.push('Pin bar reversal');
    if (Math.abs(features.macdHistogram) > 0.001) {
      reasons.push(features.macdHistogram > 0 ? 'MACD bullish momentum' : 'MACD bearish momentum');
    }
    
    return reasons.slice(0, 3).join(', ') || 'Multi-factor confluence';
  }

  // Utility functions
  private calculateStandardDeviation(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  private calculateRSIDivergence(prices: number[], rsi: number): number {
    // Simplified divergence calculation
    if (prices.length < 10) return 0;
    
    const recentPrices = prices.slice(-10);
    const priceSlope = (recentPrices[recentPrices.length - 1] - recentPrices[0]) / recentPrices.length;
    const rsiSlope = rsi - 50; // Simplified RSI slope
    
    // Divergence occurs when price and RSI move in opposite directions
    return priceSlope * rsiSlope < 0 ? Math.abs(priceSlope) : 0;
  }

  private calculateMomentumScore(prices: number[]): number {
    if (prices.length < 5) return 0;
    
    const recent = prices.slice(-5);
    let momentum = 0;
    
    for (let i = 1; i < recent.length; i++) {
      momentum += (recent[i] - recent[i-1]) / recent[i-1];
    }
    
    return momentum / (recent.length - 1);
  }

  private calculateTrendStrength(indicators: TechnicalIndicators): number {
    // Simplified trend strength based on EMA slope
    if (indicators.ema.length < 2) return 0;
    
    const emaSlope = indicators.ema[indicators.ema.length - 1] - indicators.ema[indicators.ema.length - 2];
    return Math.tanh(emaSlope * 1000); // Normalize between -1 and 1
  }

  // Learning and adaptation methods
  recordSignalOutcome(signal: MLSignal, outcome: number) {
    this.signalHistory.push({ signal, outcome });
    
    // Keep only recent history
    if (this.signalHistory.length > 500) {
      this.signalHistory = this.signalHistory.slice(-500);
    }
    
    // Simple weight adjustment based on outcomes
    this.adaptWeights();
  }

  private adaptWeights() {
    // Simple reinforcement learning - adjust weights based on recent performance
    const recentSignals = this.signalHistory.slice(-50);
    if (recentSignals.length < 10) return;
    
    const successRate = recentSignals.filter(s => s.outcome > 0).length / recentSignals.length;
    const adaptationRate = 0.01;
    
    // If success rate is low, slightly reduce all weights
    if (successRate < 0.4) {
      Object.keys(this.weights).forEach(key => {
        const weight = this.weights[key as keyof typeof this.weights];
        if (typeof weight === 'object') {
          weight.bullish *= (1 - adaptationRate);
          weight.bearish *= (1 - adaptationRate);
        }
      });
    }
    // If success rate is high, slightly increase weights
    else if (successRate > 0.6) {
      Object.keys(this.weights).forEach(key => {
        const weight = this.weights[key as keyof typeof this.weights];
        if (typeof weight === 'object') {
          weight.bullish *= (1 + adaptationRate);
          weight.bearish *= (1 + adaptationRate);
        }
      });
    }
  }

  // Get model performance metrics
  getPerformanceMetrics() {
    if (this.signalHistory.length === 0) {
      return { totalSignals: 0, successRate: 0, avgConfidence: 0 };
    }
    
    const totalSignals = this.signalHistory.length;
    const successfulSignals = this.signalHistory.filter(s => s.outcome > 0).length;
    const successRate = successfulSignals / totalSignals;
    const avgConfidence = this.signalHistory.reduce((sum, s) => sum + s.signal.confidence, 0) / totalSignals;
    
    return {
      totalSignals,
      successRate: Math.round(successRate * 100),
      avgConfidence: Math.round(avgConfidence)
    };
  }
}
