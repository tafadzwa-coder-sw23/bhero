// Trading Mistakes Prevention System
// This system implements safeguards against the top 10 common trading mistakes

export interface MistakeCheck {
  mistake: string;
  isViolated: boolean;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  recommendation: string;
  preventionScore: number; // 0-100
}

export interface TradeValidation {
  isValid: boolean;
  mistakes: MistakeCheck[];
  overallScore: number;
  riskAdjustedPosition: number;
  finalRecommendation: string;
}

export interface MarketContext {
  trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  higherTimeframeTrend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  newsImpact: 'LOW' | 'MEDIUM' | 'HIGH';
  rolloverTime: boolean;
  spreadWidening: boolean;
}

export class TradingMistakesPrevention {
  private priceHistory: number[] = [];
  private marketContext: MarketContext = {
    trend: 'SIDEWAYS',
    higherTimeframeTrend: 'SIDEWAYS',
    newsImpact: 'LOW',
    rolloverTime: false,
    spreadWidening: false
  };

  constructor() {}

  // Validate trade against all common mistakes
  validateTrade(
    entryPrice: number,
    stopLoss: number,
    takeProfit: number,
    positionSize: number,
    strategy: string,
    marketContext: MarketContext
  ): TradeValidation {
    this.marketContext = marketContext;

    const mistakes: MistakeCheck[] = [
      this.checkMarketStructure(entryPrice),
      this.checkHigherTimeframeContext(entryPrice),
      this.checkStopLoss(stopLoss),
      this.checkChasingMarket(entryPrice),
      this.checkNewsImpact(),
      this.checkPositionSize(positionSize),
      this.checkConsistentRisk(positionSize),
      this.checkRolloverTime(),
      this.checkStrategyConsistency(strategy),
      this.checkRealisticExpectations(entryPrice, stopLoss, takeProfit)
    ];

    const overallScore = this.calculateOverallScore(mistakes);
    const riskAdjustedPosition = this.adjustPositionSize(positionSize, mistakes);
    const finalRecommendation = this.generateRecommendation(mistakes, overallScore);

    return {
      isValid: overallScore >= 70,
      mistakes,
      overallScore,
      riskAdjustedPosition,
      finalRecommendation
    };
  }

  // 1. Check if trading against market structure
  private checkMarketStructure(entryPrice: number): MistakeCheck {
    const currentTrend = this.determineTrend();
    const mistake = "Ignoring Market Structure";
    
    // Check if entry is against trend
    const isAgainstTrend = this.isEntryAgainstTrend(entryPrice, currentTrend);
    
    return {
      mistake,
      isViolated: isAgainstTrend,
      severity: isAgainstTrend ? 'HIGH' : 'LOW',
      recommendation: isAgainstTrend 
        ? "Trade with the trend, not against it" 
        : "Entry aligns with market structure",
      preventionScore: isAgainstTrend ? 0 : 100
    };
  }

  // 2. Check higher timeframe context
  private checkHigherTimeframeContext(entryPrice: number): MistakeCheck {
    const mistake = "Not Considering Higher Time Frame Context";
    const isAligned = this.marketContext.trend === this.marketContext.higherTimeframeTrend;
    
    return {
      mistake,
      isViolated: !isAligned,
      severity: !isAligned ? 'HIGH' : 'LOW',
      recommendation: !isAligned 
        ? "Align trade with higher timeframe trend" 
        : "Trade aligns with higher timeframe",
      preventionScore: isAligned ? 100 : 0
    };
  }

  // 3. Check stop loss presence
  private checkStopLoss(stopLoss: number): MistakeCheck {
    const mistake = "Not Using a Stop Loss";
    const hasStopLoss = stopLoss > 0 && stopLoss !== Infinity;
    
    return {
      mistake,
      isViolated: !hasStopLoss,
      severity: !hasStopLoss ? 'HIGH' : 'LOW',
      recommendation: !hasStopLoss 
        ? "Always set a stop loss before entering" 
        : "Stop loss properly set",
      preventionScore: hasStopLoss ? 100 : 0
    };
  }

  // 4. Check if chasing the market
  private checkChasingMarket(entryPrice: number): MistakeCheck {
    const mistake = "Chasing the Market";
    const recentMove = this.calculateRecentMove();
    const isChasing = Math.abs(recentMove) > 0.02; // 2% recent move
    
    return {
      mistake,
      isViolated: isChasing,
      severity: isChasing ? 'MEDIUM' : 'LOW',
      recommendation: isChasing 
        ? "Wait for retracement to key levels" 
        : "Entry not chasing recent move",
      preventionScore: isChasing ? 30 : 100
    };
  }

  // 5. Check news impact
  private checkNewsImpact(): MistakeCheck {
    const mistake = "Trading Through Major News";
    const isHighImpact = this.marketContext.newsImpact === 'HIGH';
    
    return {
      mistake,
      isViolated: isHighImpact,
      severity: isHighImpact ? 'HIGH' : 'LOW',
      recommendation: isHighImpact 
        ? "Avoid trading during high-impact news" 
        : "No major news events",
      preventionScore: isHighImpact ? 0 : 100
    };
  }

  // 6. Check position size
  private checkPositionSize(positionSize: number): MistakeCheck {
    const mistake = "Trading Too Big";
    const maxRisk = 0.02; // 2% max risk per trade
    const isTooBig = positionSize > maxRisk;
    
    return {
      mistake,
      isViolated: isTooBig,
      severity: isTooBig ? 'HIGH' : 'LOW',
      recommendation: isTooBig 
        ? `Reduce position size to ${maxRisk * 100}% or less` 
        : "Position size within risk tolerance",
      preventionScore: isTooBig ? 0 : 100
    };
  }

  // 7. Check consistent risk
  private checkConsistentRisk(positionSize: number): MistakeCheck {
    const mistake = "Risking Random Amounts on Each Trade";
    const isConsistent = Math.abs(positionSize - 0.01) < 0.005; // Within 0.5% of 1%
    
    return {
      mistake,
      isViolated: !isConsistent,
      severity: !isConsistent ? 'MEDIUM' : 'LOW',
      recommendation: !isConsistent 
        ? "Use consistent 1% risk per trade" 
        : "Risk amount is consistent",
      preventionScore: isConsistent ? 100 : 50
    };
  }

  // 8. Check rollover time
  private checkRolloverTime(): MistakeCheck {
    const mistake = "Trading Through Rollover";
    const isRollover = this.marketContext.rolloverTime;
    
    return {
      mistake,
      isViolated: isRollover,
      severity: isRollover ? 'MEDIUM' : 'LOW',
      recommendation: isRollover 
        ? "Avoid trading during rollover (10-11 PM UK)" 
        : "Not during rollover time",
      preventionScore: isRollover ? 0 : 100
    };
  }

  // 9. Check strategy consistency
  private checkStrategyConsistency(strategy: string): MistakeCheck {
    const mistake = "Constantly Switching Strategies";
    const validStrategies = ['BOS_CHOCH', 'DISCOUNT_PREMIUM', 'TOP_DOWN', 'LIQUIDITY', 'TECHNICAL'];
    const isConsistent = validStrategies.includes(strategy);
    
    return {
      mistake,
      isViolated: !isConsistent,
      severity: !isConsistent ? 'MEDIUM' : 'LOW',
      recommendation: !isConsistent 
        ? "Stick to tested strategies" 
        : "Using consistent strategy",
      preventionScore: isConsistent ? 100 : 0
    };
  }

  // 10. Check realistic expectations
  private checkRealisticExpectations(entryPrice: number, stopLoss: number, takeProfit: number): MistakeCheck {
    const mistake = "Expecting Every Trade to Win";
    const risk = Math.abs(entryPrice - stopLoss) / entryPrice;
    const reward = Math.abs(takeProfit - entryPrice) / entryPrice;
    const riskReward = reward / risk;
    
    const isRealistic = riskReward >= 2 && risk <= 0.02; // 2:1 RR and max 2% risk
    
    return {
      mistake,
      isViolated: !isRealistic,
      severity: !isRealistic ? 'MEDIUM' : 'LOW',
      recommendation: !isRealistic 
        ? "Aim for 2:1 risk-reward and accept losses as part of trading" 
        : "Realistic risk-reward expectations",
      preventionScore: isRealistic ? 100 : 50
    };
  }

  // Determine current trend
  private determineTrend(): 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS' {
    if (this.priceHistory.length < 20) return 'SIDEWAYS';
    
    const recent = this.priceHistory.slice(-20);
    const highs = this.findSwingPoints(recent, 'HIGH');
    const lows = this.findSwingPoints(recent, 'LOW');
    
    if (this.isHigherHighsHigherLows(highs, lows)) return 'UPTREND';
    if (this.isLowerHighsLowerLows(highs, lows)) return 'DOWNTREND';
    return 'SIDEWAYS';
  }

  // Find swing points
  private findSwingPoints(prices: number[], type: 'HIGH' | 'LOW'): { price: number; index: number }[] {
    const swings: { price: number; index: number }[] = [];
    const window = 3;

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

  // Check for higher highs and higher lows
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

  // Check for lower highs and lower lows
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

  // Check if entry is against trend
  private isEntryAgainstTrend(entryPrice: number, trend: string): boolean {
    const recentHighs = this.findSwingPoints(this.priceHistory.slice(-10), 'HIGH');
    const recentLows = this.findSwingPoints(this.priceHistory.slice(-10), 'LOW');
    
    if (trend === 'UPTREND') {
      return entryPrice < recentLows[recentLows.length - 1]?.price;
    } else if (trend === 'DOWNTREND') {
      return entryPrice > recentHighs[recentHighs.length - 1]?.price;
    }
    
    return false;
  }

  // Calculate recent move
  private calculateRecentMove(): number {
    if (this.priceHistory.length < 5) return 0;
    
    const recent = this.priceHistory.slice(-5);
    const change = (recent[recent.length - 1] - recent[0]) / recent[0];
    return change;
  }

  // Calculate overall score
  private calculateOverallScore(mistakes: MistakeCheck[]): number {
    const totalScore = mistakes.reduce((sum, mistake) => sum + mistake.preventionScore, 0);
    return totalScore / mistakes.length;
  }

  // Adjust position size based on mistakes
  private adjustPositionSize(originalSize: number, mistakes: MistakeCheck[]): number {
    const highRiskMistakes = mistakes.filter(m => m.isViolated && m.severity === 'HIGH');
    const mediumRiskMistakes = mistakes.filter(m => m.isViolated && m.severity === 'MEDIUM');
    
    let adjustedSize = originalSize;
    
    // Reduce size for high-risk mistakes
    highRiskMistakes.forEach(() => {
      adjustedSize *= 0.5; // 50% reduction for each high-risk mistake
    });
    
    // Reduce size for medium-risk mistakes
    mediumRiskMistakes.forEach(() => {
      adjustedSize *= 0.8; // 20% reduction for each medium-risk mistake
    });
    
    return Math.max(0.001, adjustedSize); // Minimum 0.1% position size
  }

  // Generate final recommendation
  private generateRecommendation(mistakes: MistakeCheck[], overallScore: number): string {
    const criticalMistakes = mistakes.filter(m => m.isViolated && m.severity === 'HIGH');
    
    if (criticalMistakes.length > 0) {
      return `CRITICAL: Fix ${criticalMistakes.length} high-risk mistakes before trading`;
    }
    
    if (overallScore >= 90) {
      return "EXCELLENT: Trade setup meets all criteria";
    } else if (overallScore >= 70) {
      return "GOOD: Minor adjustments recommended";
    } else if (overallScore >= 50) {
      return "CAUTION: Several improvements needed";
    } else {
      return "AVOID: Too many mistakes detected";
    }
  }

  // Get prevention summary
  getPreventionSummary(): string {
    return "Trading Mistakes Prevention System Active";
  }
}
