import type { Express } from "express";
import { createServer, type Server } from "http";
// WebSocket removed - handled by Vite in development
import { storage } from "./storage";
import { 
  insertSymbolSchema, 
  insertTradingSignalSchema, 
  insertTradeSchema, 
  insertMarketAnalysisSchema, 
  insertPriceHistorySchema 
} from "@shared/schema";
import { z } from 'zod';

// Deriv API Client for backend
class BackendDerivClient {
  private ws: any = null;
  private isConnected = false;
  private subscribers = new Map();

  async connect() {
    return new Promise((resolve, reject) => {
      try {
        // Use dynamic import for WebSocket in Node.js
        const WebSocket = require('ws');
        this.ws = new WebSocket('wss://ws.derivws.com/websockets/v3?app_id=80727');
        
        this.ws.onopen = () => {
          console.log('Backend connected to Deriv API');
          this.isConnected = true;
          // Authorize with token
          this.ws.send(JSON.stringify({ authorize: '9LA9mR3KifMmi2o' }));
        };

        this.ws.onmessage = (event: any) => {
          const data = JSON.parse(event.data);
          if (data.authorize) {
            console.log('Backend authorized with Deriv API');
            resolve(data);
          }
          if (data.error) {
            console.error('Deriv API error:', data.error);
            reject(new Error(data.error.message));
          }
        };

        this.ws.onerror = (error: any) => {
          console.error('Backend Deriv WebSocket error:', error);
          reject(error);
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  async getActiveSymbols() {
    if (!this.isConnected) {
      await this.connect();
    }
    
    return new Promise((resolve, reject) => {
      const request = { active_symbols: 'brief', req_id: Date.now() };
      
      const handler = (event: any) => {
        const data = JSON.parse(event.data);
        if (data.req_id === request.req_id) {
          this.ws.removeEventListener('message', handler);
          if (data.error) {
            reject(new Error(data.error.message));
          } else {
            resolve(data);
          }
        }
      };

      this.ws.addEventListener('message', handler);
      this.ws.send(JSON.stringify(request));
    });
  }
}

const derivClient = new BackendDerivClient();

export async function registerRoutes(app: Express): Promise<Server> {
  // Symbols API
  app.get('/api/symbols', async (req, res) => {
    try {
      const symbols = await storage.getActiveSymbols();
      res.json(symbols);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch symbols' });
    }
  });

  app.get('/api/symbols/deriv', async (req, res) => {
    try {
      const response = await derivClient.getActiveSymbols();
      res.json(response);
    } catch (error) {
      console.error('Error fetching Deriv symbols:', error);
      res.status(500).json({ error: 'Failed to fetch symbols from Deriv API' });
    }
  });

  app.post('/api/symbols', async (req, res) => {
    try {
      const symbolData = insertSymbolSchema.parse(req.body);
      const symbol = await storage.createSymbol(symbolData);
      res.json(symbol);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid symbol data', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to create symbol' });
      }
    }
  });

  // Trading Signals API
  app.get('/api/signals', async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const signals = await storage.getTradingSignals(limit);
      res.json(signals);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch trading signals' });
    }
  });

  app.get('/api/signals/symbol/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const signals = await storage.getTradingSignalsBySymbol(symbol);
      res.json(signals);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch signals for symbol' });
    }
  });

  app.get('/api/signals/active', async (req, res) => {
    try {
      const signals = await storage.getActiveTradingSignals();
      res.json(signals);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch active signals' });
    }
  });

  app.post('/api/signals', async (req, res) => {
    try {
      const signalData = insertTradingSignalSchema.parse(req.body);
      const signal = await storage.createTradingSignal(signalData);
      res.json(signal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid signal data', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to create signal' });
      }
    }
  });

  app.patch('/api/signals/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const signal = await storage.updateTradingSignal(id, req.body);
      res.json(signal);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update signal' });
    }
  });

  // Trades API
  app.get('/api/trades', async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const trades = await storage.getTrades(limit);
      res.json(trades);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch trades' });
    }
  });

  app.get('/api/trades/active', async (req, res) => {
    try {
      const trades = await storage.getActiveTrades();
      res.json(trades);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch active trades' });
    }
  });

  app.get('/api/trades/symbol/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const trades = await storage.getTradesBySymbol(symbol);
      res.json(trades);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch trades for symbol' });
    }
  });

  app.post('/api/trades', async (req, res) => {
    try {
      const tradeData = insertTradeSchema.parse(req.body);
      const trade = await storage.createTrade(tradeData);
      res.json(trade);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid trade data', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to create trade' });
      }
    }
  });

  app.patch('/api/trades/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const trade = await storage.updateTrade(id, req.body);
      res.json(trade);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update trade' });
    }
  });

  app.post('/api/trades/:id/close', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { exitPrice, profitLoss } = req.body;
      const trade = await storage.closeTrade(id, exitPrice, profitLoss);
      res.json(trade);
    } catch (error) {
      res.status(500).json({ error: 'Failed to close trade' });
    }
  });

  // Market Analysis API
  app.get('/api/analysis/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const analysis = await storage.getLatestMarketAnalysis(symbol);
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch market analysis' });
    }
  });

  app.get('/api/analysis/:symbol/:timeframe', async (req, res) => {
    try {
      const { symbol, timeframe } = req.params;
      const analysis = await storage.getMarketAnalysis(symbol, timeframe);
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch market analysis' });
    }
  });

  app.post('/api/analysis', async (req, res) => {
    try {
      const analysisData = insertMarketAnalysisSchema.parse(req.body);
      const analysis = await storage.createMarketAnalysis(analysisData);
      res.json(analysis);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid analysis data', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to create analysis' });
      }
    }
  });

  // Price History API
  app.get('/api/prices/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const prices = await storage.getPriceHistory(symbol, limit);
      res.json(prices);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch price history' });
    }
  });

  app.get('/api/prices/:symbol/latest', async (req, res) => {
    try {
      const { symbol } = req.params;
      const price = await storage.getLatestPrice(symbol);
      res.json(price);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch latest price' });
    }
  });

  app.post('/api/prices', async (req, res) => {
    try {
      // Handle timestamp conversion
      const body = req.body;
      if (body.timestamp && typeof body.timestamp === 'string') {
        body.timestamp = new Date(body.timestamp);
      }
      
      const priceData = insertPriceHistorySchema.parse(body);
      const price = await storage.addPriceHistory(priceData);
      res.json(price);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Invalid price data', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to add price' });
      }
    }
  });

  // ML Signal Generation API
  app.post('/api/signals/generate', async (req, res) => {
    try {
      const { symbol, strategy, timeframe } = req.body;
      
      // Get recent price data for analysis
      const prices = await storage.getPriceHistory(symbol, 100);
      
      if (prices.length < 20) {
        return res.status(400).json({ error: 'Insufficient price data for analysis' });
      }

      // Simple ML-like signal generation (this would be replaced with actual ML)
      const currentPrice = parseFloat(prices[0].price);
      const priceArray = prices.map(p => parseFloat(p.price));
      
      // Calculate simple moving averages and momentum
      const sma20 = priceArray.slice(0, 20).reduce((a, b) => a + b) / 20;
      const sma5 = priceArray.slice(0, 5).reduce((a, b) => a + b) / 5;
      const momentum = (currentPrice - priceArray[10]) / priceArray[10] * 100;
      
      // Determine signal type based on simple conditions
      const type = sma5 > sma20 && momentum > 0 ? 'CALL' : 'PUT';
      const confidence = Math.min(95, Math.max(60, Math.abs(momentum) * 10 + 60));
      
      // Calculate take profit and stop loss levels
      const volatility = Math.sqrt(priceArray.slice(0, 20).reduce((sum, price, i) => {
        if (i === 0) return 0;
        const change = (price - priceArray[i-1]) / priceArray[i-1];
        return sum + change * change;
      }, 0) / 19);
      
      const takeProfitDistance = currentPrice * volatility * 2;
      const stopLossDistance = currentPrice * volatility * 1;
      
      const takeProfit = type === 'CALL' 
        ? currentPrice + takeProfitDistance 
        : currentPrice - takeProfitDistance;
      
      const stopLoss = type === 'CALL'
        ? currentPrice - stopLossDistance
        : currentPrice + stopLossDistance;

      // Generate reasoning
      const reasoning = `${type === 'CALL' ? 'Bullish' : 'Bearish'} momentum detected. ` +
        `SMA5 (${sma5.toFixed(5)}) ${sma5 > sma20 ? 'above' : 'below'} SMA20 (${sma20.toFixed(5)}). ` +
        `Momentum: ${momentum.toFixed(2)}%. ` +
        `Market showing ${volatility > 0.01 ? 'high' : volatility > 0.005 ? 'moderate' : 'low'} volatility.`;

      // Determine market condition
      const trendStrength = Math.abs(sma5 - sma20) / currentPrice;
      const marketCondition = trendStrength > 0.002 ? 'TRENDING' : 'RANGING';

      const signalData = {
        symbol,
        type,
        strategy,
        confidence: confidence.toString(),
        entryPrice: currentPrice.toString(),
        takeProfit: takeProfit.toString(),
        stopLoss: stopLoss.toString(),
        reasoning,
        timeframe,
        marketCondition,
        isActive: true
      };

      const signal = await storage.createTradingSignal(signalData);
      res.json(signal);
    } catch (error) {
      console.error('Error generating signal:', error);
      res.status(500).json({ error: 'Failed to generate signal' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
