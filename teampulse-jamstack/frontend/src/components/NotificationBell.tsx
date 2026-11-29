import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';
import type { AppNotification } from '../types';
import { notificationPath } from '../utils/notificationPath';
import { NotificationItem } from './NotificationItem';

export function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const select = (n: AppNotification) => {
    void markRead(n.id);
    setOpen(false);
    navigate(notificationPath(n));
  };

  return (
    <div className="bell">
      <button
        type="button"
        className="btn btn-ghost bell-button"
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 && (
          <span className="bell-count" data-testid="unread-count">
            {unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="dropdown" role="dialog" aria-label="Notifications">
          <div className="dropdown-head">
            <strong>Notifications</strong>
            <button type="button" className="btn btn-small" onClick={() => void markAllRead()} disabled={unreadCount === 0}>
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="state state-empty">You're all caught up.</p>
          ) : (
            <ul className="notification-list">
              {notifications.slice(0, 6).map((n) => (
                <NotificationItem key={n.id} notification={n} onSelect={select} />
              ))}
            </ul>
          )}
          <Link to="/notifications" className="dropdown-foot" onClick={() => setOpen(false)}>
            View all
          </Link>
        </div>
      )}
    </div>
  );
}
