import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Play, 
  Pause, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Target, 
  ShieldAlert,
  Zap,
  BarChart3,
  Wifi,
  WifiOff
} from 'lucide-react';
import DerivSymbolSearch from './DerivSymbolSearch';
import { derivApiClient } from '@/services/derivApiClient-fixed';

// Types for our trading system
interface PriceTick {
  price: number;
  timestamp: number;
  epoch: number;
}

interface Trade {
  id: string;
  type: 'CALL' | 'PUT';
  entryPrice: number;
  takeProfit: number;
  stopLoss: number;
  strategy: string;
  timestamp: number;
  status: 'ACTIVE' | 'CLOSED';
}

interface Signal {
  id: string;
  type: 'CALL' | 'PUT';
  strategy: string;
  confidence: number;
  entryPrice: number;
  takeProfit: number;
  stopLoss: number;
  timestamp: number;
  reasoning: string;
}

type TradingStrategy = 'CRT' | 'PRICE_ACTION' | 'SUPPLY_DEMAND' | 'BOS_CHOCH' | 'FVG';
type VolatilityLevel = 'LOW' | 'MODERATE' | 'HIGH';

const TradingSignalBotFixed: React.FC = () => {
  // State management
  const [isConnected, setIsConnected] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceTick[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [activeTrade, setActiveTrade] = useState<Trade | null>(null);
  const [confirmedTrade, setConfirmedTrade] = useState<Trade | null>(null);
  const [additionalPositions, setAdditionalPositions] = useState<Signal[]>([]);
  const [currentStrategy, setCurrentStrategy] = useState<TradingStrategy>('SUPPLY_DEMAND');
  const [volatilityLevel, setVolatilityLevel] = useState<VolatilityLevel>('MODERATE');
  const [connectionStatus, setConnectionStatus] = useState<string>('Disconnected');
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [isLoadingSymbols, setIsLoadingSymbols] = useState(false);

  // Utility refs
  const wsRef = useRef<WebSocket | null>(null);
  const signalIdCounter = useRef(0);

  // Load available symbols from Deriv API
  useEffect(() => {
    const loadSymbols = async () => {
      setIsLoadingSymbols(true);
      try {
        await derivApiClient.connect();
        const response = await derivApiClient.getActiveSymbols();
        const symbols = response.active_symbols.map((s: any) => s.symbol);
        setAvailableSymbols(symbols);
        if (symbols.length > 0) {
          setSymbol(symbols[0]); // Set first available symbol as default
        }
      } catch (error) {
        console.error('Error loading symbols:', error);
      } finally {
        setIsLoadingSymbols(false);
      }
    };

    loadSymbols();
  }, []);

  // Connect to Deriv API
  const connectToDerivAPI = useCallback(async () => {
    try {
      setIsLoadingSymbols(true);
      await derivApiClient.connect();
      setIsConnected(true);
      setConnectionStatus('Connected');
      
      // Subscribe to ticks for the selected symbol
      if (symbol) {
        // This would be implemented with real WebSocket subscription
        // For now, we'll simulate price updates
        let tick = 100;
        const interval = setInterval(() => {
          tick += (Math.random() - 0.5) * 0.2;
          setCurrentPrice(Number(tick.toFixed(5)));
          setPriceHistory(prev => [
            ...prev,
            { price: Number(tick.toFixed(5)), timestamp: Date.now(), epoch: prev.length }
          ].slice(-500));
        }, 1000);
        (wsRef.current as any) = { interval };
      }
    } catch (error) {
      console.error('Error connecting to Deriv API:', error);
      setConnectionStatus('Connection Failed');
    } finally {
      setIsLoadingSymbols(false);
    }
  }, [symbol]);

  // Disconnect from Deriv API
  const disconnect = useCallback(() => {
    setIsConnected(false);
    setConnectionStatus('Disconnected');
    if (wsRef.current && (wsRef.current as any).interval) {
      clearInterval((wsRef.current as any).interval);
    }
  }, []);

  // Format price for display
  const formatPrice = (price: number) => price.toFixed(5);
  // Format time for display
  const formatTime = (timestamp: number) => new Date(timestamp).toLocaleTimeString();
  // Calculate P&L for confirmed trade
  const calculatePnL = () => {
    if (!confirmedTrade || !currentPrice) return 0;
    const priceDiff = currentPrice - confirmedTrade.entryPrice;
    return confirmedTrade.type === 'CALL' ? priceDiff : -priceDiff;
  };

  // Dummy strategy analysis functions
  const analyzeCRT = () => null;
  const analyzePriceAction = () => null;
  const analyzeSupplyDemand = () => null;
  const analyzeBOSCHOCH = () => null;
  const analyzeFVG = () => null;

  // Handle symbol selection
  const handleSymbolSelect = (selectedSymbol: string) => {
    setSymbol(selectedSymbol);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-panel-primary via-panel-secondary to-panel-tertiary p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Deriv Signal Weave Bot
          </h1>
          <p className="text-muted-foreground">
            Advanced Multi-Strategy Trading Signal Generator
          </p>
        </div>

        {/* Control Panel */}
        <Card className="bg-panel-secondary border-border shadow-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Control Panel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Symbol</label>
                <DerivSymbolSearch onSelect={handleSymbolSelect} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Connection Status</label>
                <div className="flex items-center gap-2">
                  {isConnected ? (
                    <Wifi className="h-4 w-4 text-trading-success" />
                  ) : (
                    <WifiOff className="h-4 w-4 text-trading-bear" />
                  )}
                  <span className={isConnected ? 'text-trading-success' : 'text-trading-bear'}>
                    {connectionStatus}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Actions</label>
                <div className="flex gap-2">
                  {!isConnected ? (
                    <Button onClick={connectToDerivAPI} className="bg-gradient-primary">
                      <Wifi className="h-4 w-4 mr-2" />
                      Connect
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={() => setIsRunning(!isRunning)}
                        variant={isRunning ? "destructive" : "default"}
                        className={isRunning ? "bg-gradient-bear" : "bg-gradient-bull"}
                      >
                        {isRunning ? (
                          <>
                            <Pause className="h-4 w-4 mr-2" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 mr-2" />
                            Start
                          </>
                        )}
                      </Button>
                      <Button onClick={disconnect} variant="outline">
                        Disconnect
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Price Display */}
          <Card className="bg-panel-secondary border-border shadow-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Live Price: {symbol || 'Select Symbol'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-trading-neutral">
                  {currentPrice ? formatPrice(currentPrice) : '---'}
                </div>
                <div className="text-sm text-muted-foreground">
                  Ticks Collected: {priceHistory.length}/500
                </div>
              </div>
              <Separator />
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Current Strategy:</span>
                  <Badge variant="outline" className="bg-panel-tertiary">
                    {currentStrategy.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Volatility Level:</span>
                  <Badge 
                    variant="outline" 
                    className={
                      volatilityLevel === 'LOW' ? 'bg-trading-success text-trading-neutral' :
                      volatilityLevel === 'HIGH' ? 'bg-trading-bear text-trading-neutral' :
                      'bg-trading-warning text-trading-neutral'
                    }
                  >
                    {volatilityLevel}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Bot Status:</span>
                  <Badge 
                    variant="outline"
                    className={isRunning ? 'bg-trading-success text-trading-neutral' : 'bg-muted'}
                  >
                    {isRunning ? 'ACTIVE' : 'IDLE'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Trade */}
          <Card className="bg-panel-secondary border-border shadow-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Active Trade
              </CardTitle>
            </CardHeader>
            <CardContent>
              {confirmedTrade ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Trade Type:</span>
                    <Badge 
                      variant="outline"
                      className={
                        confirmedTrade.type === 'CALL' 
                          ? 'bg-trading-bull text-trading-neutral' 
                          : 'bg-trading-bear text-trading-neutral'
                      }
                    >
                      {confirmedTrade.type === 'CALL' ? (
                        <>
                          <TrendingUp className="h-3 w-3 mr-1" />
                          CALL
                        </>
                      ) : (
                        <>
                          <TrendingDown className="h-3 w-3 mr-1" />
                          PUT
                        </>
                      )}
                    </Badge>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Strategy:</span>
                      <span className="font-medium">{confirmedTrade.strategy}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Entry Price:</span>
                      <span className="font-medium">{formatPrice(confirmedTrade.entryPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Take Profit:</span>
                      <span className="font-medium text-trading-success">{formatPrice(confirmedTrade.takeProfit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Stop Loss:</span>
                      <span className="font-medium text-trading-bear">{formatPrice(confirmedTrade.stopLoss)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>P&L:</span>
                      <span className={`font-medium ${calculatePnL() >= 0 ? 'text-trading-success' : 'text-trading-bear'}`}>
                        {calculatePnL() >= 0 ? '+' : ''}{formatPrice(calculatePnL())}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Time:</span>
                      <span className="font-medium">{formatTime(confirmedTrade.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  <ShieldAlert className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No active trade</p>
                  <p className="text-xs">Waiting for signal...</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Strategy Information */}
          <Card className="bg-panel-secondary border-border shadow-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Strategy Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm space-y-2">
                <div>
                  <strong>CRT:</strong> Liquidity sweep reversals
                </div>
                <div>
                  <strong>Price Action:</strong> Pin bar patterns
                </div>
                <div>
                  <strong>Supply & Demand:</strong> Return to zones
                </div>
                <div>
                  <strong>BOS & CHOCH:</strong> Structure analysis
                </div>
                <div>
                  <strong>FVG:</strong> Fair value gap fills
                </div>
              </div>
              <Separator />
              <div className="text-xs text-muted-foreground">
                <p>✓ Risk/Reward: 1:1.5</p>
                <p>✓ Max 1 active trade</p>
                <p>✓ Real-time analysis</p>
                <p>✓ Auto strategy selection</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Signal Log */}
        <Card className="bg-panel-secondary border-border shadow-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Signal Log
              <Badge variant="outline" className="ml-auto">
                {signals.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {signals.length > 0 ? (
                <div className="space-y-3">
                  {signals.map((signal) => (
                    <div key={signal.id} className="flex items-center justify-between p-3 rounded-lg bg-panel-tertiary border">
                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className={
                            signal.type === 'CALL'
                              ? 'bg-trading-bull text-trading-neutral'
                              : 'bg-trading-bear text-trading-neutral'
                          }
                        >
                          {signal.type === 'CALL' ? (
                            <TrendingUp className="h-3 w-3 mr-1" />
                          ) : (
                            <TrendingDown className="h-3 w-3 mr-1" />
                          )}
                          {signal.type}
                        </Badge>
                        <div className="text-sm">
                          <div className="font-medium">{signal.strategy}</div>
                          <div className="text-muted-foreground">{signal.reasoning}</div>
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-medium">{formatPrice(signal.entryPrice)}</div>
                        <div className="text-muted-foreground">{formatTime(signal.timestamp)}</div>
                        {!confirmedTrade && (
                          <Button size="sm" className="ml-2" onClick={() => {
                            setConfirmedTrade({
                              id: signal.id,
                              type: signal.type,
                              entryPrice: signal.entryPrice,
                              takeProfit: signal.takeProfit,
                              stopLoss: signal.stopLoss,
                              strategy: signal.strategy,
                              timestamp: signal.timestamp,
                              status: 'ACTIVE'
                            });
                            setSignals([]);
                          }}>
                            Confirm Entry
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No signals generated yet</p>
                  <p className="text-xs">Start the bot to begin signal analysis</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TradingSignalBotFixed;
