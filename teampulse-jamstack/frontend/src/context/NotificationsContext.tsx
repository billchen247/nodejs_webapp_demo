import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as api from '../api/notifications';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import type { AppNotification } from '../types';
import { errorMessage } from '../utils/format';

export interface NotificationsContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const socket = useSocket();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setNotifications(await api.listNotifications());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    void reload();
  }, [userId, reload]);

  useEffect(() => {
    const offMsg = socket.subscribe((msg) => {
      if (msg.type !== 'NOTIFICATION') return;
      const n = msg.payload as AppNotification;
      setNotifications((prev) => (prev.some((p) => p.id === n.id) ? prev : [n, ...prev]));
    });
    const offRe = socket.onReconnected(() => void reload()); // recover anything missed while offline
    return () => {
      offMsg();
      offRe();
    };
  }, [socket, reload]);

  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await api.markNotificationRead(id);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api.markAllNotificationsRead();
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);
  const value = useMemo(
    () => ({ notifications, unreadCount, loading, error, reload, markRead, markAllRead }),
    [notifications, unreadCount, loading, error, reload, markRead, markAllRead],
  );
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}
