import { createContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { WS_URL } from '../config/env';
import { useAuth } from '../hooks/useAuth';
import { refreshAccessToken } from '../services/authService';
import { tokenStore } from '../services/tokenStore';
import { WebSocketService } from '../services/wsService';
import type { WsEnvelope, WsStatus } from '../types';

export interface SocketContextValue {
  status: WsStatus;
  reconnectCount: number;
  lastClose: { code: number; reason: string } | null;
  connect: () => void;
  disconnect: () => void;
  send: (type: string, payload: unknown) => string | null;
  subscribe: (listener: (msg: WsEnvelope) => void) => () => void;
  onReconnected: (listener: () => void) => () => void;
}

export const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children, service }: { children: ReactNode; service?: WebSocketService }) {
  const { user, logout } = useAuth();
  const logoutRef = useRef(logout);
  logoutRef.current = logout;

  const ws = useMemo(
    () =>
      service ??
      new WebSocketService({
        url: WS_URL,
        getAccessToken: () => tokenStore.getAccessToken(),
        refreshAccessToken,
        onAuthLost: () => void logoutRef.current(),
      }),
    [service],
  );
  const [status, setStatus] = useState<WsStatus>(ws.status);
  const [reconnectCount, setReconnectCount] = useState(0);
  const [lastClose, setLastClose] = useState(ws.lastClose);

  useEffect(() => {
    const off = ws.onStatus((s) => {
      setStatus(s);
      setReconnectCount(ws.reconnectCount);
      setLastClose(ws.lastClose);
    });
    return off;
  }, [ws]);

  const userId = user?.id;
  useEffect(() => {
    if (userId) ws.connect();
    else ws.disconnect();
    return () => ws.disconnect();
  }, [userId, ws]);

  const value = useMemo<SocketContextValue>(
    () => ({
      status,
      reconnectCount,
      lastClose,
      connect: () => ws.connect(),
      disconnect: () => ws.disconnect(),
      send: (t, p) => ws.send(t, p),
      subscribe: (l) => ws.subscribe(l),
      onReconnected: (l) => ws.onReconnected(l),
    }),
    [status, reconnectCount, lastClose, ws],
  );
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
