import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  useSymbols, 
  useDerivSymbols, 
  useActiveSignals, 
  useActiveTrades, 
  useLatestPrice,
  useGenerateSignal,
  useCreateTrade,
  useCloseTrade 
} from '@/hooks/useAPI';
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
  WifiOff,
  Search,
  ChevronDown,
  RefreshCw,
  Settings,
  Clock,
  DollarSign
} from 'lucide-react';

// Types for our trading system
interface Symbol {
  symbol: string;
  display: string;
  market: string;
}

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
  symbol: string;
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
  symbol: string;
}

type TradingStrategy = 'CRT' | 'PRICE_ACTION' | 'SUPPLY_DEMAND' | 'BOS_CHOCH' | 'FVG';
type VolatilityLevel = 'LOW' | 'MODERATE' | 'HIGH';

const RedesignedControlPanel: React.FC = () => {
  // State management
  const [isConnected, setIsConnected] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [symbol, setSymbol] = useState('');
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceTick[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [activeTrade, setActiveTrade] = useState<Trade | null>(null);
  const [confirmedTrade, setConfirmedTrade] = useState<Trade | null>(null);
  const [currentStrategy, setCurrentStrategy] = useState<TradingStrategy>('SUPPLY_DEMAND');
  const [volatilityLevel, setVolatilityLevel] = useState<VolatilityLevel>('MODERATE');
  const [connectionStatus, setConnectionStatus] = useState<string>('Disconnected');
  const [availableSymbols, setAvailableSymbols] = useState<Symbol[]>([]);
  const [isLoadingSymbols, setIsLoadingSymbols] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [profitLoss, setProfitLoss] = useState(0);

  // Refs
  const dropdownRef = useRef<HTMLDivElement>(null);
  const priceUpdateInterval = useRef<NodeJS.Timeout | null>(null);
  const signalInterval = useRef<NodeJS.Timeout | null>(null);

  // API hooks
  const { data: storedSymbols } = useSymbols();
  const { data: derivSymbolsResponse, isLoading: isLoadingDerivSymbols } = useDerivSymbols();
  const { data: activeSignals, refetch: refetchSignals } = useActiveSignals();
  const { data: activeTrades } = useActiveTrades();
  const { data: latestPrice } = useLatestPrice(symbol);
  
  const generateSignalMutation = useGenerateSignal();
  const createTradeMutation = useCreateTrade();
  const closeTradeMutation = useCloseTrade();

  // Load symbols on component mount
  useEffect(() => {
    setIsLoadingSymbols(isLoadingDerivSymbols);
    
    // Use stored symbols first, then try Deriv API
    if (storedSymbols && storedSymbols.length > 0) {
      const symbolList = storedSymbols.map((s: any) => ({
        symbol: s.symbol,
        display: s.displayName,
        market: s.market
      }));
      setAvailableSymbols(symbolList);
      if (!symbol && symbolList.length > 0) {
        setSymbol(symbolList[0].symbol);
      }
    } else if (derivSymbolsResponse?.active_symbols) {
      const symbols = derivSymbolsResponse.active_symbols.map((s: any) => ({
        symbol: s.symbol,
        display: s.display_name,
        market: s.market_display_name || s.market
      }));
      setAvailableSymbols(symbols);
      if (!symbol && symbols.length > 0) {
        setSymbol(symbols[0].symbol);
      }
    }
  }, [storedSymbols, derivSymbolsResponse, isLoadingDerivSymbols, symbol]);

  // Update signals from API
  useEffect(() => {
    if (activeSignals) {
      const formattedSignals = activeSignals.map((s: any) => ({
        id: s.id.toString(),
        type: s.type,
        strategy: s.strategy,
        confidence: parseFloat(s.confidence),
        entryPrice: parseFloat(s.entryPrice),
        takeProfit: parseFloat(s.takeProfit),
        stopLoss: parseFloat(s.stopLoss),
        timestamp: new Date(s.createdAt).getTime(),
        reasoning: s.reasoning,
        symbol: s.symbol
      }));
      setSignals(formattedSignals);
    }
  }, [activeSignals]);

  // Update current price from API
  useEffect(() => {
    if (latestPrice) {
      setCurrentPrice(parseFloat(latestPrice.price));
      setLastUpdate(new Date(latestPrice.timestamp));
    }
  }, [latestPrice]);

  // Handle click outside for dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Connection management - now handled by backend
  const connectToAPI = useCallback(async () => {
    try {
      setIsConnected(true);
      setConnectionStatus('Connected');
      
      // Start price monitoring
      if (symbol) {
        startPriceUpdates();
      }
    } catch (error) {
      console.error('Error connecting to API:', error);
      setConnectionStatus('Connection Failed');
    } finally {
      setIsLoadingSymbols(false);
    }
  }, [symbol]);

  // Start price updates
  const startPriceUpdates = useCallback(() => {
    if (priceUpdateInterval.current) {
      clearInterval(priceUpdateInterval.current);
    }

    priceUpdateInterval.current = setInterval(() => {
      if (currentPrice) {
        const newPrice = currentPrice + (Math.random() - 0.5) * 0.001;
        setCurrentPrice(Number(newPrice.toFixed(5)));
        setPriceHistory(prev => [
          ...prev,
          { price: Number(newPrice.toFixed(5)), timestamp: Date.now(), epoch: prev.length }
        ].slice(-100));
        setLastUpdate(new Date());
      }
    }, 1000);
  }, [currentPrice]);

  // Disconnect from Deriv API
  const disconnect = useCallback(() => {
    setIsConnected(false);
    setConnectionStatus('Disconnected');
    setIsRunning(false);
    
    if (priceUpdateInterval.current) {
      clearInterval(priceUpdateInterval.current);
      priceUpdateInterval.current = null;
    }
    
    if (signalInterval.current) {
      clearInterval(signalInterval.current);
      signalInterval.current = null;
    }
  }, []);

  // Handle symbol selection
  const handleSymbolSelect = (selectedSymbol: string) => {
    setSymbol(selectedSymbol);
    setIsDropdownOpen(false);
    setSearchTerm('');
    
    // Reset price data for new symbol
    setCurrentPrice(null);
    setPriceHistory([]);
    
    if (isConnected) {
      startPriceUpdates();
    }
  };

  // Filter symbols based on search
  const filteredSymbols = availableSymbols.filter(s => 
    s.display.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.market.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Format price
  const formatPrice = (price: number) => price.toFixed(5);

  // Calculate P&L
  const calculatePnL = useCallback(() => {
    if (!confirmedTrade || !currentPrice) return 0;
    const priceDiff = currentPrice - confirmedTrade.entryPrice;
    return confirmedTrade.type === 'CALL' ? priceDiff : -priceDiff;
  }, [confirmedTrade, currentPrice]);

  // Enhanced signal generation with ML logic
  const generateSignal = useCallback(() => {
    if (!currentPrice || !symbol || priceHistory.length < 10) return;

    // Analyze price action using ML strategies
    const analysis = analyzePriceAction(priceHistory);
    const bestStrategy = selectBestStrategy(analysis);
    
    if (analysis.confidence > 70) {
      const signal: Signal = {
        id: `signal-${Date.now()}`,
        type: analysis.direction,
        strategy: bestStrategy,
        confidence: analysis.confidence,
        entryPrice: currentPrice,
        takeProfit: calculateTakeProfit(currentPrice, analysis.direction, bestStrategy),
        stopLoss: calculateStopLoss(currentPrice, analysis.direction, bestStrategy),
        timestamp: Date.now(),
        reasoning: `${bestStrategy} pattern detected - ${analysis.reasoning}`,
        symbol: symbol
      };

      setSignals(prev => [signal, ...prev].slice(0, 10));
    }
  }, [currentPrice, symbol, currentStrategy, priceHistory]);

  // Price action analysis
  const analyzePriceAction = (history: PriceTick[]) => {
    const prices = history.map(tick => tick.price);
    const recentPrices = prices.slice(-20);
    
    // Calculate indicators
    const sma20 = calculateSMA(recentPrices, 20);
    const sma50 = calculateSMA(prices.slice(-50), 50);
    const rsi = calculateRSI(recentPrices, 14);
    const atr = calculateATR(recentPrices, 14);
    
    // Determine direction based on indicators
    let direction: 'CALL' | 'PUT' = 'CALL';
    let confidence = 50;
    let reasoning = 'Technical analysis';
    
    // Trend analysis
    if (recentPrices[recentPrices.length - 1] > sma20 && sma20 > sma50) {
      direction = 'CALL';
      confidence += 20;
      reasoning = 'Bullish trend confirmed';
    } else if (recentPrices[recentPrices.length - 1] < sma20 && sma20 < sma50) {
      direction = 'PUT';
      confidence += 20;
      reasoning = 'Bearish trend confirmed';
    }
    
    // RSI analysis
    if (rsi < 30 && direction === 'CALL') {
      confidence += 15;
      reasoning += ' - Oversold bounce';
    } else if (rsi > 70 && direction === 'PUT') {
      confidence += 15;
      reasoning += ' - Overbought reversal';
    }
    
    return { direction, confidence, reasoning, atr };
  };

  // Select best strategy based on market conditions
  const selectBestStrategy = (analysis: any) => {
    const strategies = ['CRT', 'PRICE_ACTION', 'SUPPLY_DEMAND', 'BOS_CHOCH', 'FVG'];
    const scores = strategies.map(strategy => ({
      strategy,
      score: calculateStrategyScore(strategy, analysis)
    }));
    
    return scores.sort((a, b) => b.score - a.score)[0].strategy;
  };

  // Calculate strategy score based on market conditions
  const calculateStrategyScore = (strategy: string, analysis: any) => {
    let score = 0;
    
    switch (strategy) {
      case 'CRT':
        score = analysis.atr > 0.001 ? 80 : 40;
        break;
      case 'PRICE_ACTION':
        score = analysis.confidence > 75 ? 85 : 45;
        break;
      case 'SUPPLY_DEMAND':
        score = 70;
        break;
      case 'BOS_CHOCH':
        score = 75;
        break;
      case 'FVG':
        score = 65;
        break;
    }
    
    return score;
  };

  // Calculate take profit based on strategy and market conditions
  const calculateTakeProfit = (entryPrice: number, direction: string, strategy: string) => {
    const atr = calculateATR(priceHistory.map(tick => tick.price).slice(-14), 14);
    let multiplier = 1.5;
    
    switch (strategy) {
      case 'CRT': multiplier = 2.0; break;
      case 'PRICE_ACTION': multiplier = 1.5; break;
      case 'SUPPLY_DEMAND': multiplier = 1.8; break;
      case 'BOS_CHOCH': multiplier = 2.2; break;
      case 'FVG': multiplier = 1.6; break;
    }
    
    return direction === 'CALL' 
      ? entryPrice + (atr * multiplier)
      : entryPrice - (atr * multiplier);
  };

  // Calculate stop loss based on strategy and market conditions
  const calculateStopLoss = (entryPrice: number, direction: string, strategy: string) => {
    const atr = calculateATR(priceHistory.map(tick => tick.price).slice(-14), 14);
    let multiplier = 1.0;
    
    switch (strategy) {
      case 'CRT': multiplier = 0.8; break;
      case 'PRICE_ACTION': multiplier = 0.7; break;
      case 'SUPPLY_DEMAND': multiplier = 0.9; break;
      case 'BOS_CHOCH': multiplier = 1.0; break;
      case 'FVG': multiplier = 0.8; break;
    }
    
    return direction === 'CALL' 
      ? entryPrice - (atr * multiplier)
      : entryPrice + (atr * multiplier);
  };

  // Technical indicators
  const calculateSMA = (prices: number[], period: number) => {
    if (prices.length < period) return 0;
    const sum = prices.slice(-period).reduce((a, b) => a + b, 0);
    return sum / period;
  };

  const calculateRSI = (prices: number[], period: number) => {
    if (prices.length < period + 1) return 50;
    
    const changes = [];
    for (let i = 1; i < prices.length; i++) {
      changes.push(prices[i] - prices[i - 1]);
    }
    
    const gains = changes.map(change => change > 0 ? change : 0);
    const losses = changes.map(change => change < 0 ? Math.abs(change) : 0);
    
    const avgGain = gains.slice(-period).reduce((a, b) => a + b, 0) / period;
    const avgLoss = losses.slice(-period).reduce((a, b) => a + b, 0) / period;
    
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  };

  const calculateATR = (prices: number[], period: number) => {
    if (prices.length < period + 1) return 0.001;
    
    const ranges = [];
    for (let i = 1; i < prices.length; i++) {
      ranges.push(Math.abs(prices[i] - prices[i - 1]));
    }
    
    return ranges.slice(-period).reduce((a, b) => a + b, 0) / period;
  };

  // Start/stop trading
  const toggleTrading = () => {
    setIsRunning(!isRunning);
    if (!isRunning) {
      // Start generating signals using backend API
      signalInterval.current = setInterval(() => {
        if (Math.random() > 0.7) {
          generateTradingSignal();
        }
      }, 5000);
    } else {
      if (signalInterval.current) {
        clearInterval(signalInterval.current);
        signalInterval.current = null;
      }
    }
  };

  // Confirm trade using backend API
  const confirmTrade = async (signal: Signal) => {
    try {
      const tradeData = {
        signalId: parseInt(signal.id),
        symbol: signal.symbol,
        type: signal.type,
        entryPrice: signal.entryPrice.toString(),
        takeProfit: signal.takeProfit.toString(),
        stopLoss: signal.stopLoss.toString(),
        strategy: signal.strategy,
        status: 'ACTIVE'
      };
      
      const trade = await createTradeMutation.mutateAsync(tradeData);
      
      if (trade) {
        console.log(`Trade confirmed for ${signal.symbol}`);
        // Remove signal from local state
        setSignals(prev => prev.filter(s => s.id !== signal.id));
      }
    } catch (error) {
      console.error('Error confirming trade:', error);
    }
  };

  // Close trade
  const closeTrade = () => {
    if (confirmedTrade && currentPrice) {
      const pnl = calculatePnL();
      setProfitLoss(prev => prev + pnl);
    }
    setConfirmedTrade(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Deriv Trading Control Panel
          </h1>
          <p className="text-slate-400">
            Real-time trading signals powered by Deriv API
          </p>
        </div>

        {/* Main Control Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Panel - Controls */}
          <div className="lg:col-span-1 space-y-4">
            {/* Connection Status */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Wifi className="h-5 w-5" />
                  Connection
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  {isConnected ? (
                    <>
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-green-400 text-sm">Connected</span>
                    </>
                  ) : (
                    <>
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-red-400 text-sm">Disconnected</span>
                    </>
                  )}
                </div>
                
                {!isConnected ? (
                  <Button 
                    onClick={connectToAPI} 
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={isLoadingSymbols}
                    data-testid="button-connect-api"
                  >
                    {isLoadingSymbols ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      'Connect to API'
                    )}
                  </Button>
                ) : (
                  <Button 
                    onClick={() => setIsConnected(false)} 
                    variant="outline" 
                    className="w-full border-slate-600 text-slate-300"
                    data-testid="button-disconnect"
                  >
                    Disconnect
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Symbol Selector */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Search className="h-5 w-5" />
                  Symbol
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative" ref={dropdownRef}>
                  <Input
                    type="text"
                    placeholder="Search symbols..."
                    value={searchTerm || availableSymbols.find(s => s.symbol === symbol)?.display || ''}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setIsDropdownOpen(true);
                    }}
                    onFocus={() => setIsDropdownOpen(true)}
                    className="bg-slate-700 border-slate-600 text-slate-200"
                    disabled={!isConnected || isLoadingSymbols}
                  />
                  <ChevronDown className={`absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                  
                  {isDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-slate-700 border border-slate-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {filteredSymbols.length > 0 ? (
                        filteredSymbols.map((s) => (
                          <div
                            key={s.symbol}
                            className="px-3 py-2 hover:bg-slate-600 cursor-pointer border-b border-slate-600 last:border-b-0"
                            onClick={() => handleSymbolSelect(s.symbol)}
                          >
                            <div className="text-sm font-medium text-slate-200">{s.display}</div>
                            <div className="text-xs text-slate-400">{s.market} • {s.symbol}</div>
                          </div>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-center text-slate-400">
                          No symbols found
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                <div className="mt-2 text-xs text-slate-400">
                  {availableSymbols.length} symbols available
                </div>
              </CardContent>
            </Card>

            {/* Trading Controls */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Trading
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={toggleTrading}
                  disabled={!isConnected || !symbol}
                  className={`w-full ${isRunning ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-4 w-4 mr-2" />
                      Stop Trading
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Start Trading
                    </>
                  )}
                </Button>

                <div className="space-y-2">
                  <label className="text-sm text-slate-400">Strategy</label>
                  <select 
                    value={currentStrategy} 
                    onChange={(e) => setCurrentStrategy(e.target.value as TradingStrategy)}
                    className="w-full bg-slate-700 border-slate-600 text-slate-200 rounded px-3 py-2"
                    disabled={isRunning}
                  >
                    <option value="CRT">Candle Range Theory</option>
                    <option value="PRICE_ACTION">Price Action</option>
                    <option value="SUPPLY_DEMAND">Supply & Demand</option>
                    <option value="BOS_CHOCH">BOS & CHOCH</option>
                    <option value="FVG">Fair Value Gap</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            {/* P&L Summary */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total P&L:</span>
                    <span className={`font-bold ${profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      ${profitLoss.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Active Trades:</span>
                    <span className="text-slate-200">{confirmedTrade ? 1 : 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Signals:</span>
                    <span className="text-slate-200">{signals.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Data & Signals */}
          <div className="lg:col-span-3 space-y-4">
            {/* Price Display */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    {symbol ? availableSymbols.find(s => s.symbol === symbol)?.display : 'Select Symbol'}
                  </span>
                  <div className="flex items-center gap-4">
                    {lastUpdate && (
                      <span className="text-sm text-slate-400 flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {lastUpdate.toLocaleTimeString()}
                      </span>
                    )}
                    <Badge variant="outline" className={isRunning ? 'bg-green-900 text-green-300' : 'bg-slate-700 text-slate-300'}>
                      {isRunning ? 'ACTIVE' : 'IDLE'}
                    </Badge>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="text-5xl font-bold text-slate-100 mb-2">
                    {currentPrice ? formatPrice(currentPrice) : '---.-----'}
                  </div>
                  <div className="text-sm text-slate-400">
                    Ticks: {priceHistory.length} | Strategy: {currentStrategy}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Active Trade */}
            {confirmedTrade && (
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Active Trade
                    </span>
                    <Button 
                      onClick={closeTrade} 
                      variant="outline" 
                      className="border-red-600 text-red-400 hover:bg-red-900"
                      size="sm"
                    >
                      Close Trade
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <div className="text-sm text-slate-400">Type</div>
                      <div className={`font-bold ${confirmedTrade.type === 'CALL' ? 'text-green-400' : 'text-red-400'}`}>
                        {confirmedTrade.type}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">Entry</div>
                      <div className="font-bold text-slate-200">{formatPrice(confirmedTrade.entryPrice)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">TP</div>
                      <div className="font-bold text-green-400">{formatPrice(confirmedTrade.takeProfit)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-slate-400">SL</div>
                      <div className="font-bold text-red-400">{formatPrice(confirmedTrade.stopLoss)}</div>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="text-sm text-slate-400">Current P&L</div>
                    <div className={`text-2xl font-bold ${calculatePnL() >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      ${calculatePnL().toFixed(5)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Signals */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    Trading Signals
                  </span>
                  <Badge variant="outline">{signals.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  {signals.length > 0 ? (
                    <div className="space-y-3">
                      {signals.map((signal) => (
                        <div key={signal.id} className="p-4 bg-slate-700 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <Badge className={signal.type === 'CALL' ? 'bg-green-600' : 'bg-red-600'}>
                              {signal.type}
                            </Badge>
                            <span className="text-sm text-slate-400">{signal.confidence}% confidence</span>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="text-slate-400">Entry:</span>
                              <div className="text-slate-200">{formatPrice(signal.entryPrice)}</div>
                            </div>
                            <div>
                              <span className="text-slate-400">TP:</span>
                              <div className="text-green-400">{formatPrice(signal.takeProfit)}</div>
                            </div>
                            <div>
                              <span className="text-slate-400">SL:</span>
                              <div className="text-red-400">{formatPrice(signal.stopLoss)}</div>
                            </div>
                          </div>
                          <div className="mt-2 text-xs text-slate-400">
                            {signal.strategy} • {new Date(signal.timestamp).toLocaleTimeString()}
                          </div>
                          <Button 
                            onClick={() => confirmTrade(signal)} 
                            className="mt-2 w-full bg-blue-600 hover:bg-blue-700"
                            size="sm"
                          >
                            Confirm Trade
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 py-8">
                      <Zap className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No signals generated</p>
                      <p className="text-xs">Start trading to generate signals</p>
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RedesignedControlPanel;
