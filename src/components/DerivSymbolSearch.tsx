import React, { useState, useEffect } from 'react';
import { derivApiClient } from '@/services/derivApiClient-fixed';

interface Symbol {
  symbol: string;
  display: string;
  market: string;
}

const DerivSymbolSearch: React.FC = () => {
  const [symbols, setSymbols] = useState<Symbol[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  // Connect to Deriv API and fetch symbols
  useEffect(() => {
    const initializeConnection = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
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
        setError('Failed to connect to Deriv API. Please check your connection.');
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

  const filteredSymbols = symbols.filter(symbol =>
    symbol.display.toLowerCase().includes(searchTerm.toLowerCase()) ||
    symbol.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSymbolSelect = (symbol: string) => {
    setSelectedSymbol(symbol);
    const selected = symbols.find(s => s.symbol === symbol);
    if (selected) {
      setSearchTerm(selected.display);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  return (
    <div className="w-full max-w-md mx-auto p-4">
      <div className="mb-4">
        <h2 className="text-xl font-bold mb-2">Deriv Symbol Search</h2>
        <div className="text-sm text-gray-600">
          {isConnected ? (
            <span className="text-green-600">✅ Connected to Deriv API</span>
          ) : (
            <span className="text-red-600">❌ Not connected</span>
          )}
        </div>
      </div>

      <div className="relative">
        <input
          type="text"
          placeholder={isLoading ? "Loading symbols..." : "Search symbols..."}
          value={searchTerm}
          onChange={handleSearchChange}
          disabled={isLoading}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-2 text-red-600 text-sm">
          {error}
        </div>
      )}

      {searchTerm && !isLoading && (
        <div className="mt-2 border border-gray-300 rounded-lg max-h-60 overflow-y-auto">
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

      {selectedSymbol && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm font-medium">
            Selected: <span className="font-bold">{selectedSymbol}</span>
          </p>
        </div>
      )}
    </div>
  );
};

export default DerivSymbolSearch;
