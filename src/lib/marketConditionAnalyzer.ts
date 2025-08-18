import { StrategyBrain } from './brain/StrategyBrain';

export interface MarketCondition {
  type: 'TRENDING' | 'RANGING' | 'SIDEWAYS';
  strength: number;
  direction?: 'UP' | 'DOWN';
  volatility: number;
  liquidity: number;
  timeframe: string;
  confidence: number;
}

export interface MarketAnalysis {
  symbol: string;
  currentPrice: number;
  marketCondition: MarketCondition;
  optimalStrategy: string;
  recommendedTimeframes: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  signals: {
    bullish: number;
    bearish: number;
    neutral: number;
  };
}

export class MarketConditionAnalyzer {
  private strategyBrain: StrategyBrain;

  constructor() {
    this.strategyBrain = new StrategyBrain();
  }

  /**
   * Analyze current market conditions for a symbol
   */
  analyzeMarketConditions(
    symbol: string,
    currentPrice: number,
    priceHistory: number[],
    timeframe: string = '1h'
  ): MarketAnalysis {
    const analysis = this.strategyBrain.analyzeMarket(currentPrice, priceHistory);
    
    // Determine market condition type
    const marketCondition = this.determineMarketCondition(
      analysis.marketStructure,
      analysis.trendStrength,
      analysis.volatility,
      analysis.liquidity
    );

    // Calculate optimal strategy based on conditions
    const optimalStrategy = this.determineOptimalStrategy(marketCondition);
    
    // Get recommended timeframes
    const recommendedTimeframes = this.getRecommendedTimeframes(marketCondition);
    
    // Calculate risk level
    const riskLevel = this.calculateRiskLevel(marketCondition);
    
    // Count signals
    const signals = this.countSignals(analysis.strategyScores);

    return {
      symbol,
      currentPrice,
      marketCondition,
      optimalStrategy,
      recommendedTimeframes,
      riskLevel,
      signals
    };
  }

  /**
   * Determine market condition type based on analysis
   */
  private determineMarketCondition(
    marketStructure: string,
    trendStrength: number,
    volatility: number,
    liquidity: number
  ): MarketCondition {
    let type: 'TRENDING' | 'RANGING' | 'SIDEWAYS';
    let direction: 'UP' | 'DOWN' | undefined;
    let confidence = 0;

    // Determine market type
    if (trendStrength > 0.6) {
      type = 'TRENDING';
      direction = marketStructure === 'UPTREND' ? 'UP' : 'DOWN';
      confidence = Math.min(95, trendStrength * 100);
    } else if (trendStrength < 0.3 && volatility < 0.01) {
      type = 'RANGING';
      confidence = Math.min(85, (1 - trendStrength) * 100);
    } else {
      type = 'SIDEWAYS';
      confidence = Math.min(75, (1 - trendStrength) * 80);
    }

    return {
      type,
      direction,
      strength: trendStrength,
      volatility,
      liquidity,
      timeframe: '1h',
      confidence: Math.round(confidence)
    };
  }

  /**
   * Determine optimal strategy based on market conditions
   */
  private determineOptimalStrategy(condition: MarketCondition): string {
    const { type, volatility, liquidity } = condition;

    if (type === 'TRENDING') {
      if (volatility < 0.008) {
        return 'SWING_TRADING';
      } else if (volatility < 0.015) {
        return 'DAY_TRADING';
      } else {
        return 'SCALPING';
      }
    } else if (type === 'RANGING') {
      if (liquidity > 0.7) {
        return 'SUPPLY_DEMAND';
      } else {
        return 'PRICE_ACTION';
      }
    } else {
      return 'CONSOLIDATION_STRATEGY';
    }
  }

  /**
   * Get recommended timeframes based on market conditions
   */
  private getRecommendedTimeframes(condition: MarketCondition): string[] {
    const { type, volatility } = condition;

    if (type === 'TRENDING') {
      if (volatility < 0.008) {
        return ['4h', '1d', '1w']; // Swing trading
      } else if (volatility < 0.015) {
        return ['1h', '4h', '1d']; // Day trading
      } else {
        return ['5m', '15m', '1h']; // Scalping
      }
    } else if (type === 'RANGING') {
      return ['15m', '1h', '4h']; // Range trading
    } else {
      return ['1m', '5m', '15m']; // Sideways market
    }
  }

  /**
   * Calculate risk level based on market conditions
   */
  private calculateRiskLevel(condition: MarketCondition): 'LOW' | 'MEDIUM' | 'HIGH' {
    const { volatility, confidence } = condition;

    if (volatility < 0.005 && confidence > 80) {
      return 'LOW';
    } else if (volatility < 0.015 && confidence > 60) {
      return 'MEDIUM';
    } else {
      return 'HIGH';
    }
  }

  /**
   * Count bullish, bearish, and neutral signals
   */
  private countSignals(strategyScores: any[]): { bullish: number; bearish: number; neutral: number } {
    let bullish = 0;
    let bearish = 0;
    let neutral = 0;

    strategyScores.forEach(score => {
      if (score.score > 70) {
        bullish++;
      } else if (score.score < 30) {
        bearish++;
      } else {
        neutral++;
      }
    });

    return { bullish, bearish, neutral };
  }

  /**
   * Get market condition description for user display
   */
  getMarketConditionDescription(condition: MarketCondition): string {
    const { type, direction, confidence } = condition;

    switch (type) {
      case 'TRENDING':
        return `Strong ${direction?.toLowerCase()} trend detected (${confidence}% confidence)`;
      case 'RANGING':
        return `Market is ranging within defined levels (${confidence}% confidence)`;
      case 'SIDEWAYS':
        return `Market is in consolidation phase (${confidence}% confidence)`;
      default:
        return 'Market condition analysis in progress';
    }
  }

  /**
   * Get trading recommendations based on market conditions
   */
  getTradingRecommendations(analysis: MarketAnalysis): string[] {
    const recommendations: string[] = [];
    
    switch (analysis.marketCondition.type) {
      case 'TRENDING':
        recommendations.push('Follow the trend direction');
        recommendations.push('Use trailing stops to maximize profits');
        recommendations.push('Consider scaling into positions');
        break;
      case 'RANGING':
        recommendations.push('Trade support and resistance levels');
        recommendations.push('Use tight stop losses');
        recommendations.push('Take profits at range boundaries');
        break;
      case 'SIDEWAYS':
        recommendations.push('Wait for clear breakout confirmation');
        recommendations.push('Use smaller position sizes');
        recommendations.push('Focus on shorter timeframes');
        break;
    }

    return recommendations;
  }
}
