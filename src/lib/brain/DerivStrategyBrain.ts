// Deriv API Integrated Strategy Brain
// Analyzes real-time price data from Deriv API and selects optimal strategies

import { MachineLearningEngine, MLSignal } from '../machineLearning';
import { BoSChoChStrategy } from '../strategies/bosChoChStrategy';
import { DiscountPremiumStrategy } from '../strategies/discountPremiumStrategy';
import { TopDownAnalysis } from '../strategies/topDownAnalysis';
import { LiquidityMastery } from '../strategies/liquidityMastery';
import { SupplyDemandMasterclass } from '../strategies/supplyDemandMasterclass';
import { NoIndicatorScalpingStrategy } from '../strategies/NoIndicatorScalpingStrategy';
import { TechnicalAnalysisEngine } from '../technicalAnalysis';

export interface DerivStrategyScore {
  strategy: string;
  score: number;
  confidence: number;
  reasoning: string;
  entryPrice: number;
  takeProfit: number;
  stopLoss: number;
  pullbackLevels: number[];
  currentPrice: number;
}

export interface DerivBrainAnalysis {
  symbol: string;
  currentPrice: number;
  marketStructure: string;
  trendStrength: number;
  volatility: number;
  liquidity: number;
  strategyScores: DerivStrategyScore[];
  selectedStrategy: DerivStrategyScore;
  signal: MLSignal;
  timestamp: number;
}

export class DerivStrategyBrain {
  private mlEngine: MachineLearningEngine;
  private technicalEngine: TechnicalAnalysisEngine;
  private strategies: Map<string, any> = new Map();
  private priceHistory: Map<string, number[]> = new Map();
  
  constructor() {
    this.technicalEngine = new TechnicalAnalysisEngine();
    this.mlEngine = new MachineLearningEngine(this.technicalEngine);
    
    // Initialize strategies
    this.strategies.set('bosChoCh', new BoSChoChStrategy());
    this.strategies.set('discountPremium', new DiscountPremiumStrategy());
    this.strategies.set('topDown', new TopDownAnalysis());
    this.strategies.set('liquidity', new LiquidityMastery());
    this.strategies.set('supplyDemand', new SupplyDemandMasterclass());
  }

  /**
   * Main analysis function - analyzes real-time market data
   */
  async analyzeMarket(symbol: string, currentPrice: number, priceHistory: number[]): Promise<DerivBrainAnalysis> {
    try {
      // Store price history
      this.priceHistory.set(symbol, priceHistory);
      
      // Get market structure analysis
      const marketStructure = this.analyzeMarketStructure(priceHistory);
      const trendStrength = this.calculateTrendStrength(priceHistory);
      const volatility = this.calculateVolatility(priceHistory);
      const liquidity = this.analyzeLiquidity(priceHistory);
      
      // Score all strategies
      const strategyScores = this.scoreAllStrategies(
        currentPrice, 
        marketStructure, 
        trendStrength, 
        volatility, 
        liquidity
      );
      
      // Select best strategy
      const selectedStrategy = strategyScores.reduce((best, current) => 
        current.score > best.score ? current : best
      );
      
      // Update strategy with current price
      selectedStrategy.currentPrice = currentPrice;
      
      // Generate ML signal
      const mlSignal = this.mlEngine.generateSignal(currentPrice, priceHistory);
      
      return {
        symbol,
        currentPrice,
        marketStructure: marketStructure.trend,
        trendStrength,
        volatility,
        liquidity,
        strategyScores,
        selectedStrategy,
        signal: mlSignal || this.createFallbackSignal(currentPrice, selectedStrategy),
        timestamp: Date.now()
      };
      
    } catch (error) {
      console.error('Error analyzing market:', error);
      throw new Error(`Failed to analyze ${symbol}: ${error.message}`);
    }
  }

  /**
   * Continuous market monitoring
   */
  startMonitoring(symbol: string, currentPrice: number, priceHistory: number[], callback: (analysis: DerivBrainAnalysis) => void, interval: number = 60000) {
    const monitor = async () => {
      try {
        const analysis = await this.analyzeMarket(symbol, currentPrice, priceHistory);
        callback(analysis);
      } catch (error) {
        console.error('Monitoring error:', error);
      }
    };
    
    // Initial analysis
    monitor();
    
    // Set up interval
    return setInterval(monitor, interval);
  }

  /**
   * Analyze market structure using swing points
   */
  private analyzeMarketStructure(prices: number[]) {
    const swingPoints = this.identifySwingPoints(prices);
    
    const higherHighs = [];
    const higherLows = [];
    const lowerHighs = [];
    const lowerLows = [];
    
    for (let i = 1; i < swingPoints.length; i++) {
      const current = swingPoints[i];
      const previous = swingPoints[i - 1];
      
      if (current.type === 'HH') {
        higherHighs.push(current.price);
      } else if (current.type === 'HL') {
        higherLows.push(current.price);
      } else if (current.type === 'LH') {
        lowerHighs.push(current.price);
      } else if (current.type === 'LL') {
        lowerLows.push(current.price);
      }
    }
    
    let trend = 'CONSOLIDATION';
    if (higherHighs.length > 2 && higherLows.length > 2) {
      trend = 'UPTREND';
    } else if (lowerHighs.length > 2 && lowerLows.length > 2) {
      trend = 'DOWNTREND';
    }
    
    return {
      trend,
      higherHighs,
      higherLows,
      lowerHighs,
      lowerLows,
      swingPoints
    };
  }

  /**
   * Identify swing points for market structure analysis
   */
  private identifySwingPoints(prices: number[]) {
    const swingPoints = [];
    const window = 5;
    
    for (let i = window; i < prices.length - window; i++) {
      const current = prices[i];
      const left = prices.slice(i - window, i);
      const right = prices.slice(i + 1, i + window + 1);
      
      // Swing high
      if (current > Math.max(...left) && current > Math.max(...right)) {
        swingPoints.push({
          price: current,
          type: 'HH',
          index: i
        });
      }
      
      // Swing low
      if (current < Math.min(...left) && current < Math.min(...right)) {
        swingPoints.push({
          price: current,
          type: 'LL',
          index: i
        });
      }
    }
    
    return swingPoints;
  }

  /**
   * Calculate trend strength based on market structure
   */
  private calculateTrendStrength(prices: number[]) {
    const structure = this.analyzeMarketStructure(prices);
    
    const hhCount = structure.higherHighs.length;
    const hlCount = structure.higherLows.length;
    const lhCount = structure.lowerHighs.length;
    const llCount = structure.lowerLows.length;
    
    const totalSwings = hhCount + hlCount + lhCount + llCount;
    if (totalSwings === 0) return 0;
    
    const uptrendScore = (hhCount + hlCount) / totalSwings;
    const downtrendScore = (lhCount + llCount) / totalSwings;
    
    return Math.abs(uptrendScore - downtrendScore);
  }

  /**
   * Calculate volatility using ATR
   */
  private calculateVolatility(prices: number[]) {
    if (prices.length < 14) return 0.01;
    
    // Calculate ATR-like volatility
    const recentPrices = prices.slice(-14);
    const changes = [];
    
    for (let i = 1; i < recentPrices.length; i++) {
      const change = Math.abs(recentPrices[i] - recentPrices[i-1]) / recentPrices[i-1];
      changes.push(change);
    }
    
    const atr = changes.reduce((sum, change) => sum + change, 0) / changes.length;
    return atr;
  }

  /**
   * Analyze liquidity levels
   */
  private analyzeLiquidity(prices: number[]) {
    const swingPoints = this.identifySwingPoints(prices);
    const equalLevels = this.findEqualLevels(prices);
    
    const liquidityScore = (swingPoints.length + equalLevels.length) / prices.length;
    return Math.min(1, liquidityScore * 10);
  }

  /**
   * Find equal or near-equal price levels for liquidity analysis
   */
  private findEqualLevels(prices: number[]) {
    const levels = [];
    const tolerance = 0.001;
    
    for (let i = 0; i < prices.length - 1; i++) {
      for (let j = i + 1; j < prices.length; j++) {
        const diff = Math.abs(prices[i] - prices[j]) / prices[i];
        if (diff < tolerance) {
          levels.push(prices[i]);
        }
      }
    }
    
    return [...new Set(levels)];
  }

  /**
   * Score all available strategies based on current market conditions
   */
  private scoreAllStrategies(
    currentPrice: number,
    structure: any,
    trendStrength: number,
    volatility: number,
    liquidity: number
  ): DerivStrategyScore[] {
    const scores: DerivStrategyScore[] = [];
    
    // BoS ChoCh Strategy
    const bosScore = this.scoreBoSChoCh(structure, trendStrength, volatility, currentPrice);
    scores.push(bosScore);
    
    // Discount Premium Strategy
    const discountScore = this.scoreDiscountPremium(structure, volatility, currentPrice);
    scores.push(discountScore);
    
    // Top Down Analysis
    const topDownScore = this.scoreTopDown(trendStrength, volatility, currentPrice);
    scores.push(topDownScore);
    
    // Liquidity Mastery
    const liquidityScore = this.scoreLiquidity(liquidity, volatility, currentPrice);
    scores.push(liquidityScore);
    
    // Supply Demand Strategy
    const supplyDemandScore = this.scoreSupplyDemand(structure, volatility, currentPrice);
    scores.push(supplyDemandScore);
    
    return scores.sort((a, b) => b.score - a.score);
  }

  /**
   * Score BoS ChoCh strategy
   */
  private scoreBoSChoCh(structure: any, trendStrength: number, volatility: number, currentPrice: number) {
    const hhCount = structure.higherHighs.length;
    const hlCount = structure.higherLows.length;
    const lhCount = structure.lowerHighs.length;
    const llCount = structure.lowerLows.length;
    
    const structureScore = (hhCount + hlCount + lhCount + llCount) / 10;
    const volatilityScore = 1 - Math.min(1, volatility * 5);
    
    const score = (structureScore * 0.6 + volatilityScore * 0.4) * 100;
    
    // Calculate entry, TP, SL based on current price
    const atr = this.calculateVolatility([currentPrice]) * currentPrice;
    const riskReward = 2;
    
    let entryPrice = currentPrice;
    let takeProfit = currentPrice + (atr * riskReward);
    let stopLoss = currentPrice - atr;
    
    if (structure.trend === 'DOWNTREND') {
      takeProfit = currentPrice - (atr * riskReward);
      stopLoss = currentPrice + atr;
    }
    
    return {
      strategy: 'BoS_ChoCh',
      score,
      confidence: Math.min(95, score),
      reasoning: `Market structure: ${structure.trend}, ${hhCount}HH, ${hlCount}HL, ${lhCount}LH, ${llCount}LL`,
      entryPrice,
      takeProfit,
      stopLoss,
      pullbackLevels: this.calculatePullbackLevels(currentPrice, structure),
      currentPrice
    };
  }

  /**
   * Score Discount Premium strategy
   */
  private scoreDiscountPremium(structure: any, volatility: number, currentPrice: number) {
    const volatilityScore = 1 - Math.min(1, volatility * 3);
    const trendScore = structure.trend === 'UPTREND' || structure.trend === 'DOWNTREND' ? 0.8 : 0.2;
    
    const score = (volatilityScore * 0.7 + trendScore * 0.3) * 100;
    
    const atr = this.calculateVolatility([currentPrice]) * currentPrice;
    const riskReward = 1.5;
    
    let entryPrice = currentPrice;
    let takeProfit = currentPrice + (atr * riskReward);
    let stopLoss = currentPrice - atr;
    
    if (structure.trend === 'DOWNTREND') {
      takeProfit = currentPrice - (atr * riskReward);
      stopLoss = currentPrice + atr;
    }
    
    return {
      strategy: 'Discount_Premium',
      score,
      confidence: Math.min(90, score),
      reasoning: `Volatility: ${volatility.toFixed(4)}, Trend: ${structure.trend}`,
      entryPrice,
      takeProfit,
      stopLoss,
      pullbackLevels: this.calculatePullbackLevels(currentPrice, structure),
      currentPrice
    };
  }

  /**
   * Score Top Down Analysis
   */
  private scoreTopDown(trendStrength: number, volatility: number, currentPrice: number) {
    const trendScore = trendStrength;
    const volatilityScore = 1 - Math.min(1, volatility * 2);
    
    const score = (trendScore * 0.6 + volatilityScore * 0.4) * 100;
    
    const atr = this.calculateVolatility([currentPrice]) * currentPrice;
    const riskReward = 2.5;
    
    let entryPrice = currentPrice;
    let takeProfit = currentPrice + (atr * riskReward);
    let stopLoss = currentPrice - atr;
    
    return {
      strategy: 'Top_Down',
      score,
      confidence: Math.min(85, score),
      reasoning: `Trend strength: ${trendStrength.toFixed(2)}, Volatility: ${volatility.toFixed(4)}`,
      entryPrice,
      takeProfit,
      stopLoss,
      pullbackLevels: this.calculatePullbackLevels(currentPrice, { trend: 'UPTREND' }),
      currentPrice
    };
  }

  /**
   * Score Liquidity Mastery
   */
  private scoreLiquidity(liquidity: number, volatility: number, currentPrice: number) {
    const liquidityScore = liquidity;
    const volatilityScore = 1 - Math.min(1, volatility * 4);
    
    const score = (liquidityScore * 0.5 + volatilityScore * 0.5) * 100;
    
    const atr = this.calculateVolatility([currentPrice]) * currentPrice;
    const riskReward = 1.8;
    
    let entryPrice = currentPrice;
    let takeProfit = currentPrice + (atr * riskReward);
    let stopLoss = currentPrice - atr;
    
    return {
      strategy: 'Liquidity_Mastery',
      score,
      confidence: Math.min(80, score),
      reasoning: `Liquidity: ${liquidity.toFixed(2)}, Volatility: ${volatility.toFixed(4)}`,
      entryPrice,
      takeProfit,
      stopLoss,
      pullbackLevels: this.calculatePullbackLevels(currentPrice, { trend: 'UPTREND' }),
      currentPrice
    };
  }

  /**
   * Score Supply Demand strategy
   */
  private scoreSupplyDemand(structure: any, volatility: number, currentPrice: number) {
    const structureScore = structure.swingPoints.length / 10;
    const volatilityScore = 1 - Math.min(1, volatility * 3);
    
    const score = (structureScore * 0.6 + volatilityScore * 0.4) * 100;
    
    const atr = this.calculateVolatility([currentPrice]) * currentPrice;
    const riskReward = 2;
    
    let entryPrice = currentPrice;
    let takeProfit = currentPrice + (atr * riskReward);
    let stopLoss = currentPrice - atr;
    
    return {
      strategy: 'Supply_Demand',
      score,
      confidence: Math.min(85, score),
      reasoning: `Structure points: ${structure.swingPoints.length}, Volatility: ${volatility.toFixed(4)}`,
      entryPrice,
      takeProfit,
      stopLoss,
      pullbackLevels: this.calculatePullbackLevels(currentPrice, structure),
      currentPrice
    };
  }

  /**
   * Calculate pullback levels for adding positions
   */
  private calculatePullbackLevels(currentPrice: number, structure: any): number[] {
    const atr = this.calculateVolatility([currentPrice]) * currentPrice;
    const levels = [];
    
    // Fibonacci retracement levels
    const fibLevels = [0.236, 0.382, 0.5, 0.618, 0.786];
    
    for (const fib of fibLevels) {
      const pullbackLevel = currentPrice - (atr * fib);
      levels.push(pullbackLevel);
    }
    
    // Add swing point levels
    if (structure.swingPoints) {
      const recentSwings = structure.swingPoints.slice(-3);
      for (const swing of recentSwings) {
        levels.push(swing.price);
      }
    }
    
    return levels.filter(level => level > 0).slice(0, 3);
  }

  /**
   * Create fallback signal when ML signal is not available
   */
  private createFallbackSignal(currentPrice: number, strategy: DerivStrategyScore): MLSignal {
    const atr = this.calculateVolatility([currentPrice]) * currentPrice;
    const riskReward = 2;
    
    return {
      type: strategy.score > 50 ? 'CALL' : 'PUT',
      confidence: strategy.confidence,
      strategy: strategy.strategy,
      entryPrice: currentPrice,
      takeProfit: currentPrice + (atr * riskReward),
      stopLoss: currentPrice - atr,
      reasoning: strategy.reasoning,
      features: {
        priceChange: 0,
        priceChangePercent: 0,
        volatility: atr / currentPrice,
        rsi: 50,
        rsiDivergence: 0,
        macdSignal: 0,
        macdHistogram: 0,
        bollingerPosition: 0.5,
        stochasticK: 50,
        stochasticD: 50,
        atr: atr,
        isPinBar: 0,
        isEngulfing: 0,
        supportDistance: 0.1,
        resistanceDistance: 0.1,
        bosSignal: 0,
        fvgSignal: 0,
        volumeRatio: 1,
        momentumScore: 0,
        trendStrength: 0.5
      }
    };
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics() {
    return this.mlEngine.getPerformanceMetrics();
  }
}
