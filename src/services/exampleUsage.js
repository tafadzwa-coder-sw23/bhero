import { derivApiClient } from './derivApiClient';

// Connect and get active symbols
derivApiClient.connect().then(() => {
  derivApiClient.getActiveSymbols().then(symbols => {
    console.log('Active Symbols:', symbols);
  });

  derivApiClient.subscribeToTicks('R_100', data => {
    console.log('Tick:', data);
  });
}).catch(error => {
  console.error('Deriv connection failed:', error);
});