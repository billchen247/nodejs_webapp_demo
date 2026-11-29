import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WsStatus } from '../types';
import { WebSocketService } from './wsService';

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  sent: { type: string; payload: Record<string, unknown> }[] = [];
  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {}
  open() {
    this.onopen?.();
  }
  receive(type: string, payload: unknown = {}) {
    this.onmessage?.({ data: JSON.stringify({ type, payload, timestamp: '', eventId: 'x' }) });
  }
  drop(code: number, reason = '') {
    this.onclose?.({ code, reason });
  }
}
const last = () => FakeWebSocket.instances[FakeWebSocket.instances.length - 1] as FakeWebSocket;
const flush = () => new Promise((r) => setTimeout(r, 0));

function setup(over: { refresh?: () => Promise<string> } = {}) {
  let token = 'tok-1';
  const onAuthLost = vi.fn();
  const refresh = vi.fn(over.refresh ?? (async () => ((token = 'tok-2'), token)));
  const svc = new WebSocketService({
    url: 'ws://api.test/ws',
    getAccessToken: () => token,
    refreshAccessToken: refresh,
    onAuthLost,
    WebSocketImpl: FakeWebSocket as unknown as typeof WebSocket,
    backoffMs: () => 10,
  });
  const statuses: WsStatus[] = [];
  svc.onStatus((s) => statuses.push(s));
  return { svc, refresh, onAuthLost, statuses };
}

beforeEach(() => {
  FakeWebSocket.instances = [];
});
afterEach(() => vi.useRealTimers());

describe('WebSocketService', () => {
  it('authenticates with an AUTH message (never via the URL) and becomes connected', () => {
    const { svc, statuses } = setup();
    svc.connect();
    expect(last().url).toBe('ws://api.test/ws');
    last().open();
    expect(last().sent[0]).toMatchObject({ type: 'AUTH', payload: { accessToken: 'tok-1' } });
    expect(svc.send('DEMO_ECHO', { message: 'x' })).toBeNull(); // not authenticated yet
    last().receive('AUTH_SUCCESS', { userId: 'u1' });
    expect(svc.status).toBe('connected');
    expect(statuses).toEqual(['connecting', 'authenticating', 'connected']);
    expect(svc.send('DEMO_ECHO', { message: 'x' })).toBeTruthy();
    expect(last().sent[1]).toMatchObject({ type: 'DEMO_ECHO' });
  });

  it('refreshes the token and re-authenticates after an auth close (1008)', async () => {
    const { svc, refresh } = setup();
    svc.connect();
    last().open();
    last().receive('AUTH_SUCCESS');
    const reconnected = vi.fn();
    svc.onReconnected(reconnected);
    last().drop(1008, 'Token expired');
    await flush();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(FakeWebSocket.instances).toHaveLength(2);
    last().open();
    expect(last().sent[0]).toMatchObject({ type: 'AUTH', payload: { accessToken: 'tok-2' } });
    last().receive('AUTH_SUCCESS');
    expect(svc.status).toBe('connected');
    expect(reconnected).toHaveBeenCalledTimes(1);
    expect(svc.reconnectCount).toBe(1);
  });

  it('gives up and reports auth loss when the refresh fails', async () => {
    const { svc, onAuthLost } = setup({ refresh: async () => Promise.reject(new Error('revoked')) });
    svc.connect();
    last().open();
    last().drop(1008, 'Authentication failed');
    await flush();
    expect(onAuthLost).toHaveBeenCalledTimes(1);
    expect(svc.status).toBe('disconnected');
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it('stops after repeated auth failures instead of looping forever', async () => {
    const { svc, onAuthLost, refresh } = setup();
    svc.connect();
    for (let i = 0; i < 6 && svc.status !== 'disconnected'; i++) {
      last().open();
      last().drop(1008, 'Authentication failed');
      await flush();
    }
    expect(onAuthLost).toHaveBeenCalledTimes(1);
    expect(refresh.mock.calls.length).toBeLessThanOrEqual(3);
    expect(FakeWebSocket.instances.length).toBeLessThanOrEqual(4);
  });

  it('reconnects with backoff after an abnormal close and signals recovery', async () => {
    vi.useFakeTimers();
    const { svc, statuses } = setup();
    svc.connect();
    last().open();
    last().receive('AUTH_SUCCESS');
    const reconnected = vi.fn();
    svc.onReconnected(reconnected);
    last().drop(1006);
    expect(svc.status).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(11);
    expect(FakeWebSocket.instances).toHaveLength(2);
    last().open();
    last().receive('AUTH_SUCCESS');
    expect(reconnected).toHaveBeenCalledTimes(1);
    expect(statuses).toContain('reconnecting');
  });

  it('does not reconnect after an explicit disconnect', () => {
    const { svc } = setup();
    svc.connect();
    last().open();
    svc.disconnect();
    expect(svc.status).toBe('disconnected');
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it('delivers messages to subscribers and ignores malformed frames', () => {
    const { svc } = setup();
    const got: string[] = [];
    svc.subscribe((m) => got.push(m.type));
    svc.connect();
    last().open();
    last().onmessage?.({ data: 'not json' });
    last().receive('AUTH_SUCCESS');
    last().receive('NOTIFICATION', {});
    expect(got).toEqual(['AUTH_SUCCESS', 'NOTIFICATION']);
  });
});
