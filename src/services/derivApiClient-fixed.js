// Frontend Direct Deriv API Client - Fixed Version
export class DerivAPIClient {
  constructor(token = '9LA9mR3KifMmi2o', appId = 80727) {
    this.ws = null;
    this.appId = appId;
    this.baseURL = `wss://ws.binaryws.com/websockets/v3?app_id=${appId}`;
    this.token = token;
    this.requestId = 0;
    this.callbacks = new Map();
    this.subscriptions = new Map();
    this.isAuthorized = false;
    this.isConnected = false;
    this.connectPromiseResolve = null;
    this.connectPromiseReject = null;
    this.oauthTokens = new Map();
    this.useOAuth = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
  }

  connect() {
    return new Promise((resolve, reject) => {
      try {
        // Close existing connection if any
        if (this.ws) {
          this.ws.close();
        }

        this.ws = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${this.appId}`);
        this.connectPromiseResolve = resolve;
        this.connectPromiseReject = reject;

        const timeout = setTimeout(() => {
          if (!this.isConnected) {
            reject(new Error('Connection timeout'));
          }
        }, 10000);

        this.ws.onopen = () => {
          console.log('Connected to Deriv API');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          clearTimeout(timeout);
          
          // Send authorize request
          this.authorize();
        };

        this.ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        };

        this.ws.onclose = (event) => {
          console.log('WebSocket closed:', event.code, event.reason);
          this.isConnected = false;
          this.isAuthorized = false;
          clearTimeout(timeout);
          
          // Attempt reconnection if not intentional close
          if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.isConnected = false;
          clearTimeout(timeout);
          
          if (this.connectPromiseReject) {
            this.connectPromiseReject(error);
            this.connectPromiseResolve = null;
            this.connectPromiseReject = null;
          }
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  authorize() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ authorize: this.token }));
    }
  }

  handleMessage(data) {
    // Handle authorization response
    if (data.authorize) {
      console.log('Authorization successful:', data.authorize.loginid);
      this.isAuthorized = true;
      if (this.connectPromiseResolve) {
        this.connectPromiseResolve();
        this.connectPromiseResolve = null;
        this.connectPromiseReject = null;
      }
      return;
    }

    if (data.error) {
      console.error('Deriv API error:', data.error);
      
      // Handle authorization error
      if (data.error.code === 'InvalidToken' || data.error.code === 'AuthorizationRequired') {
        this.isAuthorized = false;
        if (this.connectPromiseReject) {
          this.connectPromiseReject(new Error(data.error.message));
          this.connectPromiseResolve = null;
          this.connectPromiseReject = null;
        }
      }
      
      // Handle other errors
      const reqId = data.req_id;
      if (reqId !== undefined && this.callbacks.has(reqId)) {
        const cb = this.callbacks.get(reqId);
        cb(data);
        this.callbacks.delete(reqId);
      }
      return;
    }

    const reqId = data.req_id;
    
    // Handle subscription messages
    if (data.subscription) {
      const cb = this.subscriptions.get(reqId);
      if (cb) cb(data);
      return;
    }

    // Handle response to one-time requests
    if (reqId !== undefined && this.callbacks.has(reqId)) {
      const cb = this.callbacks.get(reqId);
      cb(data);
      this.callbacks.delete(reqId);
    }
  }

  reconnect() {
    this.reconnectAttempts++;
    console.log(`Reconnecting... Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
    
    setTimeout(() => {
      this.connect().catch(error => {
        console.error('Reconnection failed:', error);
      });
    }, this.reconnectDelay * this.reconnectAttempts);
  }

  sendRequest(name, params = {}) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket is not connected'));
        return;
      }

      if (!this.isAuthorized) {
        reject(new Error('Not authorized'));
        return;
      }

      this.requestId++;
      const reqId = this.requestId;
      const payload = { req_id: reqId, [name]: 1, ...params };

      // Set timeout for request
      const timeout = setTimeout(() => {
        this.callbacks.delete(reqId);
        reject(new Error('Request timeout'));
      }, 10000);

      this.callbacks.set(reqId, (response) => {
        clearTimeout(timeout);
        if (response.error) {
          reject(new Error(response.error.message || 'Error from API'));
        } else {
          resolve(response);
        }
      });

      try {
        this.ws.send(JSON.stringify(payload));
      } catch (error) {
        clearTimeout(timeout);
        this.callbacks.delete(reqId);
        reject(error);
      }
    });
  }

  subscribe(name, params = {}, onUpdate) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket is not connected'));
        return;
      }

      if (!this.isAuthorized) {
        reject(new Error('Not authorized'));
        return;
      }

      this.requestId++;
      const reqId = this.requestId;
      const payload = { req_id: reqId, subscribe: 1, [name]: 1, ...params };

      this.subscriptions.set(reqId, onUpdate);
      
      try {
        this.ws.send(JSON.stringify(payload));
        resolve(reqId);
      } catch (error) {
        this.subscriptions.delete(reqId);
        reject(error);
      }
    });
  }

  unsubscribe(reqId) {
    this.subscriptions.delete(reqId);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close(1000, 'Normal closure');
      this.isConnected = false;
      this.isAuthorized = false;
    }
    this.callbacks.clear();
    this.subscriptions.clear();
    this.reconnectAttempts = 0;
  }

  // Connection status check
  isReady() {
    return this.isConnected && this.isAuthorized;
  }

  // Convenience methods with error handling
  async getActiveSymbols() {
    if (!this.isReady()) {
      throw new Error('Client not ready');
    }
    return this.sendRequest('active_symbols', { active_symbols: 'brief', product_type: 'basic' });
  }

  async getTicksHistory(symbol, count = 100) {
    if (!this.isReady()) {
      throw new Error('Client not ready');
    }
    return this.sendRequest('ticks_history', {
      ticks_history: symbol,
      style: 'ticks',
      count: count,
      end: 'latest'
    });
  }

  async subscribeToTicks(symbol, onUpdate) {
    if (!this.isReady()) {
      throw new Error('Client not ready');
    }
    return this.subscribe('ticks', { ticks: symbol }, onUpdate);
  }
}

// Export singleton instance
export const derivApiClient = new DerivAPIClient();

// Auto-connect on import with error handling
derivApiClient.connect().catch(error => {
  console.error('Failed to connect to Deriv API:', error);
});
