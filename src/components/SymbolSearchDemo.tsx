import React, { useState } from 'react';
import EnhancedSymbolSelector from './EnhancedSymbolSelector';

const SymbolSearchDemo: React.FC = () => {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('');
  const [showDemo, setShowDemo] = useState(false);

  const handleSymbolSelect = (symbol: string) => {
    setSelectedSymbol(symbol);
    console.log('Selected symbol:', symbol);
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-4">Symbol Search Demo</h2>
      
      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">
          Search and Select Symbol:
        </label>
        <EnhancedSymbolSelector 
          onSelect={handleSymbolSelect}
          placeholder="Type to search symbols..."
        />
      </div>

      {selectedSymbol && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm font-medium text-blue-800">
            Selected Symbol: <span className="font-bold">{selectedSymbol}</span>
          </p>
        </div>
      )}

      <div className="mt-6 text-sm text-gray-600">
        <h3 className="font-medium mb-2">Features:</h3>
        <ul className="list-disc list-inside space-y-1">
          <li>Real-time search filtering</li>
          <li>Dropdown with symbol details</li>
          <li>Market categorization</li>
          <li>Loading and error states</li>
          <li>Click-outside to close</li>
        </ul>
      </div>
    </div>
  );
};

export default SymbolSearchDemo;
