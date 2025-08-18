import React, { useState, useEffect } from 'react';
import { derivSymbolService, DerivSymbol } from '../lib/services/DerivSymbolService';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Search, TrendingUp, Clock, Zap } from 'lucide-react';

interface DerivSymbolSelectorProps {
  onSymbolSelect: (symbol: DerivSymbol) => void;
  selectedSymbol?: DerivSymbol;
}

export const DerivSymbolSelector: React.FC<DerivSymbolSelectorProps> = ({
  onSymbolSelect,
  selectedSymbol
}) => {
  const [symbols, setSymbols] = useState<DerivSymbol[]>([]);
  const [symbolGroups, setSymbolGroups] = useState<ReturnType<typeof derivSymbolService.getSymbolGroups>>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    loadSymbols();
  }, []);

  const loadSymbols = async () => {
    try {
      await derivSymbolService.initialize();
      setSymbols(derivSymbolService.getAllSymbols());
      setSymbolGroups(derivSymbolService.getSymbolGroups());
    } catch (error) {
      console.error('Error loading symbols:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSymbols = () => {
    let filtered = symbols;

    switch (activeTab) {
      case 'scalping':
        filtered = derivSymbolService.getScalpingSymbols();
        break;
      case 'day':
        filtered = derivSymbolService.getDayTradingSymbols();
        break;
      case 'swing':
        filtered = derivSymbolService.getSwingTradingSymbols();
        break;
      case 'popular':
        filtered = derivSymbolService.getPopularSymbols();
        break;
      default:
        filtered = symbols;
    }

    if (searchQuery) {
      filtered = derivSymbolService.searchSymbols(searchQuery);
    }

    return filtered;
  };

  const groupedSymbols = () => {
    if (searchQuery || activeTab !== 'all') {
      return [{ name: 'Results', symbols: filteredSymbols() }];
    }
    return symbolGroups;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Select Trading Symbol</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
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
            <TabsList className="grid grid-cols-5">
              <TabsTrigger value="all">All</TabsTrigger>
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
              <TabsTrigger value="popular">Popular</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              {groupedSymbols().map((group) => (
                <div key={group.name}>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">{group.name}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {group.symbols.map((symbol) => (
                      <Button
                        key={symbol.symbol}
                        variant={selectedSymbol?.symbol === symbol.symbol ? "default" : "outline"}
                        size="sm"
                        onClick={() => onSymbolSelect(symbol)}
                        className="justify-start text-left"
                      >
                        <div>
                          <div className="font-medium">{symbol.display_name}</div>
                          <div className="text-xs text-muted-foreground">{symbol.symbol}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="scalping" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <Button
                    key={symbol.symbol}
                    variant={selectedSymbol?.symbol === symbol.symbol ? "default" : "outline"}
                    size="sm"
                    onClick={() => onSymbolSelect(symbol)}
                    className="justify-start text-left"
                  >
                    <div>
                      <div className="font-medium">{symbol.display_name}</div>
                      <div className="text-xs text-muted-foreground">{symbol.symbol}</div>
                    </div>
                  </Button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="day" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <Button
                    key={symbol.symbol}
                    variant={selectedSymbol?.symbol === symbol.symbol ? "default" : "outline"}
                    size="sm"
                    onClick={() => onSymbolSelect(symbol)}
                    className="justify-start text-left"
                  >
                    <div>
                      <div className="font-medium">{symbol.display_name}</div>
                      <div className="text-xs text-muted-foreground">{symbol.symbol}</div>
                    </div>
                  </Button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="swing" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <Button
                    key={symbol.symbol}
                    variant={selectedSymbol?.symbol === symbol.symbol ? "default" : "outline"}
                    size="sm"
                    onClick={() => onSymbolSelect(symbol)}
                    className="justify-start text-left"
                  >
                    <div>
                      <div className="font-medium">{symbol.display_name}</div>
                      <div className="text-xs text-muted-foreground">{symbol.symbol}</div>
                    </div>
                  </Button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="popular" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredSymbols().map((symbol) => (
                  <Button
                    key={symbol.symbol}
                    variant={selectedSymbol?.symbol === symbol.symbol ? "default" : "outline"}
                    size="sm"
                    onClick={() => onSymbolSelect(symbol)}
                    className="justify-start text-left"
                  >
                    <div>
                      <div className="font-medium">{symbol.display_name}</div>
                      <div className="text-xs text-muted-foreground">{symbol.symbol}</div>
                    </div>
                  </Button>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          {selectedSymbol && (
            <div className="mt-4 p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">Selected Symbol</h4>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Name:</span>
                  <span className="font-medium">{selectedSymbol.display_name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Symbol:</span>
                  <Badge variant="outline">{selectedSymbol.symbol}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Market:</span>
                  <span className="text-sm">{selectedSymbol.market_display_name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pip:</span>
                  <span className="text-sm">{selectedSymbol.pip}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
