import React, { useState, useEffect } from 'react';
import { MachineLearningEngine } from '@/lib/machineLearning';
import { TechnicalAnalysisEngine } from '@/lib/technicalAnalysis';
import { derivApiClient } from '@/services/derivApiClient-fixed';

interface MLStrategySelectorProps {
  symbol: string;
  onSignalGenerated: (signal: any) => void;
}

interface TradingSignal {
  type: 'CALL' | 'PUT';
  confidence: number;
  strategy: string;
  entryPrice: number;
  takeProfit: number;
  stopLoss: number;
  reasoning: string;
  pullbackLevel?: number;
}

const MLStrategySelector: React.FC<MLStrategySelectorProps> = ({ 
  symbol, 
  onSignalGenerated 
}) => {
  const [signal, setSignal] = useState<TradingSignal | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [priceHistory, setPriceHistory] = useState<number[]>([]);
  const [mlEngine, setMlEngine] = useState<MachineLearningEngine | null>(null);

  useEffect(() => {
    if (symbol) {
      initializeMLEngine();
      fetchPriceData();
    }
  }, [symbol]);

  const initializeMLEngine = async () => {
    try {
      const technicalEngine = new TechnicalAnalysisEngine();
      const engine = new MachineLearningEngine(technicalEngine);
      setMlEngine(engine);
    } catch (error) {
      console.error('Error initializing ML engine:', error);
      setError('Failed to initialize ML engine');
    }
  };

  const fetchPriceData = async () => {
    if (!symbol) return;

    setIsLoading(true);
    setError(null);

    try {
      // Ensure client is connected
      if (!derivApiClient.isReady()) {
        await derivApiClient.connect();
      }

      // Fetch 100 candles for analysis
      const response = await derivApiClient.getCandles(symbol, 100);
      const prices = response.candles.map(candle => parseFloat(candle.close));
      setPriceHistory(prices);
      
      // Generate signal after fetching data
      generateSignal(prices);
    } catch (err) {
      console.error('Error fetching price data:', err);
      setError('Failed to fetch price data');
    } finally {
      setIsLoading(false);
    }
  };

  const generateSignal = async (prices: number[]) => {
    if (!mlEngine || prices.length === 0) return;

    try {
      const currentPrice = prices[prices.length - 1];
      const mlSignal = mlEngine.generateSignal(currentPrice, prices);

      if (mlSignal) {
        const enhancedSignal: TradingSignal = {
          type: mlSignal.type,
          confidence: mlSignal.confidence,
          strategy: mlSignal.strategy,
          entryPrice: mlSignal.entryPrice,
          takeProfit: mlSignal.takeProfit,
          stopLoss: mlSignal.stopLoss,
          reasoning: mlSignal.reasoning,
          pullbackLevel: calculatePullbackLevel(mlSignal, currentPrice)
        };

        setSignal(enhancedSignal);
        onSignalGenerated(enhancedSignal);
      }
    } catch (error) {
      console.error('Error generating signal:', error);
      setError('Failed to generate trading signal');
    }
  };

  const calculatePullbackLevel = (mlSignal: any, currentPrice: number): number => {
    const atr = mlSignal.features.atr || (currentPrice * 0.001);
    const pullbackDistance = atr * 0.5; // 50% of ATR for pullback
    
    return mlSignal.type === 'CALL' 
      ? Math.max(currentPrice - pullbackDistance, mlSignal.stopLoss * 1.1)
      : Math.min(currentPrice + pullbackDistance, mlSignal.stopLoss * 0.9);
  };

  const refreshSignal = () => {
    if (symbol) {
      fetchPriceData();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">
          ML Strategy Analysis - {symbol}
        </h3>
        <button
          onClick={refreshSignal}
          disabled={isLoading}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {isLoading ? 'Analyzing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
          {error}
        </div>
      )}

      {isLoading && !signal && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-2 text-gray-600">Analyzing market data...</p>
        </div>
      )}

      {signal && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded">
              <h4 className="font-semibold text-gray-700 mb-2">Signal Details</h4>
              <p className="text-sm">
                <span className="font-medium">Type:</span> 
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  signal.type === 'CALL' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {signal.type}
                </span>
              </p>
              <p className="text-sm mt-1">
                <span className="font-medium">Confidence:</span> {signal.confidence}%
              </p>
              <p className="text-sm mt-1">
                <span className="font-medium">Strategy:</span> {signal.strategy}
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded">
              <h4 className="font-semibold text-gray-700 mb-2">Trade Levels</h4>
              <p className="text-sm">
                <span className="font-medium">Entry:</span> ${signal.entryPrice.toFixed(2)}
              </p>
              <p className="text-sm mt-1">
                <span className="font-medium">TP:</span> ${signal.takeProfit.toFixed(2)}
              </p>
              <p className="text-sm mt-1">
                <span className="font-medium">SL:</span> ${signal.stopLoss.toFixed(2)}
              </p>
              {signal.pullbackLevel && (
                <p className="text-sm mt-1">
                  <span className="font-medium">Pullback:</span> ${signal.pullbackLevel.toFixed(2)}
                </p>
              )}
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded">
            <h4 className="font-semibold text-blue-800 mb-2">Analysis Reasoning</h4>
            <p className="text-sm text-blue-700">{signal.reasoning}</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => onSignalGenerated(signal)}
              className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Accept Signal
            </button>
            <button
              onClick={refreshSignal}
              className="flex-1 px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Regenerate
            </button>
          </div>
        </div>
      )}

      {!signal && !isLoading && !error && (
        <div className="text-center py-8 text-gray-500">
          <p>Select a symbol to begin ML analysis</p>
        </div>
      )}
    </div>
  );
};

export default MLStrategySelector;
