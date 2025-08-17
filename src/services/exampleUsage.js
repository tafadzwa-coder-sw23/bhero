import { derivApiClient } from './derivApiClient';

// Connect and get active symbols
derivApiClient.connect().then(() => {
  derivApiClient.getActiveSymbols().then(symbols => {
    console.log('Active Symbols:', symbols);
  });

  // Example: Subscribe to ticks for a symbol (replace with actual symbol)
  derivApiClient.subscribeToTicks('R_50', data => {
    console.log('Tick:', data);
  });
}).catch(error => {
  console.error('Deriv connection failed:', error);
});
