import React, { useState, useEffect } from 'react';
import { derivApiClient } from '@/services/derivApiClient';

const SymbolSelector = ({ onSelect }) => {
  const [symbols, setSymbols] = useState([]);
  const [selected, setSelected] = useState('');

  // Fetch symbols from Deriv
  useEffect(() => {
    derivApiClient.getActiveSymbols().then(res => {
      const availableSymbols = res.active_symbols.map(s => ({
        symbol: s.symbol,
        display: s.display_name,
        market: s.market // financial/synthetic
      }));
      setSymbols(availableSymbols);
    });
  }, []);

  const handleChange = (e) => {
    setSelected(e.target.value);
    if (onSelect) onSelect(e.target.value);
  };

  return (
    <div>
      <label htmlFor="symbol-select">Select Symbol:</label>
      <select id="symbol-select" value={selected} onChange={handleChange}>
        <option value="">--Choose a symbol--</option>
        {symbols.map(s => (
          <option key={s.symbol} value={s.symbol}>
            {s.display} ({s.market})
          </option>
        ))}
      </select>
    </div>
  );
};

export default SymbolSelector;