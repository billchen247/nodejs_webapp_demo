import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listConversations } from '../api/chat';
import { ConversationList } from '../components/ConversationList';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { NotificationItem } from '../components/NotificationItem';
import { StatCard } from '../components/StatCard';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useSocket } from '../hooks/useSocket';
import { useTasks } from '../hooks/useTasks';
import type { Conversation } from '../types';
import { errorMessage } from '../utils/format';
import { notificationPath } from '../utils/notificationPath';

export function DashboardPage() {
  const { user } = useAuth();
  const { tasks, loading, error, reload } = useTasks();
  const { notifications, markRead } = useNotifications();
  const socket = useSocket();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [convError, setConvError] = useState<string | null>(null);

  const loadConversations = useCallback(() => {
    listConversations()
      .then(setConversations)
      .catch((e: unknown) => setConvError(errorMessage(e)));
  }, []);
  useEffect(() => {
    loadConversations();
    const off = socket.subscribe((m) => m.type === 'CHAT_MESSAGE' && loadConversations());
    const offRe = socket.onReconnected(loadConversations);
    return () => {
      off();
      offRe();
    };
  }, [socket, loadConversations]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void reload()} />;

  const count = (s: string) => tasks.filter((t) => t.status === s).length;
  return (
    <div className="page">
      <h1>Welcome back, {user?.name}</h1>
      <section className="stats" aria-label="Task statistics">
        <StatCard label="Total tasks" value={tasks.length} />
        <StatCard label="To Do" value={count('To Do')} />
        <StatCard label="In Progress" value={count('In Progress')} />
        <StatCard label="Completed" value={count('Done')} />
        <StatCard label="Assigned to me" value={tasks.filter((t) => t.assignee?.id === user?.id).length} />
      </section>
      <div className="grid-2">
        <section>
          <h2>Recent notifications</h2>
          {notifications.length === 0 ? (
            <EmptyState message="No notifications yet." />
          ) : (
            <ul className="notification-list card">
              {notifications.slice(0, 5).map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  onSelect={(x) => {
                    void markRead(x.id);
                    navigate(notificationPath(x));
                  }}
                />
              ))}
            </ul>
          )}
          <Link to="/notifications">All notifications</Link>
        </section>
        <section>
          <h2>Recent conversations</h2>
          {convError && <ErrorState message={convError} />}
          {conversations.length === 0 && !convError ? (
            <EmptyState message="No conversations yet." />
          ) : (
            <ConversationList conversations={conversations.slice(0, 4)} currentUserId={user?.id ?? ''} />
          )}
          <Link to="/chat">Open chat</Link>
        </section>
      </div>
    </div>
  );
}
