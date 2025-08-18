import React, { useState } from 'react';
import { DerivSymbolSelectorConnected } from './DerivSymbolSelectorConnected';
import { FrontendSymbol } from '../lib/services/DerivSymbolServiceFrontend';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { RefreshCw } from 'lucide-react';

export const DerivFrontendDemo: React.FC = () => {
  const [selectedSymbol, setSelectedSymbol] = useState<FrontendSymbol | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSymbolSelect = (symbol: FrontendSymbol) => {
    setSelectedSymbol(symbol);
    console.log('Selected symbol:', symbol);
  };

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    setSelectedSymbol(null);
  };

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Deriv Symbol Selector Demo</h1>
        <p className="text-muted-foreground">
          Connected to live Deriv API with real-time symbol data
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Symbol Selector */}
        <div className="lg:col-span-2">
          <DerivSymbolSelectorConnected
            key={refreshKey}
            onSymbolSelect={handleSymbolSelect}
            selectedSymbol={selectedSymbol}
          />
        </div>

        {/* Selected Symbol Details */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Symbol Details</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRefresh}
                  className="h-8 w-8 p-0"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedSymbol ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg">{selectedSymbol.display_name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedSymbol.symbol}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Category:</span>
                      <Badge variant="secondary">{selectedSymbol.category}</Badge>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Market:</span>
                      <span className="text-sm">{selectedSymbol.market_display_name}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Pip Value:</span>
                      <span className="text-sm">{selectedSymbol.pip}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Status:</span>
                      <Badge variant={selectedSymbol.is_trading_suspended ? "destructive" : "default"}>
                        {selectedSymbol.is_trading_suspended ? 'Suspended' : 'Active'}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Trading Strategies</h4>
                    <div className="flex flex-wrap gap-1">
                      {selectedSymbol.isPopular && <Badge variant="outline">Popular</Badge>}
                      {selectedSymbol.isScalping && <Badge variant="outline">Scalping</Badge>}
                      {selectedSymbol.isDayTrading && <Badge variant="outline">Day Trading</Badge>}
                      {selectedSymbol.isSwingTrading && <Badge variant="outline">Swing Trading</Badge>}
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <Button 
                      className="w-full"
                      onClick={() => {
                        // Example: Start trading with this symbol
                        alert(`Starting trading with ${selectedSymbol.display_name}`);
                      }}
                    >
                      Start Trading
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Select a symbol to see details</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-lg">Market Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Total Symbols:</span>
                  <span className="font-medium">88</span>
                </div>
                <div className="flex justify-between">
                  <span>Active Markets:</span>
                  <span className="font-medium">5</span>
                </div>
                <div className="flex justify-between">
                  <span>Popular Symbols:</span>
                  <span className="font-medium">10</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Usage Instructions */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>How to Use</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>1. <strong>Live Connection:</strong> The selector connects directly to Deriv's WebSocket API for real-time data</p>
            <p>2. <strong>Categories:</strong> Browse symbols by trading strategy (Scalping, Day Trading, Swing Trading)</p>
            <p>3. <strong>Search:</strong> Use the search bar to find specific symbols quickly</p>
            <p>4. <strong>Refresh:</strong> Click the refresh button to reload the latest symbol data</p>
            <p>5. <strong>Offline Mode:</strong> Works even without internet using cached fallback data</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DerivFrontendDemo;
