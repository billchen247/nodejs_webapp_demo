import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../context/AuthContext';
import { SocketContext, type SocketContextValue } from '../context/SocketContext';
import type { WsEnvelope, WsStatus } from '../types';

export const alice = { id: 'u1', name: 'Alice', email: 'alice@demo.com' };

export function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function authValue(over: Partial<AuthContextValue> = {}): AuthContextValue {
  return { user: alice, loading: false, login: vi.fn(), logout: vi.fn(), setUser: vi.fn(), ...over };
}

export function makeSocket(status: WsStatus = 'connected') {
  const listeners = new Set<(m: WsEnvelope) => void>();
  const reconnected = new Set<() => void>();
  const value: SocketContextValue = {
    status,
    reconnectCount: 0,
    lastClose: null,
    connect: vi.fn(),
    disconnect: vi.fn(),
    send: vi.fn(() => 'evt-1'),
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    onReconnected: (l) => {
      reconnected.add(l);
      return () => reconnected.delete(l);
    },
  };
  return {
    value,
    emit: (type: string, payload: unknown) =>
      listeners.forEach((l) => l({ type, payload, timestamp: new Date().toISOString(), eventId: `e-${Math.random()}` })),
    reconnect: () => reconnected.forEach((l) => l()),
  };
}

export function Providers({ auth, socket, children }: { auth?: AuthContextValue; socket?: SocketContextValue; children: ReactNode }) {
  return (
    <AuthContext.Provider value={auth ?? authValue()}>
      <SocketContext.Provider value={socket ?? makeSocket().value}>{children}</SocketContext.Provider>
    </AuthContext.Provider>
  );
}
