import React, { useState, useEffect } from 'react';
import { DerivStrategyBrain, DerivBrainAnalysis } from '../lib/brain/DerivStrategyBrain';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Alert, AlertDescription } from './ui/alert';
import { TrendingUp, TrendingDown, DollarSign, Target, Shield } from 'lucide-react';

interface DerivStrategyBrainDemoProps {
  symbol: string;
  currentPrice: number;
  priceHistory: number[];
}

export const DerivStrategyBrainDemo: React.FC<DerivStrategyBrainDemoProps> = ({
  symbol,
  currentPrice,
  priceHistory
}) => {
  const [analysis, setAnalysis] = useState<DerivBrainAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const brain = new DerivStrategyBrain();

  const runAnalysis = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await brain.analyzeMarket(symbol, currentPrice, priceHistory);
      setAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis();
  }, [symbol, currentPrice, priceHistory]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!analysis) return null;

  const { selectedStrategy, strategyScores, signal, marketStructure, trendStrength, volatility, liquidity } = analysis;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Market Analysis - {symbol}</span>
            <Badge variant={marketStructure === 'UPTREND' ? 'default' : marketStructure === 'DOWNTREND' ? 'destructive' : 'secondary'}>
              {marketStructure}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Current Price</p>
              <p className="text-2xl font-bold">${currentPrice.toFixed(4)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Trend Strength</p>
              <p className="text-2xl font-bold">{(trendStrength * 100).toFixed(0)}%</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Volatility</p>
              <p className="text-2xl font-bold">{(volatility * 100).toFixed(2)}%</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Liquidity</p>
              <p className="text-2xl font-bold">{(liquidity * 100).toFixed(0)}%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-2 border-primary">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Selected Strategy: {selectedStrategy.strategy}</span>
            <Badge className="text-lg px-3 py-1">
              Score: {selectedStrategy.score.toFixed(0)}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Reasoning</p>
              <p className="text-sm">{selectedStrategy.reasoning}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <DollarSign className="h-4 w-4 text-green-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Entry Price</p>
                  <p className="font-bold">${selectedStrategy.entryPrice.toFixed(4)}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Target className="h-4 w-4 text-blue-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Take Profit</p>
                  <p className="font-bold">${selectedStrategy.takeProfit.toFixed(4)}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-red-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Stop Loss</p>
                  <p className="font-bold">${selectedStrategy.stopLoss.toFixed(4)}</p>
                </div>
              </div>
            </div>

            {selectedStrategy.pullbackLevels.length > 0 && (
              <div>
                <p className="text-sm text-muted-foreground mb-2">Pullback Levels</p>
                <div className="flex flex-wrap gap-2">
                  {selectedStrategy.pullbackLevels.map((level, index) => (
                    <Badge key={index} variant="outline">
                      ${level.toFixed(4)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {signal && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>ML Signal</span>
              <Badge variant={signal.type === 'CALL' ? 'default' : 'destructive'}>
                {signal.type}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Confidence:</span>
                <span className="font-bold">{signal.confidence}%</span>
              </div>
              <div className="flex justify-between">
                <span>Strategy:</span>
                <span>{signal.strategy}</span>
              </div>
              <p className="text-sm text-muted-foreground">{signal.reasoning}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Strategy Rankings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {strategyScores.map((strategy, index) => (
              <div key={strategy.strategy} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <span className="font-bold text-lg">{index + 1}</span>
                  <span>{strategy.strategy}</span>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-muted-foreground">
                    Confidence: {strategy.confidence}%
                  </span>
                  <Badge variant={strategy.score > 70 ? 'default' : strategy.score > 50 ? 'secondary' : 'outline'}>
                    {strategy.score.toFixed(0)}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Button onClick={runAnalysis} className="w-full">
        Re-analyze Market
      </Button>
    </div>
  );
};
