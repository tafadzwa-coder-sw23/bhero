import express, { Request, Response } from 'express';
import { derivApiService } from '../derivApiService';
import { StrategyBrain } from '../../lib/brain/StrategyBrain';

const router = express.Router();
const strategyBrain = new StrategyBrain();

// POST /api/signals/generate - Generate trading signals
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const { symbol, timeframe = '1h', limit = 100 } = req.body;

    if (!symbol) {
      return res.status(400).json({
        success: false,
        error: 'Symbol is required',
        timestamp: new Date().toISOString()
      });
    }

    const priceHistory = await derivApiService.getPriceHistory(symbol, timeframe, limit);
    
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
        timeframe,
        currentPrice,
        signals: analysis.strategyScores.slice(0, 3),
        recommendedActions: analysis.strategyScores.slice(0, 3),
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error generating signals:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate signals',
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/signals/manual - Manual signal generation for manual trading
router.post('/manual', async (req: Request, res: Response) => {
  try {
    const { symbol, timeframe = '1h', limit = 100 } = req.body;

    if (!symbol) {
      return res.status(400).json({
        success: false,
        error: 'Symbol is required',
        timestamp: new Date().toISOString()
      });
    }

    const priceHistory = await derivApiService.getPriceHistory(symbol, timeframe, limit);
    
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
        timeframe,
        currentPrice,
        signals: analysis.strategyScores.slice(0, 3),
        recommendedActions: analysis.strategyScores.slice(0, 3),
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error generating manual signals:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate manual signals',
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/signals/manual - Get manual trading recommendations
router.get('/manual', async (req: Request, res: Response) => {
  try {
    const { symbol, timeframe = '1h', limit = 100 } = req.query;

    if (!symbol || typeof symbol !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Symbol query parameter is required',
        timestamp: new Date().toISOString()
      });
    }

    const priceHistory = await derivApiService.getPriceHistory(symbol, timeframe, limit);
    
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
        timeframe,
        currentPrice,
        signals: analysis.strategyScores.slice(0, 3),
        recommendedActions: analysis.strategyScores.slice(0, 3),
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching manual signals:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch manual signals',
      timestamp: new Date().toISOString()
    });
  }
});

export { router as signalsRouter };
