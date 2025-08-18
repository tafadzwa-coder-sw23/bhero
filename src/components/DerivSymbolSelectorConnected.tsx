import React, { useState, useEffect, useCallback } from 'react';
import { derivSymbolServiceFrontend, FrontendSymbol, SymbolCategory } from '../lib/services/DerivSymbolServiceFrontend';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Search, TrendingUp, Clock, Zap, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

interface DerivSymbolSelectorConnectedProps {
  onSymbolSelect: (symbol: FrontendSymbol) => void;
  selectedSymbol?: FrontendSymbol;
  className?: string;
}

export const DerivSymbolSelectorConnected: React.FC<DerivSymbolSelectorConnectedProps> = ({
  onSymbolSelect,
  selectedSymbol,
  className
}) => {
  const [symbols, setSymbols] = useState<FrontendSymbol[]>([]);
  const [categories, setCategories] = useState<SymbolCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [error, setError] = useState<string | null>(null);

  // Load symbols on component mount
  useEffect(() => {
    loadSymbols();
    
    // Subscribe to symbol updates
    const unsubscribe = derivSymbolServiceFrontend.subscribe(setSymbols);
    
    return () => {
      unsubscribe();
    };
  }, []);

  // Load categories when symbols change
  useEffect(() => {
    if (symbols.length > 0) {
      setCategories(derivSymbolServiceFrontend.getCategories());
      setLoading(false);
    }
  }, [symbols]);

  const loadSymbols = async () => {
    try {
      setLoading(true);
      setError(null);
      
      await derivSymbolServiceFrontend.connect();
      setConnected(true);
      
      // Initial load
      const initialSymbols = derivSymbolServiceFrontend.getAllSymbols();
      setSymbols(initialSymbols);
      
    } catch (error) {
      console.error('Error loading symbols:', error);
      setError('Failed to connect to Deriv API. Using fallback data.');
      setConnected(false);
      
      // Use fallback symbols
      const fallbackSymbols = derivSymbolServiceFrontend.getAllSymbols();
      setSymbols(fallbackSymbols);
    } finally {
      setLoading(false);
    }
  };

  const handleReconnect = async () => {
    setError(null);
    setLoading(true);
    await loadSymbols();
  };

  const filteredSymbols = useCallback(() => {
    let filtered = symbols;

    switch (activeTab) {
      case 'scalping':
        filtered = derivSymbolServiceFrontend.getScalpingSymbols();
        break;
      case 'day':
        filtered = derivSymbolServiceFrontend.getDayTradingSymbols();
        break;
      case 'swing':
        filtered = derivSymbolServiceFrontend.getSwingTradingSymbols();
        break;
      case 'popular':
        filtered = derivSymbolServiceFrontend.getPopularSymbols();
        break;
      case 'categories':
        // Show all symbols when in categories view
        filtered = symbols;
        break;
      default:
        filtered = symbols;
    }

    if (searchQuery) {
      filtered = derivSymbolServiceFrontend.searchSymbols(searchQuery);
    }

    return filtered;
  }, [symbols, activeTab, searchQuery]);

  const groupedSymbols = useCallback(() => {
    if (searchQuery || activeTab !== 'categories') {
      return [{ name: 'Results', symbols: filteredSymbols() }];
    }
    return categories;
  }, [categories, filteredSymbols, searchQuery, activeTab]);

  const ConnectionStatus = () => (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center space-x-2">
        {connected ? (
          <>
            <Wifi className="h-4 w-4 text-green-500" />
            <span className="text-sm text-green-600">Connected to Deriv API</span>
          </>
        ) : (
          <>
            <WifiOff className="h-4 w-4 text-red-500" />
            <span className="text-sm text-red-600">Using offline data</span>
          </>
        )}
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleReconnect}
        disabled={loading}
        className="h-8"
      >
        <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
        Refresh
      </Button>
    </div>
  );

  const SymbolCard = ({ symbol }: { symbol: FrontendSymbol }) => (
    <Button
      key={symbol.symbol}
      variant={selectedSymbol?.symbol === symbol.symbol ? "default" : "outline"}
      size="sm"
      onClick={() => onSymbolSelect(symbol)}
      className="justify-start text-left w-full h-auto py-3 px-3"
    >
      <div className="w-full">
        <div className="font-medium text-sm">{symbol.display_name}</div>
        <div className="text-xs text-muted-foreground">{symbol.symbol}</div>
        <div className="flex gap-1 mt-1">
          {symbol.isPopular && <Badge variant="secondary" className="text-xs">Popular</Badge>}
          {symbol.isScalping && <Badge variant="outline" className="text-xs">Scalping</Badge>}
          {symbol.isDayTrading && <Badge variant="outline" className="text-xs">Day</Badge>}
          {symbol.isSwingTrading && <Badge variant="outline" className="text-xs">Swing</Badge>}
        </div>
      </div>
    </Button>
  );

  const LoadingSkeleton = () => (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full" />
      <div className="grid grid-cols-3 gap-2">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  );

  if (loading && symbols.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Select Trading Symbol</CardTitle>
        </CardHeader>
        <CardContent>
          <LoadingSkeleton />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Select Trading Symbol</span>
          <Badge variant="outline" className="text-sm">
            {symbols.length} symbols
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <ConnectionStatus />
          
          {error && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-sm text-yellow-800">{error}</p>
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search symbols..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-6">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="popular">
                <TrendingUp className="h-4 w-4 mr-1" />
                Popular
              </TabsTrigger>
              <TabsTrigger value="scalping">
                <Zap className="h-4 w-4 mr-1" />
                Scalping
              </TabsTrigger>
              <TabsTrigger value="day">
                <Clock className="h-4 w-4 mr-1" />
                Day
              </TabsTrigger>
              <TabsTrigger value="swing">
                <TrendingUp className="h-4 w-4 mr-1" />
                Swing
              </TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <SymbolCard key={symbol.symbol} symbol={symbol} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="popular" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <SymbolCard key={symbol.symbol} symbol={symbol} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="scalping" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <SymbolCard key={symbol.symbol} symbol={symbol} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="day" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <SymbolCard key={symbol.symbol} symbol={symbol} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="swing" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <SymbolCard key={symbol.symbol} symbol={symbol} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="categories" className="space-y-4">
              {groupedSymbols().map((group) => (
                <div key={group.name}>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                    {group.name} ({group.symbols.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {group.symbols.map((symbol) => (
                      <SymbolCard key={symbol.symbol} symbol={symbol} />
                    ))}
                  </div>
                </div>
              ))}
            </TabsContent>
          </Tabs>

          {selectedSymbol && (
            <div className="mt-4 p-4 border rounded-lg bg-muted/50">
              <h4 className="font-semibold mb-2">Selected Symbol</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Name:</span>
                  <span className="font-medium">{selectedSymbol.display_name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Symbol:</span>
                  <Badge variant="outline">{selectedSymbol.symbol}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Category:</span>
                  <Badge variant="secondary">{selectedSymbol.category}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Market:</span>
                  <span className="text-sm">{selectedSymbol.market_display_name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pip:</span>
                  <span className="text-sm">{selectedSymbol.pip}</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <Badge variant={selectedSymbol.is_trading_suspended ? "destructive" : "default"}>
                    {selectedSymbol.is_trading_suspended ? 'Suspended' : 'Active'}
                  </Badge>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
