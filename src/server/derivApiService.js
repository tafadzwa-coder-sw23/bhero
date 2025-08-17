// Deriv API Client for Node/Frontend
class DerivAPIClient {
  constructor(token = '9LA9mR3KifMmi2o', appId = 80727) {
    this.ws = null;
    this.appId = appId;
    this.baseURL = `wss://ws.derivws.com/websockets/v3?app_id=${appId}`;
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
        this.ws = new WebSocket(this.baseURL);
        this.ws.onopen = () => {
          console.log('Connected to Deriv API');
          this.ws.send(JSON.stringify({ authorize: this.token }));
        };
        this.ws.onmessage = (event) => {
          try {
            const receivedMessage = JSON.parse(event.data);
            console.log(`[message] Data received from server:`, receivedMessage);
            
            // Handle the message based on msg_type
            if (receivedMessage.msg_type) {
              this.handleMessage(receivedMessage);
            }
            
            // Handle authorization response
            if (receivedMessage.authorize) {
              this.isAuthorized = true;
              if (this.connectPromiseResolve) {
                this.connectPromiseResolve();
                this.connectPromiseResolve = null;
                this.connectPromiseReject = null;
              }
            }
            
            // Handle errors
            if (receivedMessage.error) {
              console.error('API Error:', receivedMessage.error);
              if (this.connectPromiseReject) {
                this.connectPromiseReject(new Error(receivedMessage.error.message || 'Authorization failed'));
                this.connectPromiseResolve = null;
                this.connectPromiseReject = null;
              }
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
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
          console.error('WebSocket error:', err);
          if (this.connectPromiseReject) {
            this.connectPromiseReject(err);
            this.connectPromiseResolve = null;
            this.connectPromiseReject = null;
          }
        };
        this.connectPromiseResolve = resolve;
        this.connectPromiseReject = reject;
      } catch (error) {
        reject(error);
      }
    });
  }

  handleMessage(data) {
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
    // Optionally send forget request to Deriv
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ forget: reqId }));
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.isAuthorized = false;
    }
    this.callbacks.clear();
    this.subscriptions.clear();
  }

  // OAuth Methods
  enableOAuth() {
    this.useOAuth = true;
  }

  setOAuthTokens(tokens) {
    this.oauthTokens.clear();
    if (Array.isArray(tokens)) {
      tokens.forEach(token => {
        this.oauthTokens.set(token.account, token.token);
      });
    } else if (typeof tokens === 'object') {
      Object.entries(tokens).forEach(([account, token]) => {
        this.oauthTokens.set(account, token);
      });
    }
  }

  getOAuthLoginUrl() {
    return `https://oauth.deriv.com/oauth2/authorize?app_id=${this.appId}`;
  }

  parseOAuthCallback(url) {
    const urlParams = new URLSearchParams(url.split('?')[1]);
    const tokens = {};
    
    // Extract account tokens from URL parameters
    for (const [key, value] of urlParams.entries()) {
      if (key.startsWith('acct') && key.endsWith('token')) {
        const accountNum = key.replace('acct', '').replace('token', '');
        const accountKey = urlParams.get(`acct${accountNum}`);
        if (accountKey) {
          tokens[accountKey] = value;
        }
      }
    }
    
    return tokens;
  }

  async connectWithOAuth(account = null) {
    if (!this.useOAuth || this.oauthTokens.size === 0) {
      throw new Error('OAuth not enabled or no tokens available');
    }
    
    const token = account ? this.oauthTokens.get(account) : this.oauthTokens.values().next().value;
    if (!token) {
      throw new Error(`No OAuth token found for account: ${account}`);
    }
    
    this.token = token;
    return this.connect();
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

  // OAuth helper for frontend
  static createOAuthLoginButton(appId) {
    return {
      url: `https://oauth.deriv.com/oauth2/authorize?app_id=${appId}`,
      text: 'Login with Deriv Account'
    };
  }
}

// Export singleton instance
export const derivApiClient = new DerivAPIClient();

let socket = new WebSocket('wss://ws.derivws.com/websockets/v3?app_id=80727');

socket.onopen = function (e) {
  console.log('[open] Connection established');
  // Request active symbols
  const msg = JSON.stringify({ active_symbols: 'brief', product_type: 'basic' });
  socket.send(msg);
};

socket.onmessage = function (event) {
  try {
    const receivedMessage = JSON.parse(event.data);
    console.log(`[message] Data received from server:`, receivedMessage);
    
    // Handle based on msg_type as per Deriv API standards
    if (receivedMessage.msg_type) {
      switch (receivedMessage.msg_type) {
        case "active_symbols":
          console.log("Active symbols received:", receivedMessage.active_symbols);
          break;
        case "ticks":
          console.log("Tick data received:", receivedMessage.tick);
          break;
        case "ticks_history":
          console.log("Ticks history received:", receivedMessage.history);
          break;
        default:
          console.log(`Received ${receivedMessage.msg_type} response:`, receivedMessage);
      }
    }
    
    // Handle echo_req for debugging
    if (receivedMessage.echo_req) {
      console.log("Echo request:", receivedMessage.echo_req);
    }
    
  } catch (error) {
    console.error('Error parsing WebSocket message:', error);
  }
};

socket.onclose = function (event) {
  if (event.wasClean) {
    console.log(`[close] Connection closed cleanly, code=${event.code} reason=${event.reason}`);
  } else {
    // e.g. server process killed or network down
    // event.code is usually 1006 in this case
    console.log('[close] Connection died');
  }
  this.isAuthorized = false;
};

socket.onerror = function (err) {
  console.error('WebSocket error:', err);
};

// Test connection and request active symbols
derivApiClient.connect().then(() => {
  console.log('[open] Connection established');
  derivApiClient.getActiveSymbols().then(res => {
    console.log('Active symbols:', res.active_symbols);
  }).catch(err => {
    console.error('Error fetching symbols:', err);
  });
}).catch(err => {
  console.error('Connection failed:', err);
});