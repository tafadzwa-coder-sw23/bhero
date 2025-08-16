// Frontend API service for communicating with backend
export class APIService {
  private baseURL: string;

  constructor(baseURL: string = 'http://localhost:3001/api') {
    this.baseURL = baseURL;
  }

  async post(endpoint: string, data: any) {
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

  async get(endpoint: string) {
    const response = await fetch(`${this.baseURL}${endpoint}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }

  // ML Prediction endpoint
  async getMLPrediction(currentPrice: number, priceHistory: number[]) {
    return this.post('/ml/predict', { currentPrice, priceHistory });
  }

  // Get latest signals
  async getLatestSignals() {
    return this.get('/signals/latest');
  }

  // Get market analysis
  async getMarketAnalysis() {
    return this.get('/analysis/market');
  }

  // Health check
  async healthCheck() {
    return this.get('/health');
  }
}

// Export singleton instance
export const apiService = new APIService();
