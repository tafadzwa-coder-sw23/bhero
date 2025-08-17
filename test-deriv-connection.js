// Test script for Deriv API connection - Fixed version
import { DerivAPIClient } from './src/services/derivApiClient-fixed.js';

async function testConnection() {
  console.log('Testing Deriv API connection...');
  
  const client = new DerivAPIClient();
  
  try {
    console.log('Connecting...');
    await client.connect();
    console.log('✅ Connected successfully');
    
    console.log('Getting active symbols...');
    const symbols = await client.getActiveSymbols();
    console.log(`✅ Retrieved ${symbols.active_symbols?.length || 0} symbols`);
    
    console.log('Getting ticks for first symbol...');
    if (symbols.active_symbols && symbols.active_symbols.length > 0) {
      const firstSymbol = symbols.active_symbols[0].symbol;
      const ticks = await client.getTicksHistory(firstSymbol, 10);
      console.log(`✅ Retrieved ${ticks.history?.prices?.length || 0} ticks for ${firstSymbol}`);
    }
    
    console.log('✅ All tests passed!');
    client.disconnect();
    
  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
    client.disconnect();
  }
}

// Run the test
testConnection();
