const https = require('https');
const WebSocket = require('ws');

async function testDerivSymbolsHTTP() {
  console.log('🔄 Testing Deriv Symbol Retrieval via HTTP...\n');
  
  try {
    // Use the correct Deriv API endpoint
    const postData = JSON.stringify({
      active_symbols: 'brief',
      product_type: 'basic'
    });

    const options = {
      hostname: 'api.deriv.com',
      port: 443,
      path: '/websockets/v3?app_id=80727',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      console.log('Status:', res.statusCode);
      console.log('Headers:', res.headers);
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          
          if (response.error) {
            console.error('❌ Error fetching symbols:', response.error);
            return;
          }
          
          if (!response.active_symbols) {
            console.error('❌ Invalid response format:', response);
            return;
          }
          
          const symbols = response.active_symbols || [];
          console.log(`✅ Found ${symbols.length} total symbols via HTTP`);
          
          // Save to file
          const fs = require('fs');
          fs.writeFileSync('deriv-symbols-http.json', JSON.stringify(symbols, null, 2));
          console.log('💾 Symbols saved to deriv-symbols-http.json');
          
        } catch (error) {
          console.error('❌ Error parsing response:', error);
          console.error('Response data:', data.substring(0, 500));
        }
      });
    });
    
    req.on('error', (error) => {
      console.error('❌ HTTP request failed:', error);
    });
    
    req.write(postData);
    req.end();
    
  } catch (error) {
    console.error('❌ HTTP test failed:', error.message);
  }
}

async function testDerivSymbolsWebSocket() {
  console.log('🔄 Testing Deriv Symbol Retrieval via WebSocket...\n');
  
  try {
    const ws = new WebSocket('wss://ws.derivws.com/websockets/v3?app_id=80727');
    
    ws.on('open', function open() {
      console.log('✅ Connected to Deriv WebSocket');
      
      // Send request for active symbols
      const request = {
        active_symbols: 'brief',
        product_type: 'basic',
        req_id: 1
      };
      
      ws.send(JSON.stringify(request));
    });
    
    ws.on('message', function message(data) {
      try {
        const response = JSON.parse(data);
        
        if (response.error) {
          console.error('❌ Error:', response.error);
          ws.close();
          return;
        }
        
        if (response.active_symbols) {
          const symbols = response.active_symbols;
          console.log(`✅ Found ${symbols.length} symbols via WebSocket`);
          
          // Categorize symbols
          const symbolCategories = {
            volatility: {
              name: 'Volatility Indices',
              symbols: ['R_10', 'R_25', 'R_50', 'R_75', 'R_100', 'RDBEAR', 'RDBULL']
            },
            crash_boom: {
              name: 'Crash/Boom Indices',
              symbols: ['CRASH300', 'CRASH500', 'CRASH1000', 'BOOM300', 'BOOM500', 'BOOM1000']
            },
            forex_major: {
              name: 'Forex Major Pairs',
              symbols: ['frxAUDJPY', 'frxAUDUSD', 'frxEURCAD', 'frxEURCHF', 'frxEURGBP', 'frxEURJPY', 'frxEURUSD', 'frxGBPJPY', 'frxGBPUSD', 'frxUSDCAD', 'frxUSDCHF', 'frxUSDJPY']
            },
            commodities: {
              name: 'Commodities',
              symbols: ['XAUUSD', 'XAGUSD', 'USDOIL']
            },
            crypto: {
              name: 'Cryptocurrencies',
              symbols: ['cryBTCUSD', 'cryETHUSD']
            }
          };

          console.log('\n📈 Symbol Distribution by Category:');
          Object.entries(symbolCategories).forEach(([key, category]) => {
            const foundSymbols = symbols.filter(symbol => 
              category.symbols.includes(symbol.symbol)
            );
            console.log(`  ${category.name}: ${foundSymbols.length}/${category.symbols.length} symbols found`);
            
            if (foundSymbols.length > 0) {
              foundSymbols.slice(0, 3).forEach(symbol => {
                console.log(`    - ${symbol.symbol}: ${symbol.display_name}`);
              });
            }
          });

          // Save comprehensive data
          const fs = require('fs');
          const comprehensiveData = {
            total: symbols.length,
            timestamp: new Date().toISOString(),
            categories: {},
            symbols: symbols.map(s => ({
              symbol: s.symbol,
              display_name: s.display_name,
              market: s.market,
              market_display_name: s.market_display_name,
              symbol_type: s.symbol_type,
              pip: s.pip,
              is_trading_suspended: s.is_trading_suspended,
              submarket: s.submarket,
              submarket_display_name: s.submarket_display_name
            }))
          };

          // Populate categories
          Object.entries(symbolCategories).forEach(([key, category]) => {
            const foundSymbols = symbols.filter(symbol => 
              category.symbols.includes(symbol.symbol)
            );
            comprehensiveData.categories[key] = {
              name: category.name,
              count: foundSymbols.length,
              symbols: foundSymbols.map(s => ({
                symbol: s.symbol,
                display_name: s.display_name
              }))
            };
          });

          fs.writeFileSync('deriv-symbols-comprehensive.json', JSON.stringify(comprehensiveData, null, 2));
          console.log('\n💾 Comprehensive symbol data saved to deriv-symbols-comprehensive.json');
          
          ws.close();
        }
        
      } catch (error) {
        console.error('❌ Error parsing WebSocket message:', error);
      }
    });
    
    ws.on('error', function(error) {
      console.error('❌ WebSocket error:', error);
    });
    
    ws.on('close', function close() {
      console.log('🔌 WebSocket connection closed');
    });
    
  } catch (error) {
    console.error('❌ WebSocket test failed:', error.message);
  }
}

// Simple HTTP test with correct endpoint
async function testDerivSymbolsSimple() {
  console.log('🔄 Testing Deriv Symbol Retrieval with Simple HTTP...\n');
  
  try {
    // Use fetch-like approach with correct endpoint
    const fetch = require('https');
    
    const options = {
      hostname: 'api.deriv.com',
      path: '/websockets/v3?app_id=80727',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const postData = JSON.stringify({
      active_symbols: 'brief',
      product_type: 'basic'
    });

    const req = fetch.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          
          if (response.error) {
            console.error('❌ API Error:', response.error);
            return;
          }
          
          if (response.active_symbols) {
            console.log(`✅ Successfully retrieved ${response.active_symbols.length} symbols`);
            
            // Show first few symbols
            response.active_symbols.slice(0, 5).forEach(symbol => {
              console.log(`  ${symbol.symbol}: ${symbol.display_name}`);
            });
            
            // Save to file
            const fs = require('fs');
            fs.writeFileSync('deriv-symbols-simple.json', JSON.stringify(response.active_symbols, null, 2));
            console.log('💾 Symbols saved to deriv-symbols-simple.json');
          }
          
        } catch (error) {
          console.error('❌ JSON Parse Error:', error);
          console.error('Raw response:', data.substring(0, 300));
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Request Error:', error);
    });

    req.write(postData);
    req.end();
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the tests
if (require.main === module) {
  // Use WebSocket approach as it's more reliable for Deriv API
  console.log('Starting Deriv Symbol Retrieval Test...\n');
  
  // Check if ws is available
  try {
    require.resolve('ws');
    testDerivSymbolsWebSocket();
  } catch (e) {
    console.log('WS module not found, using HTTP approach...');
    testDerivSymbolsSimple();
  }
}

module.exports = { 
  testDerivSymbolsHTTP, 
  testDerivSymbolsWebSocket, 
  testDerivSymbolsSimple 
};
