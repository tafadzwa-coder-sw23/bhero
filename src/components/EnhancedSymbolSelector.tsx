import React, { useState, useEffect, useRef } from 'react';
import { derivApiClient } from '@/services/derivApiClient-fixed';
import { Search, ChevronDown } from 'lucide-react';

interface Symbol {
  symbol: string;
  display: string;
  market: string;
}

interface EnhancedSymbolSelectorProps {
  onSelect: (symbol: string) => void;
  placeholder?: string;
}

const EnhancedSymbolSelector: React.FC<EnhancedSymbolSelectorProps> = ({ 
  onSelect, 
  placeholder = "Search symbols..." 
}) => {
  const [symbols, setSymbols] = useState<Symbol[]>([]);
  const [filteredSymbols, setFilteredSymbols] = useState<Symbol[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch symbols from Deriv API
  useEffect(() => {
    const fetchSymbols = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Ensure client is connected
        if (!derivApiClient.isReady()) {
          await derivApiClient.connect();
        }
        
        const res = await derivApiClient.getActiveSymbols();
        const availableSymbols = res.active_symbols.map(s => ({
          symbol: s.symbol,
          display: s.display_name,
          market: s.market_display_name || s.market
        }));
        
        setSymbols(availableSymbols);
        setFilteredSymbols(availableSymbols);
      } catch (err) {
        console.error('Error fetching symbols:', err);
        setError('Failed to load symbols. Please check your connection.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSymbols();
  }, []);

  // Filter symbols based on search term
  useEffect(() => {
    if (searchTerm) {
      const filtered = symbols.filter(symbol => 
        symbol.display.toLowerCase().includes(searchTerm.toLowerCase()) ||
        symbol.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
        symbol.market.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredSymbols(filtered);
    } else {
      setFilteredSymbols(symbols);
    }
  }, [searchTerm, symbols]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSymbolSelect = (symbol: Symbol) => {
    setSelectedSymbol(symbol.symbol);
    setSearchTerm(symbol.display);
    setIsOpen(false);
    onSelect(symbol.symbol);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setIsOpen(true);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={handleSearchChange}
          onFocus={handleInputFocus}
          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <ChevronDown 
          className={`absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {isLoading && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
          <div className="p-4 text-center text-gray-500">
            Loading symbols...
          </div>
        </div>
      )}

      {error && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
          <div className="p-4 text-center text-red-500">
            {error}
          </div>
        </div>
      )}

      {isOpen && !isLoading && !error && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {filteredSymbols.length > 0 ? (
            filteredSymbols.map((symbol) => (
              <div
                key={symbol.symbol}
                className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                onClick={() => handleSymbolSelect(symbol)}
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
    </div>
  );
};

export default EnhancedSymbolSelector;
