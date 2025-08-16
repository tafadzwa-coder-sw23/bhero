// Frontend Deriv API client with provided credentials
export class DerivAPIClient {
  constructor(baseURL = 'http://localhost:3001/api') {
    this.baseURL = baseURL;
  }

  async post(endpoint, data) {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }

  async get(endpoint) {
    const response = await fetch(`${this.baseURL}${endpoint}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }

  // Connect to Deriv API
  async connectToDeriv() {
    return this.post('/deriv/connect', {});
  }

  // Subscribe to price updates
  async subscribeToPrice(symbol) {
    return this.post('/deriv/subscribe', { symbol });
  }

  // Get current price and history
  async getPriceData(symbol) {
    return this.get(`/deriv/price/${symbol}`);
  }

  // Get ML prediction
  async getMLPrediction(currentPrice, priceHistory) {
    return this.post('/ml/predict', { currentPrice, priceHistory });
  }

  // Health check
  async healthCheck() {
    return this.get('/health');
  }
}

// Export singleton instance
export const derivApiClient = new DerivAPIClient();
