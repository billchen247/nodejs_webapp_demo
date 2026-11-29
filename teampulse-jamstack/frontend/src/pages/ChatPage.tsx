import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createDirectConversation, listConversations } from '../api/chat';
import { ConversationList } from '../components/ConversationList';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { useUsers } from '../hooks/useUsers';
import type { Conversation } from '../types';
import { errorMessage } from '../utils/format';

export function ChatPage() {
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const { users } = useUsers();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setConversations(await listConversations());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    const off = socket.subscribe((m) => m.type === 'CHAT_MESSAGE' && void load());
    const offRe = socket.onReconnected(() => void load());
    return () => {
      off();
      offRe();
    };
  }, [socket, load]);

  const startDirect = async (userId: string) => {
    try {
      const c = await createDirectConversation(userId);
      navigate(`/chat/direct/${c.id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="page">
      <h1>Chat</h1>
      <section>
        <h2>Start a direct message</h2>
        <div className="chips">
          {users
            .filter((u) => u.id !== user?.id)
            .map((u) => (
              <button key={u.id} type="button" className="btn" onClick={() => void startDirect(u.id)}>
                Message {u.name}
              </button>
            ))}
        </div>
      </section>
      <section>
        <h2>Conversations</h2>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : conversations.length === 0 ? (
          <EmptyState message="No conversations yet." />
        ) : (
          <ConversationList conversations={conversations} currentUserId={user?.id ?? ''} />
        )}
      </section>
    </div>
  );
}
