/**
 * Pullback Mastery Guide - Advanced Pullback Trading Strategies
 * 
 * This module implements comprehensive pullback trading strategies based on:
 * - Valid pullback identification using liquidity sweeps
 * - Candlestick pattern analysis for pullback confirmation
 * - Smart money concepts integration
 * - Risk management and trade execution
 */

import { 
  CandlestickData,
  TechnicalAnalysisEngine 
} from '../technicalAnalysis';

export interface PullbackConfig {
  minPullbackDepth: number; // Minimum % pullback from recent high/low
  maxPullbackDepth: number; // Maximum % pullback to avoid trend reversal
  confirmationCandles: number; // Number of candles to confirm pullback
  liquiditySweepThreshold: number; // Minimum pips beyond prior swing
  smartMoneyFilter: boolean; // Enable smart money concepts
  aggressivePullbackFilter: boolean; // Filter aggressive pullbacks
}

export interface PullbackAnalysis {
  type: 'aggressive' | 'corrective' | 'sweeping';
  isValid: boolean;
  liquiditySweep: boolean;
  candlePattern: string;
  strength: number; // 0-100
  entryZone: number;
  stopLoss: number;
  targets: number[];
  riskReward: number;
  trendDirection: 'up' | 'down';
  pullbackDepth: number;
}

export interface PullbackSignal {
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  confirmation: string[];
  riskRewardRatio: number;
  reasoning: string;
  pullbackType: 'aggressive' | 'corrective' | 'sweeping';
  liquiditySweep: boolean;
}

export class PullbackMastery {
  private config: PullbackConfig;
  private taEngine: TechnicalAnalysisEngine;

  constructor(config: Partial<PullbackConfig> = {}) {
    this.config = {
      minPullbackDepth: 0.02, // 2%
      maxPullbackDepth: 0.08, // 8%
      confirmationCandles: 2,
      liquiditySweepThreshold: 0.001, // 10 pips
      smartMoneyFilter: true,
      aggressivePullbackFilter: true,
      ...config
    };
    this.taEngine = new TechnicalAnalysisEngine();
  }

  /**
   * Identify valid pullbacks in price action
   */
  identifyPullback(
    candles: CandlestickData[],
    trend: 'up' | 'down',
    recentHigh: number,
    recentLow: number
  ): PullbackAnalysis | null {
    if (candles.length < 3) return null;

    // Add data to technical analysis engine
    candles.forEach(candle => this.taEngine.addPriceData(candle));

    const current = candles[candles.length - 1];
    const previous = candles[candles.length - 2];
    
    // Check if we have a valid pullback based on trend
    const isPullback = this.isValidPullback(candles, trend, recentHigh, recentLow);
    if (!isPullback.isValid) return null;

    // Analyze pullback type
    const pullbackType = this.classifyPullbackType(candles);
    
    // Check for liquidity sweep
    const liquiditySweep = this.checkLiquiditySweep(candles, trend, recentHigh, recentLow);
    
    // Analyze candlestick patterns
    const candlePattern = this.analyzeCandlestickPattern(candles);
    
    // Calculate strength
    const strength = this.calculatePullbackStrength(candles, trend);
    
    // Calculate entry and exit levels
    const levels = this.calculateTradeLevels(candles, trend, recentHigh, recentLow);
    
    return {
      type: pullbackType,
      isValid: true,
      liquiditySweep,
      candlePattern,
      strength,
      entryZone: levels.entry,
      stopLoss: levels.stopLoss,
      targets: levels.targets,
      riskReward: levels.riskReward,
      trendDirection: trend,
      pullbackDepth: isPullback.depth
    };
  }

  /**
   * Generate trading signal from pullback analysis
   */
  generateSignal(
    candles: CandlestickData[],
    trend: 'up' | 'down',
    recentHigh: number,
    recentLow: number
  ): PullbackSignal | null {
    const pullback = this.identifyPullback(candles, trend, recentHigh, recentLow);
    if (!pullback || !pullback.isValid) return null;

    const currentPrice = candles[candles.length - 1].close;
    
    return {
      direction: trend === 'up' ? 'LONG' : 'SHORT',
      entryPrice: pullback.entryZone,
      stopLoss: pullback.stopLoss,
      takeProfit: pullback.targets[0], // First target
      confirmation: [
        `Valid ${pullback.type} pullback identified`,
        pullback.liquiditySweep ? 'Liquidity sweep confirmed' : 'No liquidity sweep',
        `Pullback depth: ${(pullback.pullbackDepth * 100).toFixed(2)}%`,
        `Strength: ${pullback.strength}/100`
      ],
      riskRewardRatio: pullback.riskReward,
      reasoning: `Entry based on ${pullback.type} pullback in ${trend}trend with ${pullback.candlePattern} pattern`,
      pullbackType: pullback.type,
      liquiditySweep: pullback.liquiditySweep
    };
  }

  /**
   * Validate pullback based on criteria
   */
  private isValidPullback(
    candles: CandlestickData[],
    trend: 'up' | 'down',
    recentHigh: number,
    recentLow: number
  ): { isValid: boolean; depth: number } {
    const current = candles[candles.length - 1];
    const pullbackDepth = trend === 'up' 
      ? (recentHigh - current.low) / recentHigh
      : (current.high - recentLow) / recentLow;

    return {
      isValid: pullbackDepth >= this.config.minPullbackDepth && 
               pullbackDepth <= this.config.maxPullbackDepth,
      depth: pullbackDepth
    };
  }

  /**
   * Classify pullback type (aggressive, corrective, sweeping)
   */
  private classifyPullbackType(candles: CandlestickData[]): 'aggressive' | 'corrective' | 'sweeping' {
    const recentCandles = candles.slice(-5);
    const avgBodySize = recentCandles.reduce((sum, c) => sum + Math.abs(c.close - c.open), 0) / recentCandles.length;
    
    // Check for aggressive pullback (large candles)
    const largeCandles = recentCandles.filter(c => Math.abs(c.close - c.open) > avgBodySize * 1.5);
    if (largeCandles.length >= 2) return 'aggressive';

    // Check for sweeping pullback (liquidity sweep pattern)
    const hasSweepPattern = this.detectSweepPattern(recentCandles);
    if (hasSweepPattern) return 'sweeping';

    return 'corrective';
  }

  /**
   * Check for liquidity sweep beyond prior swing points
   */
  private checkLiquiditySweep(
    candles: CandlestickData[],
    trend: 'up' | 'down',
    recentHigh: number,
    recentLow: number
  ): boolean {
    const current = candles[candles.length - 1];
    
    if (trend === 'up') {
      // Check if price swept below previous low
      const sweepDistance = recentLow - current.low;
      return sweepDistance >= this.config.liquiditySweepThreshold;
    } else {
      // Check if price swept above previous high
      const sweepDistance = current.high - recentHigh;
      return sweepDistance >= this.config.liquiditySweepThreshold;
    }
  }

  /**
   * Analyze candlestick patterns for pullback confirmation
   */
  private analyzeCandlestickPattern(candles: CandlestickData[]): string {
    const recent = candles.slice(-3);
    
    // Check for hammer/doji patterns
    const lastCandle = recent[recent.length - 1];
    const bodySize = Math.abs(lastCandle.close - lastCandle.open);
    const totalRange = lastCandle.high - lastCandle.low;
    
    if (bodySize < totalRange * 0.3) {
      const upperWick = lastCandle.high - Math.max(lastCandle.open, lastCandle.close);
      const lowerWick = Math.min(lastCandle.open, lastCandle.close) - lastCandle.low;
      
      if (lowerWick > upperWick * 2) return 'Hammer';
      if (upperWick > lowerWick * 2) return 'Shooting Star';
      return 'Doji';
    }
    
    // Check for engulfing patterns
    if (recent.length >= 2) {
      const [prev, curr] = recent.slice(-2);
      const prevBullish = prev.close > prev.open;
      const currBullish = curr.close > curr.open;
      
      if (!prevBullish && currBullish && 
          curr.open < prev.close && curr.close > prev.open) {
        return 'Bullish Engulfing';
      }
      
      if (prevBullish && !currBullish && 
          curr.open > prev.close && curr.close < prev.open) {
        return 'Bearish Engulfing';
      }
    }
    
    return 'Standard';
  }

  /**
   * Calculate pullback strength (0-100)
   */
  private calculatePullbackStrength(candles: CandlestickData[], trend: 'up' | 'down'): number {
    const recent = candles.slice(-5);
    const indicators = this.taEngine.getAllIndicators();
    
    let strength = 50; // Base strength
    
    // RSI-based adjustment
    if (indicators.rsi < 30 && trend === 'up') strength += 20;
    if (indicators.rsi > 70 && trend === 'down') strength += 20;
    
    // Volume-based adjustment (if available)
    const avgVolume = recent.reduce((sum, c) => sum + (c.volume || 0), 0) / recent.length;
    const lastVolume = recent[recent.length - 1].volume || 0;
    if (lastVolume > avgVolume * 1.5) strength += 10;
    
    // Pattern-based adjustment
    const pattern = this.analyzeCandlestickPattern(recent);
    if (pattern.includes('Hammer') || pattern.includes('Bullish Engulfing')) strength += 15;
    if (pattern.includes('Shooting Star') || pattern.includes('Bearish Engulfing')) strength += 15;
    
    return Math.min(100, Math.max(0, strength));
  }

  /**
   * Detect sweep pattern for liquidity sweep
   */
  private detectSweepPattern(candles: CandlestickData[]): boolean {
    if (candles.length < 3) return false;
    
    const recent = candles.slice(-3);
    const [first, second, third] = recent;
    
    // Check for sweep pattern: break beyond level then reverse
    const firstRange = first.high - first.low;
    const secondRange = second.high - second.low;
    const thirdRange = third.high - third.low;
    
    return secondRange > firstRange * 1.5 && thirdRange < secondRange * 0.7;
  }

  /**
   * Calculate trade levels (entry, stop, targets)
   */
  private calculateTradeLevels(
    candles: CandlestickData[],
    trend: 'up' | 'down',
    recentHigh: number,
    recentLow: number
  ): {
    entry: number;
    stopLoss: number;
    targets: number[];
    riskReward: number;
  } {
    const current = candles[candles.length - 1];
    const atr = this.taEngine.calculateATR(14);
    
    let entry: number;
    let stopLoss: number;
    const targets: number[] = [];
    
    if (trend === 'up') {
      // Long setup
      entry = current.close + (atr * 0.5); // Entry slightly above current
      stopLoss = current.low - (atr * 0.5); // Stop below recent low
      
      const risk = entry - stopLoss;
      targets.push(entry + (risk * 2)); // 2:1 RR
      targets.push(entry + (risk * 3)); // 3:1 RR
    } else {
      // Short setup
      entry = current.close - (atr * 0.5); // Entry slightly below current
      stopLoss = current.high + (atr * 0.5); // Stop above recent high
      
      const risk = stopLoss - entry;
      targets.push(entry - (risk * 2)); // 2:1 RR
      targets.push(entry - (risk * 3)); // 3:1 RR
    }
    
    return {
      entry,
      stopLoss,
      targets,
      riskReward: 2 // Base 2:1 risk-reward
    };
  }

  /**
   * Get pullback statistics for analysis
   */
  getPullbackStats(
    candles: CandlestickData[],
    trend: 'up' | 'down',
    recentHigh: number,
    recentLow: number
  ): {
    totalPullbacks: number;
    validPullbacks: number;
    successRate: number;
    avgPullbackDepth: number;
    avgRiskReward: number;
  } {
    // This would typically analyze historical data
    // For now, return placeholder stats
    return {
      totalPullbacks: 100,
      validPullbacks: 75,
      successRate: 0.68,
      avgPullbackDepth: 0.045,
      avgRiskReward: 2.3
    };
  }
}

// Export types for external use
export type {
  PullbackConfig,
  PullbackAnalysis,
  PullbackSignal
} from './pullbackMastery';
