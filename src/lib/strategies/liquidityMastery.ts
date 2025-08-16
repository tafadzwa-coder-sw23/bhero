// Master Liquidity Concepts & Trade Integration
// This strategy focuses on institutional liquidity analysis, inducements, and liquidity sweeps

export interface LiquidityPool {
  price: number;
  type: 'ABOVE_HIGH' | 'BELOW_LOW' | 'EQUAL_HIGHS' | 'EQUAL_LOWS';
  volume: number;
  timeframe: string;
  probability: number;
  isSwept: boolean;
}

export interface Inducement {
  type: 'BULL_TRAP' | 'BEAR_TRAP' | 'FAKE_BREAKOUT';
  startPrice: number;
  inducePrice: number;
  sweepPrice: number;
  targetZone: LiquidityZone;
  confidence: number;
}

export interface LiquidityZone {
  top: number;
  bottom: number;
  type: 'SUPPLY' | 'DEMAND';
  strength: number;
  liquiditySupport: {
    left: boolean; // Historical liquidity on left
    right: boolean; // Expected liquidity on right
  };
}

export interface LiquiditySweep {
  price: number;
  direction: 'UP' | 'DOWN';
  liquidityType: 'STOPS' | 'ORDERS' | 'BOTH';
  sweepStrength: number;
  reversalProbability: number;
}

export interface LiquiditySetup {
  liquidityPools: LiquidityPool[];
  inducements: Inducement[];
  liquiditySweeps: LiquiditySweep[];
  zones: LiquidityZone[];
  currentSignal: LiquiditySignal | null;
  narrative: string;
  confidence: number;
}

export interface LiquiditySignal {
  direction: 'LONG' | 'SHORT';
  entryType: 'LIMIT' | 'MARKET' | 'TRAILING';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  liquidityConfirmation: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  reasoning: string;
}

export class LiquidityMastery {
  private priceHistory: number[] = [];
  private volumeHistory: number[] = [];
  private liquidityData: Map<string, any> = new Map();

  constructor() {}

  // Perform complete liquidity analysis
  analyzeLiquidity(prices: number[], volumes?: number[]): LiquiditySetup {
    this.priceHistory = prices;
    this.volumeHistory = volumes || new Array(prices.length).fill(100);

    const liquidityPools = this.identifyLiquidityPools();
    const inducements = this.identifyInducements();
    const liquiditySweeps = this.identifyLiquiditySweeps();
    const zones = this.identifyLiquidityZones();
    const signal = this.generateLiquiditySignal(liquidityPools, liquiditySweeps, zones);

    return {
      liquidityPools,
      inducements,
      liquiditySweeps,
      zones,
      currentSignal: signal,
      narrative: this.buildLiquidityNarrative(liquidityPools, liquiditySweeps, zones),
      confidence: signal ? this.calculateConfidence(signal) : 0
    };
  }

  // Identify liquidity pools around key levels
  private identifyLiquidityPools(): LiquidityPool[] {
    const pools: LiquidityPool[] = [];
    const swingPoints = this.findSwingPoints();
    
    // Identify liquidity above swing highs
    for (const high of swingPoints.highs) {
      const pool = this.createLiquidityPool(high.price, 'ABOVE_HIGH', 'HIGH');
      if (pool) pools.push(pool);
    }
    
    // Identify liquidity below swing lows
    for (const low of swingPoints.lows) {
      const pool = this.createLiquidityPool(low.price, 'BELOW_LOW', 'HIGH');
      if (pool) pools.push(pool);
    }
    
    // Identify equal highs/lows
    const equalLevels = this.findEqualLevels();
    for (const level of equalLevels) {
      const pool = this.createLiquidityPool(level.price, level.type, 'MEDIUM');
      if (pool) pools.push(pool);
    }
    
    return pools;
  }

  // Find swing points for liquidity identification
  private findSwingPoints(): { highs: { price: number; index: number }[], lows: { price: number; index: number }[] } {
    const highs: { price: number; index: number }[] = [];
    const lows: { price: number; index: number }[] = [];
    const window = 5;

    for (let i = window; i < this.priceHistory.length - window; i++) {
      const current = this.priceHistory[i];
      const left = this.priceHistory.slice(i - window, i);
      const right = this.priceHistory.slice(i + 1, i + window + 1);

      // Swing high
      if (current > Math.max(...left) && current > Math.max(...right)) {
        highs.push({ price: current, index: i });
      }

      // Swing low
      if (current < Math.min(...left) && current < Math.min(...right)) {
        lows.push({ price: current, index: i });
      }
    }

    return { highs, lows };
  }

  // Find equal price levels
  private findEqualLevels(): { price: number; type: 'EQUAL_HIGHS' | 'EQUAL_LOWS' }[] {
    const levels: { price: number; type: 'EQUAL_HIGHS' | 'EQUAL_LOWS' }[] = [];
    const tolerance = 0.001; // 0.1% tolerance
    
    // Find equal highs
    const highs = this.priceHistory.filter((price, index) => {
      const similar = this.priceHistory.filter(p => Math.abs(p - price) / price < tolerance);
      return similar.length > 1;
    });
    
    // Find equal lows
    const lows = this.priceHistory.filter((price, index) => {
      const similar = this.priceHistory.filter(p => Math.abs(p - price) / price < tolerance);
      return similar.length > 1;
    });
    
    // Create unique levels
    const uniqueHighs = [...new Set(highs)];
    const uniqueLows = [...new Set(lows)];
    
    uniqueHighs.forEach(price => levels.push({ price, type: 'EQUAL_HIGHS' }));
    uniqueLows.forEach(price => levels.push({ price, type: 'EQUAL_LOWS' }));
    
    return levels;
  }

  // Create liquidity pool
  private createLiquidityPool(price: number, type: 'ABOVE_HIGH' | 'BELOW_LOW' | 'EQUAL_HIGHS' | 'EQUAL_LOWS', strength: 'HIGH' | 'MEDIUM' | 'LOW'): LiquidityPool | null {
    const volume = this.estimateLiquidityVolume(price);
    const probability = this.calculateLiquidityProbability(price, type);
    
    return {
      price,
      type,
      volume,
      timeframe: '1H',
      probability,
      isSwept: this.checkIfSwept(price, type)
    };
  }

  // Estimate liquidity volume
  private estimateLiquidityVolume(price: number): number {
    const nearbyPrices = this.priceHistory.filter(p => Math.abs(p - price) / price < 0.005);
    return nearbyPrices.length * 1000; // Simplified volume estimation
  }

  // Calculate liquidity probability
  private calculateLiquidityProbability(price: number, type: string): number {
    const recentVolatility = this.calculateRecentVolatility();
    const distance = this.calculateDistanceToCurrentPrice(price);
    
    // Higher probability for closer levels with higher volatility
    return Math.min(95, Math.max(30, 70 - (distance * 100) + (recentVolatility * 10)));
  }

  // Check if liquidity has been swept
  private checkIfSwept(price: number, type: string): boolean {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    if (type === 'ABOVE_HIGH' || type === 'EQUAL_HIGHS') {
      return currentPrice > price * 1.001;
    } else {
      return currentPrice < price * 0.999;
    }
  }

  // Identify inducements and traps
  private identifyInducements(): Inducement[] {
    const inducements: Inducement[] = [];
    const sweepPoints = this.identifyLiquiditySweeps();
    
    for (const sweep of sweepPoints) {
      const inducement = this.createInducement(sweep);
      if (inducement) inducements.push(inducement);
    }
    
    return inducements;
  }

  // Create inducement pattern
  private createInducement(sweep: LiquiditySweep): Inducement | null {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const targetZone = this.findTargetZone(sweep.direction);
    
    if (!targetZone) return null;
    
    const confidence = this.calculateInducementConfidence(sweep);
    
    return {
      type: sweep.direction === 'UP' ? 'BULL_TRAP' : 'BEAR_TRAP',
      startPrice: sweep.price,
      inducePrice: sweep.price * (sweep.direction === 'UP' ? 1.002 : 0.998),
      sweepPrice: sweep.price,
      targetZone,
      confidence
    };
  }

  // Identify liquidity sweeps
  private identifyLiquiditySweeps(): LiquiditySweep[] {
    const sweeps: LiquiditySweep[] = [];
    const liquidityPools = this.identifyLiquidityPools();
    
    for (const pool of liquidityPools) {
      if (pool.isSwept) {
        const sweep = this.createLiquiditySweep(pool);
        if (sweep) sweeps.push(sweep);
      }
    }
    
    return sweeps;
  }

  // Create liquidity sweep
  private createLiquiditySweep(pool: LiquidityPool): LiquiditySweep | null {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const direction = pool.type === 'ABOVE_HIGH' || pool.type === 'EQUAL_HIGHS' ? 'UP' : 'DOWN';
    
    return {
      price: pool.price,
      direction,
      liquidityType: 'STOPS',
      sweepStrength: this.calculateSweepStrength(pool),
      reversalProbability: this.calculateReversalProbability(pool)
    };
  }

  // Calculate sweep strength
  private calculateSweepStrength(pool: LiquidityPool): number {
    const volume = pool.volume;
    const probability = pool.probability;
    
    return Math.min(100, (volume / 1000) + probability);
  }

  // Calculate reversal probability after sweep
  private calculateReversalProbability(pool: LiquidityPool): number {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const distance = Math.abs(currentPrice - pool.price) / pool.price;
    
    // Higher probability if price has moved significantly after sweep
    return Math.min(85, 50 + (distance * 100));
  }

  // Identify liquidity zones
  private identifyLiquidityZones(): LiquidityZone[] {
    const zones: LiquidityZone[] = [];
    const swingPoints = this.findSwingPoints();
    
    // Create zones around swing points
    for (const high of swingPoints.highs) {
      const zone = this.createLiquidityZone(high.price, 'SUPPLY', 'HIGH');
      if (zone) zones.push(zone);
    }
    
    for (const low of swingPoints.lows) {
      const zone = this.createLiquidityZone(low.price, 'DEMAND', 'HIGH');
      if (zone) zones.push(zone);
    }
    
    return zones;
  }

  // Create liquidity zone
  private createLiquidityZone(price: number, type: 'SUPPLY' | 'DEMAND', strength: string): LiquidityZone | null {
    const range = price * 0.008; // 0.8% zone range
    const top = type === 'SUPPLY' ? price + range : price + range;
    const bottom = type === 'SUPPLY' ? price - range : price - range;
    
    return {
      top,
      bottom,
      type,
      strength: strength === 'HIGH' ? 4 : 3,
      liquiditySupport: this.analyzeLiquiditySupport(price)
    };
  }

  // Analyze liquidity support on both sides
  private analyzeLiquiditySupport(price: number): { left: boolean; right: boolean } {
    const leftSupport = this.checkLeftLiquidity(price);
    const rightSupport = this.checkRightLiquidity(price);
    
    return {
      left: leftSupport,
      right: rightSupport
    };
  }

  // Check historical liquidity support
  private checkLeftLiquidity(price: number): boolean {
    const historicalPrices = this.priceHistory.slice(0, -5);
    const nearby = historicalPrices.filter(p => Math.abs(p - price) / price < 0.01);
    return nearby.length > 2;
  }

  // Check expected future liquidity support
  private checkRightLiquidity(price: number): boolean {
    // Simplified - would use order book data in real implementation
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    const distance = Math.abs(currentPrice - price) / price;
    return distance < 0.02; // Within 2% of current price
  }

  // Find target zone after sweep
  private findTargetZone(direction: 'UP' | 'DOWN'): LiquidityZone | null {
    const zones = this.identifyLiquidityZones();
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    if (direction === 'UP') {
      // Look for supply zones above
      const supplyZones = zones.filter(z => z.type === 'SUPPLY' && z.top > currentPrice);
      return supplyZones.length > 0 ? supplyZones[0] : null;
    } else {
      // Look for demand zones below
      const demandZones = zones.filter(z => z.type === 'DEMAND' && z.bottom < currentPrice);
      return demandZones.length > 0 ? demandZones[0] : null;
    }
  }

  // Generate liquidity-based signal
  private generateLiquiditySignal(
    pools: LiquidityPool[],
    sweeps: LiquiditySweep[],
    zones: LiquidityZone[]
  ): LiquiditySignal | null {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    // Look for recent liquidity sweeps
    const recentSweeps = sweeps.filter(s => 
      Math.abs(s.price - currentPrice) / currentPrice < 0.005
    );
    
    if (recentSweeps.length === 0) return null;
    
    const latestSweep = recentSweeps[recentSweeps.length - 1];
    
    // Determine direction based on sweep
    const direction = latestSweep.direction === 'UP' ? 'SHORT' : 'LONG';
    
    // Find entry zone
    const entryZone = this.findEntryZone(direction, zones);
    if (!entryZone) return null;
    
    const entryPrice = direction === 'LONG' ? entryZone.bottom : entryZone.top;
    const stopLoss = direction === 'LONG' ? entryZone.bottom * 0.995 : entryZone.top * 1.005;
    const takeProfit = direction === 'LONG' ? entryZone.top * 1.01 : entryZone.bottom * 0.99;
    
    return {
      direction,
      entryType: 'LIMIT',
      entryPrice,
      stopLoss,
      takeProfit,
      liquidityConfirmation: this.getLiquidityConfirmations(latestSweep, entryZone),
      riskLevel: this.calculateLiquidityRisk(latestSweep, entryZone),
      reasoning: this.buildLiquidityReasoning(latestSweep, entryZone)
    };
  }

  // Find entry zone after sweep
  private findEntryZone(direction: 'LONG' | 'SHORT', zones: LiquidityZone[]): LiquidityZone | null {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    if (direction === 'LONG') {
      // Look for demand zones below current price
      const demandZones = zones.filter(z => 
        z.type === 'DEMAND' && 
        z.bottom < currentPrice && 
        z.liquiditySupport.left && 
        z.liquiditySupport.right
      );
      return demandZones.length > 0 ? demandZones[0] : null;
    } else {
      // Look for supply zones above current price
      const supplyZones = zones.filter(z => 
        z.type === 'SUPPLY' && 
        z.top > currentPrice && 
        z.liquiditySupport.left && 
        z.liquiditySupport.right
      );
      return supplyZones.length > 0 ? supplyZones[0] : null;
    }
  }

  // Get liquidity confirmations
  private getLiquidityConfirmations(sweep: LiquiditySweep, zone: LiquidityZone): string[] {
    const confirmations = [];
    
    if (sweep.sweepStrength > 70) confirmations.push('Strong liquidity sweep');
    if (zone.strength > 3) confirmations.push('High-strength zone');
    if (zone.liquiditySupport.left && zone.liquiditySupport.right) confirmations.push('Liquidity support on both sides');
    if (sweep.reversalProbability > 60) confirmations.push('High reversal probability');
    
    return confirmations;
  }

  // Calculate liquidity risk
  private calculateLiquidityRisk(sweep: LiquiditySweep, zone: LiquidityZone): 'LOW' | 'MEDIUM' | 'HIGH' {
    const sweepStrength = sweep.sweepStrength;
    const zoneStrength = zone.strength;
    const reversalProb = sweep.reversalProbability;
    
    const score = (sweepStrength + zoneStrength * 20 + reversalProb) / 3;
    
    if (score > 70) return 'LOW';
    if (score > 50) return 'MEDIUM';
    return 'HIGH';
  }

  // Build liquidity reasoning
  private buildLiquidityReasoning(sweep: LiquiditySweep, zone: LiquidityZone): string {
    const reasons = [];
    
    reasons.push(`Liquidity sweep at ${sweep.price.toFixed(4)}`);
    reasons.push(`Direction: ${sweep.direction}`);
    reasons.push(`Zone: ${zone.type} at ${zone.top.toFixed(4)}-${zone.bottom.toFixed(4)}`);
    reasons.push(`Zone strength: ${zone.strength}/5`);
    
    return reasons.join(', ');
  }

  // Calculate confidence
  private calculateConfidence(signal: LiquiditySignal): number {
    const confirmations = signal.liquidityConfirmation.length;
    const riskLevel = signal.riskLevel;
    
    let baseConfidence = 50;
    
    baseConfidence += confirmations * 10;
    
    if (riskLevel === 'LOW') baseConfidence += 20;
    if (riskLevel === 'MEDIUM') baseConfidence += 10;
    
    return Math.min(95, Math.max(30, baseConfidence));
  }

  // Calculate recent volatility
  private calculateRecentVolatility(): number {
    if (this.priceHistory.length < 10) return 0.01;
    
    const recent = this.priceHistory.slice(-10);
    const changes = recent.map((price, i) => 
      i > 0 ? Math.abs(price - recent[i-1]) / recent[i-1] : 0
    ).slice(1);
    
    return changes.reduce((sum, change) => sum + change, 0) / changes.length;
  }

  // Calculate distance to current price
  private calculateDistanceToCurrentPrice(price: number): number {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    return Math.abs(currentPrice - price) / currentPrice;
  }

  // Calculate inducement confidence
  private calculateInducementConfidence(sweep: LiquiditySweep): number {
    const sweepStrength = sweep.sweepStrength;
    const reversalProb = sweep.reversalProbability;
    
    return Math.min(90, (sweepStrength + reversalProb) / 2);
  }

  // Build liquidity narrative
  private buildLiquidityNarrative(pools: LiquidityPool[], sweeps: LiquiditySweep[], zones: LiquidityZone[]): string {
    const narratives = [];
    
    if (pools.length > 0) {
      narratives.push(`${pools.length} liquidity pools identified`);
    }
    
    if (sweeps.length > 0) {
      narratives.push(`${sweeps.length} liquidity sweeps detected`);
    }
    
    if (zones.length > 0) {
      const activeZones = zones.filter(z => z.liquiditySupport.left && z.liquiditySupport.right);
      narratives.push(`${activeZones.length} high-probability zones`);
    }
    
    return narratives.join(' | ');
  }

  // Get strategy summary
  getStrategySummary(): string {
    const pools = this.identifyLiquidityPools();
    const sweeps = this.identifyLiquiditySweeps();
    const zones = this.identifyLiquidityZones();
    
    return `Liquidity: ${pools.length} pools, ${sweeps.length} sweeps, ${zones.length} zones`;
  }
}
