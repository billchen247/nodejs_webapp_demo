import type { WsEnvelope, WsStatus } from '../types';

export interface WsDeps {
  url: string;
  getAccessToken: () => string | null;
  refreshAccessToken: () => Promise<string>;
  /** Called when authentication cannot be recovered (refresh failed / repeated auth failures). */
  onAuthLost: () => void;
  WebSocketImpl?: typeof WebSocket;
  backoffMs?: (attempt: number) => number;
}

type MessageListener = (msg: WsEnvelope) => void;
type StatusListener = (status: WsStatus) => void;

const MAX_AUTH_RETRIES = 3;
const MAX_RECONNECT_ATTEMPTS = 10;

/** Single authenticated WebSocket with controlled reconnect and token-refresh handling. */
export class WebSocketService {
  private socket: WebSocket | null = null;
  private wanted = false;
  private _status: WsStatus = 'disconnected';
  private authRetries = 0;
  private attempts = 0;
  private everConnected = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private messageListeners = new Set<MessageListener>();
  private statusListeners = new Set<StatusListener>();
  private reconnectedListeners = new Set<() => void>();
  private _reconnects = 0;
  private _lastClose: { code: number; reason: string } | null = null;

  constructor(private readonly deps: WsDeps) {}

  get status(): WsStatus {
    return this._status;
  }
  get reconnectCount(): number {
    return this._reconnects;
  }
  get lastClose(): { code: number; reason: string } | null {
    return this._lastClose;
  }

  subscribe(listener: MessageListener): () => void {
    this.messageListeners.add(listener);
    return () => this.messageListeners.delete(listener);
  }
  onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }
  /** Fires after a re-authenticated reconnect; use it to recover missed data over REST. */
  onReconnected(listener: () => void): () => void {
    this.reconnectedListeners.add(listener);
    return () => this.reconnectedListeners.delete(listener);
  }

  connect(): void {
    if (this.wanted && this.socket) return;
    this.wanted = true;
    this.authRetries = 0;
    this.attempts = 0;
    this.open('connecting');
  }

  disconnect(): void {
    this.wanted = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.everConnected = false;
    const s = this.socket;
    this.socket = null;
    if (s) {
      s.onclose = null;
      s.onmessage = null;
      s.onerror = null;
      s.close(1000, 'Client disconnect');
    }
    this.setStatus('disconnected');
  }

  send(type: string, payload: unknown): string | null {
    if (this._status !== 'connected' || !this.socket) return null;
    const eventId = crypto.randomUUID();
    this.socket.send(JSON.stringify({ type, payload, timestamp: new Date().toISOString(), eventId }));
    return eventId;
  }

  private setStatus(status: WsStatus): void {
    if (this._status === status) return;
    this._status = status;
    this.statusListeners.forEach((l) => l(status));
  }

  private open(status: WsStatus): void {
    const Impl = this.deps.WebSocketImpl ?? WebSocket;
    this.setStatus(status);
    const socket = new Impl(this.deps.url);
    this.socket = socket;
    socket.onopen = () => {
      const accessToken = this.deps.getAccessToken();
      this.setStatus('authenticating');
      // Tokens never go in the URL: authenticate with the first message.
      socket.send(JSON.stringify({ type: 'AUTH', payload: { accessToken }, timestamp: new Date().toISOString(), eventId: crypto.randomUUID() }));
    };
    socket.onmessage = (ev: MessageEvent) => {
      let msg: WsEnvelope;
      try {
        msg = JSON.parse(String(ev.data)) as WsEnvelope;
      } catch {
        return;
      }
      if (msg.type === 'AUTH_SUCCESS') {
        const wasReconnect = this.everConnected;
        this.everConnected = true;
        this.authRetries = 0;
        this.attempts = 0;
        this.setStatus('connected');
        if (wasReconnect) {
          this._reconnects += 1;
          this.reconnectedListeners.forEach((l) => l());
        }
      }
      this.messageListeners.forEach((l) => l(msg));
    };
    socket.onclose = (ev: CloseEvent) => void this.handleClose(socket, ev);
    socket.onerror = () => undefined; // close always follows; handled there
  }

  private async handleClose(socket: WebSocket, ev: CloseEvent): Promise<void> {
    if (socket !== this.socket) return;
    this.socket = null;
    this._lastClose = { code: ev.code, reason: ev.reason };
    if (!this.wanted) return this.setStatus('disconnected');

    if (ev.code === 1008) {
      // Authentication failure or token expiry: refresh once, then reconnect. Bounded to avoid loops.
      this.authRetries += 1;
      if (this.authRetries > MAX_AUTH_RETRIES) return this.giveUp(true);
      this.setStatus('reconnecting');
      try {
        await this.deps.refreshAccessToken();
      } catch {
        return this.giveUp(true);
      }
      if (!this.wanted) return;
      this.open('reconnecting');
      return;
    }
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    this.attempts += 1;
    if (this.attempts > MAX_RECONNECT_ATTEMPTS) return this.giveUp(false);
    this.setStatus('reconnecting');
    const delay = (this.deps.backoffMs ?? ((n) => Math.min(1000 * 2 ** (n - 1), 15000)))(this.attempts);
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.wanted) this.open('reconnecting');
    }, delay);
  }

  private giveUp(authLost: boolean): void {
    this.wanted = false;
    this.setStatus('disconnected');
    if (authLost) this.deps.onAuthLost();
  }
}
