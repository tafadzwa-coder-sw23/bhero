const { DerivAPIClient } = require('./src/server/derivApiService.js');

async function testComprehensiveSymbolRetrieval() {
  console.log('🔄 Testing Comprehensive Deriv Symbol Retrieval...\n');
  
  const apiClient = new DerivAPIClient();
  
  try {
    // Test 1: Fetch all symbols from Deriv API
    console.log('📊 Fetching all symbols from Deriv API...');
    const response = await apiClient.sendRequest({
      active_symbols: 'brief',
      product_type: 'basic'
    });
    
    if (response.error) {
      console.error('❌ Error fetching symbols:', response.error);
      return;
    }
    
    const symbols = response.active_symbols || [];
    console.log(`✅ Found ${symbols.length} total symbols\n`);
    
    // Test 2: Categorize symbols based on your provided list
    const symbolCategories = {
      volatility: {
        name: 'Volatility Indices',
        symbols: ['R_10', 'R_10S', 'R_25', 'R_25S', 'R_50', 'R_50S', 'R_75', 'R_75S', 'R_100', 'R_100S', 'RDBEAR', 'RDBULL']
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

    // Test 3: Analyze symbol distribution
    console.log('📈 Symbol Distribution by Category:');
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

    // Test 4: Show market distribution
    const marketStats = {};
    symbols.forEach(symbol => {
      const market = symbol.market_display_name || symbol.market;
      marketStats[market] = (marketStats[market] || 0) + 1;
    });

    console.log('\n🏢 Market Distribution:');
    Object.entries(marketStats)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .forEach(([market, count]) => {
        console.log(`  ${market}: ${count} symbols`);
      });

    // Test 5: Show popular symbols
    console.log('\n⭐ Popular Symbols:');
    const popularSymbols = symbols.filter(symbol => 
      ['R_100', 'EURUSD', 'XAUUSD', 'BTCUSD', 'CRASH1000', 'BOOM1000'].some(popular => 
        symbol.symbol.includes(popular) || symbol.display_name.includes(popular)
      )
    ).slice(0, 10);

    popularSymbols.forEach(symbol => {
      console.log(`  ${symbol.symbol}: ${symbol.display_name} (${symbol.market_display_name})`);
    });

    // Test 6: Show trading status
    const suspendedSymbols = symbols.filter(s => s.is_trading_suspended === 1);
    console.log(`\n⚠️  Trading Status: ${suspendedSymbols.length} suspended symbols`);
    if (suspendedSymbols.length > 0) {
      suspendedSymbols.slice(0, 5).forEach(symbol => {
        console.log(`  ${symbol.symbol}: ${symbol.display_name} - TRADING SUSPENDED`);
      });
    }

    // Test 7: Save comprehensive data to file
    const fs = require('fs');
    const comprehensiveData = {
      total: symbols.length,
      timestamp: new Date().toISOString(),
      categories: {},
      markets: marketStats,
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

    // Test 8: API endpoints simulation
    console.log('\n🔗 API Endpoints Summary:');
    console.log('  GET /api/symbols - All symbols');
    console.log('  GET /api/symbols?category=volatility - Volatility indices');
    console.log('  GET /api/symbols?category=crash_boom - Crash/Boom indices');
    console.log('  GET /api/symbols?category=forex_major - Forex major pairs');
    console.log('  GET /api/symbols?category=commodities - Commodities');
    console.log('  GET /api/symbols?category=crypto - Cryptocurrencies');
    console.log('  GET /api/symbols?search=gold - Search symbols');
    console.log('  GET /api/symbols/popular - Popular symbols');
    console.log('  GET /api/symbols/:symbol - Specific symbol details');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

// Run the test
if (require.main === module) {
  testComprehensiveSymbolRetrieval();
}

module.exports = { testComprehensiveSymbolRetrieval };
