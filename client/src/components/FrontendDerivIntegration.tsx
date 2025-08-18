import React, { useState, useEffect } from 'react';
import { derivApiClient } from '@/services/derivApiClient-fixed';

interface Symbol {
  symbol: string;
  display: string;
  market: string;
}

const FrontendDerivIntegration: React.FC = () => {
  const [symbols, setSymbols] = useState<Symbol[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceHistory, setPriceHistory] = useState<any[]>([]);

  // Connect to Deriv API and fetch symbols
  useEffect(() => {
    const initializeConnection = async () => {
      try {
        setIsLoading(true);
        
        // Connect to Deriv API
        await derivApiClient.connect();
        setIsConnected(true);
        
        // Fetch active symbols
        const response = await derivApiClient.getActiveSymbols();
        
        const formattedSymbols = response.active_symbols.map((symbol: any) => ({
          symbol: symbol.symbol,
          display: symbol.display_name,
          market: symbol.market_display_name || symbol.market
        }));
        
        setSymbols(formattedSymbols);
        
      } catch (err) {
        console.error('Error connecting to Deriv API:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeConnection();

    // Cleanup on unmount
    return () => {
      derivApiClient.disconnect();
    };
  }, []);

  // Filter symbols based on search term
  const filteredSymbols = symbols.filter(symbol =>
    symbol.display.toLowerCase().includes(searchTerm.toLowerCase()) ||
    symbol.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSymbolSelect = async (symbol: string) => {
    setSelectedSymbol(symbol);
    
    try {
      // Fetch tick data for the selected symbol
      const tickData = await derivApiClient.getTicksHistory(symbol, 10);
      setPriceHistory(tickData.history?.prices || []);
      
      // Subscribe to live ticks (would need proper implementation)
      console.log(`Selected symbol: ${symbol}`);
      
    } catch (error) {
      console.error('Error fetching symbol data:', error);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8">
          Deriv API Frontend Integration
        </h1>
        
        {/* Connection Status */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Connection Status</h2>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <>
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-green-600 font-medium">Connected to Deriv API</span>
              </>
            ) : (
              <>
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-red-600 font-medium">Not connected</span>
              </>
            )}
          </div>
        </div>

        {/* Symbol Selector */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Select Symbol from Deriv API</h2>
          
          {isLoading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading symbols from Deriv API...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search symbols from Deriv API..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {searchTerm && (
                <div className="border border-gray-300 rounded-lg max-h-60 overflow-y-auto">
                  {filteredSymbols.length > 0 ? (
                    filteredSymbols.map((symbol) => (
                      <div
                        key={symbol.symbol}
                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b last:border-b-0"
                        onClick={() => handleSymbolSelect(symbol.symbol)}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{symbol.display}</span>
                          <span className="text-sm text-gray-500">{symbol.market}</span>
                        </div>
                        <div className="text-xs text-gray-400">{symbol.symbol}</div>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-center text-gray-500">
                      No symbols found
                    </div>
                  )}
                </div>
              )}

              <div className="text-sm text-gray-600">
                <p>Total symbols available: {symbols.length}</p>
                <p>All symbols are retrieved directly from Deriv API</p>
              </div>
            </div>
          )}
        </div>

        {/* Selected Symbol Info */}
        {selectedSymbol && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">
              Selected: {selectedSymbol}
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium mb-2">Recent Price Data:</h3>
                <div className="text-sm">
                  {priceHistory.length > 0 ? (
                    <div className="space-y-1">
                      {priceHistory.slice(-5).map((price, index) => (
                        <div key={index} className="flex justify-between">
                          <span>Price {index + 1}:</span>
                          <span>${price}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No price data available</p>
                  )}
                </div>
              </div>
              
              <div>
                <h3 className="font-medium mb-2">Symbol Details:</h3>
                <div className="text-sm space-y-1">
                  {symbols.find(s => s.symbol === selectedSymbol) && (
                    <>
                      <div className="flex justify-between">
                        <span>Display Name:</span>
                        <span>{symbols.find(s => s.symbol === selectedSymbol)?.display}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Market:</span>
                        <span>{symbols.find(s => s.symbol === selectedSymbol)?.market}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Symbol:</span>
                        <span>{selectedSymbol}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Symbol List */}
        {!selectedSymbol && symbols.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">
              Available Symbols from Deriv API ({symbols.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {symbols.slice(0, 12).map((symbol) => (
                <div
                  key={symbol.symbol}
                  className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleSymbolSelect(symbol.symbol)}
                >
                  <div className="font-medium">{symbol.display}</div>
                  <div className="text-sm text-gray-500">{symbol.market}</div>
                  <div className="text-xs text-gray-400">{symbol.symbol}</div>
                </div>
              ))}
            </div>
            {symbols.length > 12 && (
              <p className="text-center text-gray-500 mt-4">
                ... and {symbols.length - 12} more symbols
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FrontendDerivIntegration;
