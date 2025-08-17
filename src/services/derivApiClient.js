// Frontend Direct Deriv API Client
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
    this.connectPromiseResolve = null;
    this.connectPromiseReject = null;
    this.oauthTokens = new Map();
    this.useOAuth = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${this.appId}`);
        this.connectPromiseResolve = resolve;
        this.connectPromiseReject = reject;

        this.ws.onopen = () => {
          console.log('Connected to Deriv API');
          // Send authorize request immediately
          this.ws.send(JSON.stringify({ authorize: this.token }));
        };

        this.ws.onmessage = (event) => {
          const data = JSON.parse(event.data);

          // Explicitly handle authorization response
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
            // Handle authorization error
            if (!this.isAuthorized && this.connectPromiseReject) {
              this.connectPromiseReject(new Error(data.error.message));
              this.connectPromiseResolve = null;
              this.connectPromiseReject = null;
              return;
            }
            console.error('Deriv API error:', data.error.message);
          }

          this.handleMessage(event);
        };

        this.ws.onclose = (event) => {
          if (event.wasClean) {
            console.log(`[close] Connection closed cleanly, code=${event.code} reason=${event.reason}`);
          } else {
            // e.g. server process killed or network down
            // event.code is usually 1006 in this case
            console.log('[close] Connection died');
          }
          this.isAuthorized = false;
        };
        this.ws.onerror = (err) => {
          if (this.connectPromiseReject) {
            this.connectPromiseReject(err);
            this.connectPromiseResolve = null;
            this.connectPromiseReject = null;
          } else {
            console.error('WebSocket error:', err);
          }
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  handleMessage(event) {
    const data = JSON.parse(event.data);
    const reqId = data.req_id;

    // Handle subscription messages
    if (data.subscription) {
      const cb = this.subscriptions.get(reqId);
      if (cb) cb(data);
      return;
    }

    // Handle response to one-time requests
    if (reqId !== undefined) {
      const cb = this.callbacks.get(reqId);
      if (cb) {
        cb(data);
        this.callbacks.delete(reqId);
      }
    }
  }

  sendRequest(name, params = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isAuthorized) {
      return Promise.reject('WebSocket is not connected or not authorized');
    }
    this.requestId++;
    const reqId = this.requestId;
    const payload = { req_id: reqId, [name]: 1, ...params };

    return new Promise((resolve, reject) => {
      this.callbacks.set(reqId, (response) => {
        if (response.error) {
          reject(response.error.message || 'Error from API');
        } else {
          resolve(response);
        }
      });
      this.ws.send(JSON.stringify(payload));
    });
  }

  subscribe(name, params = {}, onUpdate) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isAuthorized) {
      return Promise.reject('WebSocket is not connected or not authorized');
    }
    this.requestId++;
    const reqId = this.requestId;
    const payload = { req_id: reqId, subscribe: 1, [name]: 1, ...params };

    this.subscriptions.set(reqId, onUpdate);
    this.ws.send(JSON.stringify(payload));
    return Promise.resolve(reqId);
  }

  unsubscribe(reqId) {
    this.subscriptions.delete(reqId);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.isAuthorized = false;
    }
    this.callbacks.clear();
    this.subscriptions.clear();
  }

  // Convenience methods
  async getActiveSymbols() {
    return this.sendRequest('active_symbols', { active_symbols: 'brief', product_type: 'basic' });
  }

  async getTicksHistory(symbol, count = 100) {
    return this.sendRequest('ticks_history', {
      ticks_history: symbol,
      style: 'ticks',
      count: count,
      end: 'latest'
    });
  }

  async subscribeToTicks(symbol, onUpdate) {
    return this.subscribe('ticks', { ticks: symbol }, onUpdate);
  }

  async subscribeToTicksHistory(symbol, count = 100, onUpdate) {
    return this.subscribe('ticks_history', {
      ticks_history: symbol,
      style: 'ticks',
      count: count,
      end: 'latest'
    }, onUpdate);
  }
}

// Export singleton instance
export const derivApiClient = new DerivAPIClient();

derivApiClient.getActiveSymbols().then(res => {
  // res.active_symbols should be an array of symbols
});
