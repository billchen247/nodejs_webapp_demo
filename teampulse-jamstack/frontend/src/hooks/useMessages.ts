import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/chat';
import type { ChatMessage } from '../types';
import { errorMessage } from '../utils/format';
import { useSocket } from './useSocket';

function merge(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(existing.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1)); // ObjectIds sort chronologically
}

export function useMessages(conversationId: string) {
  const socket = useSocket();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const page = await api.getMessages(conversationId);
      setMessages((prev) => merge(prev, page.messages));
      setCursor((prev) => prev ?? page.nextCursor);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    setMessages([]);
    setCursor(null);
    setLoading(true);
    void load();
  }, [load]);

  useEffect(() => {
    const offMsg = socket.subscribe((msg) => {
      if (msg.type !== 'CHAT_MESSAGE') return;
      const m = msg.payload as ChatMessage;
      if (m.conversation === conversationId) setMessages((prev) => merge(prev, [m]));
    });
    const offRe = socket.onReconnected(() => void load()); // REST recovery of anything missed
    return () => {
      offMsg();
      offRe();
    };
  }, [socket, conversationId, load]);

  const loadOlder = useCallback(async () => {
    if (!cursor) return;
    try {
      const page = await api.getMessages(conversationId, cursor);
      setMessages((prev) => merge(prev, page.messages));
      setCursor(page.nextCursor);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [conversationId, cursor]);

  return { messages, loading, error, hasMore: cursor !== null, loadOlder };
}
