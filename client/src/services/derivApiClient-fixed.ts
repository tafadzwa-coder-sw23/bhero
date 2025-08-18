// TypeScript wrapper for the DerivAPIClient
export class DerivAPIClient {
  private ws: WebSocket | null = null;
  private appId: number;
  private baseURL: string;
  private token: string;
  private requestId: number = 0;
  private callbacks: Map<number, (data: any) => void> = new Map();
  private subscriptions: Map<string, (data: any) => void> = new Map();
  public isAuthorized: boolean = false;
  public isConnected: boolean = false;
  private connectPromiseResolve: ((value?: any) => void) | null = null;
  private connectPromiseReject: ((reason?: any) => void) | null = null;
  private oauthTokens: Map<string, string> = new Map();
  private useOAuth: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 2000;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private connectionTimeout: NodeJS.Timeout | null = null;

  constructor(token: string = '9LA9mR3KifMmi2o', appId: number = 80727) {
    this.appId = appId;
    this.baseURL = `wss://ws.binaryws.com/websockets/v3?app_id=${appId}`;
    this.token = token;
  }

  connect(): Promise<void> {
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
          
          // Start heartbeat to keep connection alive
          this.startHeartbeat();
          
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
          this.stopHeartbeat();
          clearTimeout(timeout);
          
          // Attempt reconnection unless it's an intentional close (code 1000)
          if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.isConnected = false;
          this.stopHeartbeat();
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

  private authorize(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('Cannot authorize: WebSocket not connected');
      return;
    }

    try {
      const request = {
        authorize: this.token,
        req_id: this.getNextRequestId()
      };

      this.ws.send(JSON.stringify(request));
    } catch (error) {
      console.error('Error sending authorization request:', error);
    }
  }

  private handleMessage(data: any): void {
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
      console.error('Deriv API error:', data.error.message);
      if (!this.isAuthorized && this.connectPromiseReject) {
        this.connectPromiseReject(new Error(data.error.message));
        this.connectPromiseResolve = null;
        this.connectPromiseReject = null;
        return;
      }
    }

    // Handle ping/pong for heartbeat
    if (data.ping) {
      // Respond to server ping with pong
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ pong: data.ping }));
      }
      return;
    }

    // Handle callback responses
    if (data.req_id && this.callbacks.has(data.req_id)) {
      const callback = this.callbacks.get(data.req_id);
      if (callback) {
        callback(data);
        this.callbacks.delete(data.req_id);
      }
    }

    // Handle subscription updates
    if (data.subscription) {
      const id = data.subscription.id;
      if (this.subscriptions.has(id)) {
        const callback = this.subscriptions.get(id);
        if (callback) {
          callback(data);
        }
      }
    }
  }

  private startHeartbeat(): void {
    // Send ping every 30 seconds to keep connection alive
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ ping: 1 }));
      }
    }, 30000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private reconnect(): void {
    this.reconnectAttempts++;
    console.log(`Reconnecting... Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
    
    // Use exponential backoff with jitter to prevent thundering herd
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1) + Math.random() * 1000;
    
    setTimeout(() => {
      this.connect().catch(error => {
        console.error('Reconnection failed:', error);
      });
    }, Math.min(delay, 30000)); // Cap at 30 seconds
  }

  private getNextRequestId(): number {
    return ++this.requestId;
  }

  public isReady(): boolean {
    return this.isConnected && this.isAuthorized;
  }

  public async sendRequest(request: any): Promise<any> {
    if (!this.isReady()) {
      throw new Error('Client not ready');
    }

    return new Promise((resolve, reject) => {
      const reqId = this.getNextRequestId();
      const requestWithId = { ...request, req_id: reqId };

      this.callbacks.set(reqId, (data) => {
        if (data.error) {
          reject(new Error(data.error.message));
        } else {
          resolve(data);
        }
      });

      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(requestWithId));
      } else {
        reject(new Error('WebSocket not connected'));
      }
    });
  }

  public async subscribe(type: string, request: any, onUpdate: (data: any) => void): Promise<string> {
    if (!this.isReady()) {
      throw new Error('Client not ready');
    }

    return new Promise((resolve, reject) => {
      const reqId = this.getNextRequestId();
      const subscribeRequest = { 
        [type]: request[type], 
        subscribe: 1, 
        req_id: reqId 
      };

      this.callbacks.set(reqId, (data) => {
        if (data.error) {
          reject(new Error(data.error.message));
        } else if (data.subscription) {
          const subscriptionId = data.subscription.id;
          this.subscriptions.set(subscriptionId, onUpdate);
          resolve(subscriptionId);
        }
      });

      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(subscribeRequest));
      } else {
        reject(new Error('WebSocket not connected'));
      }
    });
  }

  public async subscribeToTicks(symbol: string, onUpdate: (data: any) => void): Promise<string> {
    if (!this.isReady()) {
      throw new Error('Client not ready');
    }
    return this.subscribe('ticks', { ticks: symbol }, onUpdate);
  }

  public unsubscribe(subscriptionId: string): void {
    if (this.subscriptions.has(subscriptionId)) {
      this.subscriptions.delete(subscriptionId);
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const request = { 
        forget: subscriptionId,
        req_id: this.getNextRequestId()
      };
      this.ws.send(JSON.stringify(request));
    }
  }

  public disconnect(): void {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close(1000, 'Normal closure');
      this.ws = null;
    }
    this.isConnected = false;
    this.isAuthorized = false;
    this.callbacks.clear();
    this.subscriptions.clear();
  }
}

// Export singleton instance
export const derivApiClient = new DerivAPIClient();

// Auto-connect on import with error handling
derivApiClient.connect().catch(error => {
  console.error('Failed to connect to Deriv API:', error);
});