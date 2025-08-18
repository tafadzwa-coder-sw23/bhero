import { MarketConditionAnalyzer, MarketAnalysis } from './marketConditionAnalyzer';

export interface StrategyConfig {
  name: string;
  timeframes: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  minConfidence: number;
  maxPositions: number;
  riskRewardRatio: number;
}

export interface ThreeTierStrategy {
  scalping: StrategyConfig;
  dayTrading: StrategyConfig;
  swingTrading: StrategyConfig;
}

export class StrategySelector {
  private analyzer: MarketConditionAnalyzer;
  private strategies: ThreeTierStrategy;

  constructor() {
    this.analyzer = new MarketConditionAnalyzer();
    
    this.strategies = {
      scalping: {
        name: 'Scalping',
        timeframes: ['1m', '5m', '15m'],
        riskLevel: 'HIGH',
        minConfidence: 75,
        maxPositions: 3,
        riskRewardRatio: 1.5
      },
      dayTrading: {
        name: 'Day Trading',
        timeframes: ['5m', '15m', '1h'],
        riskLevel: 'MEDIUM',
        minConfidence: 70,
        maxPositions: 2,
        riskRewardRatio: 2.0
      },
      swingTrading: {
        name: 'Swing Trading',
        timeframes: ['1h', '4h', '1d'],
        riskLevel: 'LOW',
        minConfidence: 65,
        maxPositions: 1,
        riskRewardRatio: 3.0
      }
    };
  }

  /**
   * Select optimal strategy based on market conditions
   */
  selectOptimalStrategy(
    symbol: string,
    currentPrice: number,
    priceHistory: number[],
    timeframe: string = '1h'
  ): {
    strategy: StrategyConfig;
    analysis: MarketAnalysis;
    recommendations: string[];
  } {
    const analysis = this.analyzer.analyzeMarketConditions(
      symbol,
      currentPrice,
      priceHistory,
      timeframe
    );

    // Select strategy based on market conditions
    const selectedStrategy = this.determineStrategy(analysis);

    // Get specific recommendations
    const recommendations = this.getStrategyRecommendations(
      selectedStrategy,
      analysis
    );

    return {
      strategy: selectedStrategy,
      analysis,
      recommendations
    };
  }

  /**
   * Determine which strategy to use based on market analysis
   */
  private determineStrategy(analysis: MarketAnalysis): StrategyConfig {
    const { marketCondition, riskLevel } = analysis;

    switch (marketCondition.type) {
      case 'TRENDING':
        if (marketCondition.volatility < 0.008) {
          return this.strategies.swingTrading;
        } else if (marketCondition.volatility < 0.015) {
          return this.strategies.dayTrading;
        } else {
          return this.strategies.scalping;
        }
      
      case 'RANGING':
        if (marketCondition.volatility < 0.01) {
          return this.strategies.dayTrading;
        } else {
          return this.strategies.scalping;
        }
      
      case 'SIDEWAYS':
        return this.strategies.scalping;
      
      default:
        return this.strategies.dayTrading;
    }
  }

  /**
   * Get strategy-specific recommendations
   */
  private getStrategyRecommendations(
    strategy: StrategyConfig,
    analysis: MarketAnalysis
  ): string[] {
    const recommendations: string[] = [];
    
    recommendations.push(`Using ${strategy.name} strategy`);
    recommendations.push(`Recommended timeframes: ${strategy.timeframes.join(', ')}`);
    recommendations.push(`Risk level: ${strategy.riskLevel}`);
    recommendations.push(`Minimum confidence: ${strategy.minConfidence}%`);
    recommendations.push(`Risk/Reward ratio: ${strategy.riskRewardRatio}:1`);
    
    // Add market-specific recommendations
    const marketRecs = this.analyzer.getTradingRecommendations(analysis);
    recommendations.push(...marketRecs);
    
    return recommendations;
  }

  /**
   * Get all available strategies
   */
  getAvailableStrategies(): ThreeTierStrategy {
    return this.strategies;
  }

  /**
   * Update strategy configuration
   */
  updateStrategyConfig(strategyName: keyof ThreeTierStrategy, updates: Partial<StrategyConfig>): void {
    this.strategies[strategyName] = { ...this.strategies[strategyName], ...updates };
  }

  /**
   * Validate if a strategy is suitable for current conditions
   */
  validateStrategy(
    strategyName: keyof ThreeTierStrategy,
    analysis: MarketAnalysis
  ): { valid: boolean; reasons: string[] } {
    const strategy = this.strategies[strategyName];
    const reasons: string[] = [];
    let valid = true;

    // Check confidence level
    if (analysis.marketCondition.confidence < strategy.minConfidence) {
      reasons.push(`Confidence (${analysis.marketCondition.confidence}%) below minimum (${strategy.minConfidence}%)`);
      valid = false;
    }

    // Check risk level compatibility
    if (analysis.riskLevel !== strategy.riskLevel && analysis.riskLevel === 'HIGH' && strategy.riskLevel === 'LOW') {
      reasons.push(`High risk market not suitable for ${strategy.name}`);
      valid = false;
    }

    // Check timeframe compatibility
    const isTimeframeCompatible = strategy.timeframes.includes(analysis.marketCondition.timeframe);
    if (!isTimeframeCompatible) {
      reasons.push(`Current timeframe not optimal for ${strategy.name}`);
    }

    return { valid, reasons };
  }
}
