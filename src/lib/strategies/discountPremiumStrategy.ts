// Discount and Premium Trading Strategy
// This strategy focuses on identifying value zones for trading based on market structure and Fibonacci retracement.

export interface FibonacciLevels {
  0: number;
  23.6: number;
  38.2: number;
  50: number;
  61.8: number;
  78.6: number;
  100: number;
}

export interface MarketRange {
  start: number;
  end: number;
  direction: 'UPTREND' | 'DOWNTREND';
  fibonacci: FibonacciLevels;
  discountZone: { lower: number; upper: number };
  premiumZone: { lower: number; upper: number };
  equilibrium: number;
}

export interface DiscountPremiumSignal {
  zone: 'DISCOUNT' | 'PREMIUM';
  price: number;
  fibonacciLevel: number;
  confidence: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskRewardRatio: number;
}

export class DiscountPremiumStrategy {
  private priceHistory: number[] = [];
  private marketRange: MarketRange | null = null;

  constructor() {}

  // Analyze market structure and establish trading range with Fibonacci levels
  analyzeMarketStructure(prices: number[]): MarketRange | null {
    this.priceHistory = prices;
    const latestImpulse = this.findLatestImpulse();

    if (!latestImpulse) return null;

    const { start, end, direction } = latestImpulse;
    const fibonacci = this.calculateFibonacciLevels(start, end);
    
    // Define zones based on Fibonacci levels
    const discountZone = direction === 'UPTREND' 
      ? { lower: fibonacci[61.8], upper: fibonacci[50] }
      : { lower: fibonacci[50], upper: fibonacci[38.2] };
    
    const premiumZone = direction === 'UPTREND'
      ? { lower: fibonacci[38.2], upper: fibonacci[23.6] }
      : { lower: fibonacci[61.8], upper: fibonacci[78.6] };

    this.marketRange = {
      start,
      end,
      direction,
      fibonacci,
      discountZone,
      premiumZone,
      equilibrium: fibonacci[50]
    };

    return this.marketRange;
  }

  // Find the latest impulsive move with direction
  private findLatestImpulse(): { start: number; end: number; direction: 'UPTREND' | 'DOWNTREND' } | null {
    if (this.priceHistory.length < 10) return null;

    // Find significant swing points
    const swings = this.findSwingPoints();
    if (swings.length < 2) return null;

    const latest = swings[swings.length - 1];
    const previous = swings[swings.length - 2];

    const direction = latest.price > previous.price ? 'UPTREND' : 'DOWNTREND';
    
    return {
      start: previous.price,
      end: latest.price,
      direction
    };
  }

  // Find swing points for impulse identification
  private findSwingPoints(): { price: number; index: number; type: 'HIGH' | 'LOW' }[] {
    const swings: { price: number; index: number; type: 'HIGH' | 'LOW' }[] = [];
    const window = 3;

    for (let i = window; i < this.priceHistory.length - window; i++) {
      const current = this.priceHistory[i];
      const left = this.priceHistory.slice(i - window, i);
      const right = this.priceHistory.slice(i + 1, i + window + 1);

      // Swing high
      if (current > Math.max(...left) && current > Math.max(...right)) {
        swings.push({ price: current, index: i, type: 'HIGH' });
      }

      // Swing low
      if (current < Math.min(...left) && current < Math.min(...right)) {
        swings.push({ price: current, index: i, type: 'LOW' });
      }
    }

    return swings;
  }

  // Calculate Fibonacci retracement levels
  private calculateFibonacciLevels(start: number, end: number): FibonacciLevels {
    const range = Math.abs(end - start);
    const isUp = end > start;

    return {
      0: isUp ? start : end,
      23.6: isUp ? start + (range * 0.236) : end - (range * 0.236),
      38.2: isUp ? start + (range * 0.382) : end - (range * 0.382),
      50: isUp ? start + (range * 0.5) : end - (range * 0.5),
      61.8: isUp ? start + (range * 0.618) : end - (range * 0.618),
      78.6: isUp ? start + (range * 0.786) : end - (range * 0.786),
      100: isUp ? end : start
    };
  }

  // Determine if current price is in discount or premium zone
  isInDiscountZone(currentPrice: number): boolean {
    if (!this.marketRange) return false;
    
    const { discountZone } = this.marketRange;
    return currentPrice >= discountZone.lower && currentPrice <= discountZone.upper;
  }

  isInPremiumZone(currentPrice: number): boolean {
    if (!this.marketRange) return false;
    
    const { premiumZone } = this.marketRange;
    return currentPrice >= premiumZone.lower && currentPrice <= premiumZone.upper;
  }

  // Get trading signal based on current price position
  getSignal(currentPrice: number): DiscountPremiumSignal | null {
    if (!this.marketRange) return null;

    const { direction, discountZone, premiumZone, fibonacci } = this.marketRange;

    // Check if price is in discount zone (buy zone in uptrend)
    if (this.isInDiscountZone(currentPrice)) {
      const fibLevel = this.getClosestFibonacciLevel(currentPrice);
      const stopLoss = direction === 'UPTREND' 
        ? fibonacci[61.8] - (fibonacci[61.8] * 0.005) // 0.5% below 61.8
        : fibonacci[38.2] + (fibonacci[38.2] * 0.005); // 0.5% above 38.2
      
      const takeProfit = direction === 'UPTREND' 
        ? fibonacci[0] + (fibonacci[0] * 0.01) // 1% above 0 level
        : fibonacci[100] - (fibonacci[100] * 0.01); // 1% below 100 level

      return {
        zone: 'DISCOUNT',
        price: currentPrice,
        fibonacciLevel: fibLevel,
        confidence: this.calculateConfidence(currentPrice, 'DISCOUNT'),
        entryPrice: currentPrice,
        stopLoss,
        takeProfit,
        riskRewardRatio: Math.abs(takeProfit - currentPrice) / Math.abs(currentPrice - stopLoss)
      };
    }

    // Check if price is in premium zone (sell zone in downtrend)
    if (this.isInPremiumZone(currentPrice)) {
      const fibLevel = this.getClosestFibonacciLevel(currentPrice);
      const stopLoss = direction === 'UPTREND'
        ? fibonacci[38.2] - (fibonacci[38.2] * 0.005)
        : fibonacci[61.8] + (fibonacci[61.8] * 0.005);
      
      const takeProfit = direction === 'UPTREND'
        ? fibonacci[100] - (fibonacci[100] * 0.01)
        : fibonacci[0] + (fibonacci[0] * 0.01);

      return {
        zone: 'PREMIUM',
        price: currentPrice,
        fibonacciLevel: fibLevel,
        confidence: this.calculateConfidence(currentPrice, 'PREMIUM'),
        entryPrice: currentPrice,
        stopLoss,
        takeProfit,
        riskRewardRatio: Math.abs(takeProfit - currentPrice) / Math.abs(currentPrice - stopLoss)
      };
    }

    return null;
  }

  // Get closest Fibonacci level for current price
  private getClosestFibonacciLevel(currentPrice: number): number {
    if (!this.marketRange) return 50;

    const levels = Object.values(this.marketRange.fibonacci);
    let closest = 50;
    let minDistance = Infinity;

    for (const level of levels) {
      const distance = Math.abs(currentPrice - level);
      if (distance < minDistance) {
        minDistance = distance;
        closest = level;
      }
    }

    return closest;
  }

  // Calculate confidence based on zone and price position
  private calculateConfidence(currentPrice: number, zone: 'DISCOUNT' | 'PREMIUM'): number {
    if (!this.marketRange) return 0;

    const { discountZone, premiumZone } = this.marketRange;
    let confidence = 50;

    if (zone === 'DISCOUNT') {
      const zoneRange = discountZone.upper - discountZone.lower;
      const position = (discountZone.upper - currentPrice) / zoneRange;
      confidence = 60 + (position * 30); // 60-90% confidence
    } else {
      const zoneRange = premiumZone.upper - premiumZone.lower;
      const position = (currentPrice - premiumZone.lower) / zoneRange;
      confidence = 60 + (position * 30); // 60-90% confidence
    }

    return Math.min(95, Math.max(40, confidence));
  }

  // Get strategy summary
  getStrategySummary(): string {
    if (!this.marketRange) return "No valid market range established";

    const { direction, equilibrium } = this.marketRange;
    return `Market: ${direction} | Equilibrium: ${equilibrium.toFixed(4)}`;
  }
}
