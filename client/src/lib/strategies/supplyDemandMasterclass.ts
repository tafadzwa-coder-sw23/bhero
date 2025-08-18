// Ultimate Supply and Demand Masterclass Strategy
// This strategy implements comprehensive supply and demand zone trading with market structure alignment

export interface SupplyDemandZone {
  top: number;
  bottom: number;
  type: 'SUPPLY' | 'DEMAND';
  strength: number; // 1-5 based on impulse strength
  imbalance: boolean;
  isExtreme: boolean;
  timeframe: string;
  candles: number[]; // Price levels of indecision candles
  impulseStart: number;
  impulseEnd: number;
}

export interface MarketStructure {
  trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  higherHighs: number[];
  higherLows: number[];
  lowerHighs: number[];
  lowerLows: number[];
  currentLeg: 'UP' | 'DOWN';
}

export interface SupplyDemandSetup {
  zones: SupplyDemandZone[];
  marketStructure: MarketStructure;
  extremeZones: SupplyDemandZone[];
  validZones: SupplyDemandZone[];
  currentSignal: SupplyDemandSignal | null;
  narrative: string;
  confidence: number;
}

export interface SupplyDemandSignal {
  direction: 'LONG' | 'SHORT';
  zone: SupplyDemandZone;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  confirmations: string[];
  riskRewardRatio: number;
  reasoning: string;
}

export class SupplyDemandMasterclass {
  private priceHistory: number[] = [];
  private zones: SupplyDemandZone[] = [];
  private marketStructure: MarketStructure = {
    trend: 'SIDEWAYS',
    higherHighs: [],
    higherLows: [],
    lowerHighs: [],
    lowerLows: [],
    currentLeg: 'UP'
  };

  constructor() {}

  // Perform complete supply and demand analysis
  analyzeSupplyDemand(prices: number[]): SupplyDemandSetup {
    this.priceHistory = prices;
    
    this.identifyMarketStructure();
    this.identifyZones();
    this.validateZones();
    
    const extremeZones = this.identifyExtremeZones();
    const validZones = this.filterValidZones();
    const signal = this.generateSignal(validZones);
    
    return {
      zones: this.zones,
      marketStructure: this.marketStructure,
      extremeZones,
      validZones,
      currentSignal: signal,
      narrative: this.buildNarrative(validZones, signal),
      confidence: signal ? this.calculateConfidence(signal) : 0
    };
  }

  // Identify market structure
  private identifyMarketStructure() {
    const swingPoints = this.findSwingPoints();
    
    this.marketStructure.higherHighs = swingPoints.highs.filter((h, i) => 
      i > 0 && h.price > swingPoints.highs[i-1].price
    ).map(h => h.price);
    
    this.marketStructure.higherLows = swingPoints.lows.filter((l, i) => 
      i > 0 && l.price > swingPoints.lows[i-1].price
    ).map(l => l.price);
    
    this.marketStructure.lowerHighs = swingPoints.highs.filter((h, i) => 
      i > 0 && h.price < swingPoints.highs[i-1].price
    ).map(h => h.price);
    
    this.marketStructure.lowerLows = swingPoints.lows.filter((l, i) => 
      i > 0 && l.price < swingPoints.lows[i-1].price
    ).map(l => l.price);
    
    // Determine trend
    if (this.marketStructure.higherHighs.length > 2 && this.marketStructure.higherLows.length > 2) {
      this.marketStructure.trend = 'UPTREND';
      this.marketStructure.currentLeg = 'UP';
    } else if (this.marketStructure.lowerHighs.length > 2 && this.marketStructure.lowerLows.length > 2) {
      this.marketStructure.trend = 'DOWNTREND';
      this.marketStructure.currentLeg = 'DOWN';
    } else {
      this.marketStructure.trend = 'SIDEWAYS';
    }
  }

  // Find swing points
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

  // Identify supply and demand zones
  private identifyZones() {
    this.zones = [];
    
    // Find impulsive moves
    const impulsiveMoves = this.findImpulsiveMoves();
    
    for (const move of impulsiveMoves) {
      const zone = this.createZone(move);
      if (zone) this.zones.push(zone);
    }
  }

  // Find impulsive moves
  private findImpulsiveMoves(): { start: number; end: number; direction: 'UP' | 'DOWN'; candles: number[] }[] {
    const moves: { start: number; end: number; direction: 'UP' | 'DOWN'; candles: number[] }[] = [];
    
    for (let i = 3; i < this.priceHistory.length - 3; i++) {
      const current = this.priceHistory[i];
      const previous = this.priceHistory[i-1];
      const next = this.priceHistory[i+1];
      
      // Look for strong moves
      const moveSize = Math.abs(current - previous) / previous;
      
      if (moveSize > 0.01) { // 1% move threshold
        const direction = current > previous ? 'UP' : 'DOWN';
        const candles = this.findIndecisionCandles(i-3, i);
        
        moves.push({
          start: previous,
          end: current,
          direction,
          candles
        });
      }
    }
    
    return moves;
  }

  // Find indecision candles before impulsive move
  private findIndecisionCandles(start: number, end: number): number[] {
    const candles: number[] = [];
    
    for (let i = start; i < end; i++) {
      const price = this.priceHistory[i];
      const isIndecision = this.isIndecisionCandle(i);
      
      if (isIndecision) {
        candles.push(price);
      }
    }
    
    return candles;
  }

  // Check if candle shows indecision
  private isIndecisionCandle(index: number): boolean {
    if (index < 1 || index >= this.priceHistory.length - 1) return false;
    
    const current = this.priceHistory[index];
    const prev = this.priceHistory[index-1];
    const next = this.priceHistory[index+1];
    
    // Look for small range or doji-like behavior
    const range = Math.abs(current - prev) / prev;
    const nextRange = Math.abs(next - current) / current;
    
    return range < 0.005 && nextRange > 0.01; // Small range followed by big move
  }

  // Create supply/demand zone
  private createZone(move: { start: number; end: number; direction: 'UP' | 'DOWN'; candles: number[] }): SupplyDemandZone | null {
    if (move.candles.length === 0) return null;
    
    const top = Math.max(...move.candles);
    const bottom = Math.min(...move.candles);
    const type = move.direction === 'UP' ? 'DEMAND' : 'SUPPLY';
    
    // Calculate strength based on impulse size
    const impulseSize = Math.abs(move.end - move.start) / move.start;
    const strength = Math.min(5, Math.max(1, Math.round(impulseSize * 100)));
    
    // Check for imbalance
    const imbalance = this.hasImbalance(move);
    
    return {
      top,
      bottom,
      type,
      strength,
      imbalance,
      isExtreme: false,
      timeframe: '1H',
      candles: move.candles,
      impulseStart: move.start,
      impulseEnd: move.end
    };
  }

  // Check for imbalance (price gap)
  private hasImbalance(move: { start: number; end: number; direction: 'UP' | 'DOWN' }): boolean {
    const gap = Math.abs(move.end - move.start) / move.start;
    return gap > 0.005; // 0.5% gap threshold
  }

  // Validate zones based on market structure
  private validateZones() {
    this.zones = this.zones.filter(zone => {
      // Remove zones that have been retested multiple times
      const retests = this.countRetests(zone);
      return retests < 3;
    });
  }

  // Count retests of a zone
  private countRetests(zone: SupplyDemandZone): number {
    let retests = 0;
    
    for (let i = 0; i < this.priceHistory.length; i++) {
      const price = this.priceHistory[i];
      
      if (price >= zone.bottom && price <= zone.top) {
        retests++;
      }
    }
    
    return retests;
  }

  // Identify extreme zones
  private identifyExtremeZones(): SupplyDemandZone[] {
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    return this.zones.filter(zone => {
      const distance = Math.abs(zone.top - currentPrice) / currentPrice;
      return distance > 0.02; // 2% away from current price
    });
  }

  // Filter valid zones based on trend alignment
  private filterValidZones(): SupplyDemandZone[] {
    return this.zones.filter(zone => {
      // Align with trend
      if (this.marketStructure.trend === 'UPTREND' && zone.type === 'DEMAND') {
        return true;
      }
      
      if (this.marketStructure.trend === 'DOWNTREND' && zone.type === 'SUPPLY') {
        return true;
      }
      
      return false;
    });
  }

  // Generate supply/demand signal
  private generateSignal(validZones: SupplyDemandZone[]): SupplyDemandSignal | null {
    if (validZones.length === 0) return null;
    
    const currentPrice = this.priceHistory[this.priceHistory.length - 1];
    
    // Find the best zone
    const bestZone = this.findBestZone(validZones, currentPrice);
    if (!bestZone) return null;
    
    const direction = bestZone.type === 'DEMAND' ? 'LONG' : 'SHORT';
    const entryPrice = direction === 'LONG' ? bestZone.bottom : bestZone.top;
    const stopLoss = direction === 'LONG' ? bestZone.bottom * 0.995 : bestZone.top * 1.005;
    const takeProfit = direction === 'LONG' ? bestZone.top * 1.01 : bestZone.bottom * 0.99;
    
    return {
      direction,
      zone: bestZone,
      entryPrice,
      stopLoss,
      takeProfit,
      confirmations: this.getConfirmations(bestZone),
      riskRewardRatio: Math.abs(takeProfit - entryPrice) / Math.abs(entryPrice - stopLoss),
      reasoning: this.buildReasoning(bestZone)
    };
  }

  // Find best zone for entry
  private findBestZone(zones: SupplyDemandZone[], currentPrice: number): SupplyDemandZone | null {
    // Prioritize extreme zones
    const extremeZones = zones.filter(zone => zone.isExtreme);
    if (extremeZones.length > 0) {
      return extremeZones[0];
    }
    
    // Then prioritize high-strength zones
    const highStrengthZones = zones.filter(zone => zone.strength >= 4);
    if (highStrengthZones.length > 0) {
      return highStrengthZones[0];
    }
    
    // Finally, any valid zone
    return zones.length > 0 ? zones[0] : null;
  }

  // Get confirmations for zone
  private getConfirmations(zone: SupplyDemandZone): string[] {
    const confirmations: string[] = [];
    
    if (zone.strength >= 4) confirmations.push('High strength zone');
    if (zone.imbalance) confirmations.push('Valid imbalance');
    if (zone.isExtreme) confirmations.push('Extreme zone');
    
    return confirmations;
  }

  // Build reasoning for zone
  private buildReasoning(zone: SupplyDemandZone): string {
    const reasons = [];
    
    reasons.push(`${zone.type} zone at ${zone.top.toFixed(4)}-${zone.bottom.toFixed(4)}`);
    reasons.push(`Strength: ${zone.strength}/5`);
    
    if (zone.imbalance) {
      reasons.push('Valid imbalance present');
    }
    
    if (zone.isExtreme) {
      reasons.push('Extreme zone for best risk-reward');
    }
    
    return reasons.join(', ');
  }

  // Calculate confidence score
  private calculateConfidence(signal: SupplyDemandSignal): number {
    let confidence = 50;
    
    // Add points for confirmations
    confidence += signal.confirmations.length * 10;
    
    // Add points for risk-reward
    if (signal.riskRewardRatio >= 2) confidence += 20;
    
    // Add points for zone strength
    confidence += signal.zone.strength * 5;
    
    return Math.min(95, Math.max(30, confidence));
  }

  // Build narrative
  private buildNarrative(validZones: SupplyDemandZone[], signal: SupplyDemandSignal | null): string {
    const narratives = [];
    
    narratives.push(`Market: ${this.marketStructure.trend}`);
    narratives.push(`Zones: ${validZones.length} valid zones`);
    
    if (signal) {
      narratives.push(`Entry: ${signal.direction} at ${signal.zone.type} zone`);
      narratives.push(`RR: ${signal.riskRewardRatio.toFixed(1)}:1`);
    }
    
    return narratives.join(' | ');
  }
}
