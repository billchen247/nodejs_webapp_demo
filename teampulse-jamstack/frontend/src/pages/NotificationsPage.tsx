import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { NotificationItem } from '../components/NotificationItem';
import { useNotifications } from '../hooks/useNotifications';
import { notificationPath } from '../utils/notificationPath';

export function NotificationsPage() {
  const { notifications, unreadCount, loading, error, reload, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();
  return (
    <div className="page">
      <div className="page-head">
        <h1>Notifications</h1>
        <button type="button" className="btn" onClick={() => void markAllRead()} disabled={unreadCount === 0}>
          Mark all read
        </button>
      </div>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : notifications.length === 0 ? (
        <EmptyState message="No notifications yet." />
      ) : (
        <ul className="notification-list card" aria-label="All notifications">
          {notifications.map((n) => (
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
    </div>
  );
}
