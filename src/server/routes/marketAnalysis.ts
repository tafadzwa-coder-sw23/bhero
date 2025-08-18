import express, { Request, Response } from 'express';
import { derivApiService } from '../derivApiService';
import { StrategyBrain } from '../../lib/brain/StrategyBrain';

const router = express.Router();
const strategyBrain = new StrategyBrain();

// POST /api/market/analyze - Analyze market conditions for a symbol
router.post('/analyze', async (req: Request, res: Response) => {
  try {
    const { symbol, timeframe = '1h', limit = 100 } = req.body;

    if (!symbol) {
      return res.status(400).json({
        success: false,
        error: 'Symbol is required',
        timestamp: new Date().toISOString()
      });
    }

    // Get historical price data
    const priceHistory = await derivApiService.getPriceHistory({ symbol, timeframe, limit });
    
    if (!priceHistory || priceHistory.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No price data available for the specified symbol',
        timestamp: new Date().toISOString()
      });
    }

    const currentPrice = priceHistory[priceHistory.length - 1];
    const analysis = strategyBrain.analyzeMarket(currentPrice, priceHistory);

    res.json({
      success: true,
      data: {
        symbol,
        timeframe,
        currentPrice,
        marketCondition: {
          trend: analysis.marketStructure,
          trendStrength: analysis.trendStrength,
          volatility: analysis.volatility,
          liquidity: analysis.liquidity
        },
        recommendedStrategies: analysis.strategyScores.slice(0, 3),
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error analyzing market:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze market conditions',
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/market/conditions - Get current market conditions overview
router.get('/conditions', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.query;

    if (!symbol || typeof symbol !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Symbol query parameter is required',
        timestamp: new Date().toISOString()
      });
    }

    const priceHistory = await derivApiService.getPriceHistory({ symbol, timeframe: '1h', limit: 100 });
    
    if (!priceHistory || priceHistory.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No price data available',
        timestamp: new Date().toISOString()
      });
    }

    const currentPrice = priceHistory[priceHistory.length - 1];
    const analysis = strategyBrain.analyzeMarket(currentPrice, priceHistory);

    res.json({
      success: true,
      data: {
        symbol,
        marketCondition: analysis.marketStructure,
        trendStrength: analysis.trendStrength,
        volatilityLevel: getVolatilityLevel(analysis.volatility),
        liquidityScore: analysis.liquidity,
        optimalTimeframes: getOptimalTimeframes(analysis),
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching market conditions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch market conditions',
      timestamp: new Date().toISOString()
    });
  }
});

// Helper function to determine volatility level
function getVolatilityLevel(volatility: number): string {
  if (volatility < 0.005) return 'LOW';
  if (volatility < 0.015) return 'MODERATE';
  return 'HIGH';
}

// Helper function to recommend optimal timeframes
function getOptimalTimeframes(analysis: any): string[] {
  const { trendStrength, volatility } = analysis;
  
  if (trendStrength > 0.7 && volatility < 0.01) {
    return ['1h', '4h', '1d']; // Strong trend, low volatility - swing trading
  } else if (volatility > 0.01) {
    return ['5m', '15m', '1h']; // High volatility - day trading
  } else {
    return ['1m', '5m', '15m']; // Low volatility - scalping
  }
}

export { router as marketAnalysisRouter };
