import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/tasks';
import type { Task } from '../types';
import { errorMessage } from '../utils/format';
import { useSocket } from './useSocket';

/** Task list kept in sync via REST (initial/recovery load) and TASK_* WebSocket events. */
export function useTasks() {
  const socket = useSocket();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setTasks(await api.listTasks());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const offMsg = socket.subscribe((msg) => {
      if (msg.type === 'TASK_CREATED') {
        const t = msg.payload as Task;
        setTasks((prev) => (prev.some((p) => p.id === t.id) ? prev : [t, ...prev]));
      } else if (msg.type === 'TASK_UPDATED') {
        const t = msg.payload as Task;
        setTasks((prev) => (prev.some((p) => p.id === t.id) ? prev.map((p) => (p.id === t.id ? t : p)) : [t, ...prev]));
      } else if (msg.type === 'TASK_DELETED') {
        const { id } = msg.payload as { id: string };
        setTasks((prev) => prev.filter((p) => p.id !== id));
      }
    });
    const offRe = socket.onReconnected(() => void reload());
    return () => {
      offMsg();
      offRe();
    };
  }, [socket, reload]);

  return { tasks, loading, error, reload };
}
