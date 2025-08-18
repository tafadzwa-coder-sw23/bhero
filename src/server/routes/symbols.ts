import express, { Request, Response } from 'express';
import { derivApiService } from '../derivApiService';

const router = express.Router();

// GET /api/symbols - Get all available symbols
router.get('/', async (req: Request, res: Response) => {
  try {
    const symbols = await derivApiService.getActiveSymbols();
    res.json({
      success: true,
      data: symbols,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching symbols:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch symbols',
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/symbols/:symbol - Get symbol details
router.get('/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const symbolDetails = await derivApiService.getSymbolDetails(symbol);
    
    if (!symbolDetails) {
      return res.status(404).json({
        success: false,
        error: 'Symbol not found',
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      data: symbolDetails,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching symbol details:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch symbol details',
      timestamp: new Date().toISOString()
    });
  }
});

export { router as symbolsRouter };
