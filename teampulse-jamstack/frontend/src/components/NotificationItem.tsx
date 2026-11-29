import type { AppNotification } from '../types';
import { formatDateTime } from '../utils/format';

export function NotificationItem({ notification, onSelect }: { notification: AppNotification; onSelect: (n: AppNotification) => void }) {
  return (
    <li>
      <button
        type="button"
        className={`notification ${notification.read ? 'is-read' : 'is-unread'}`}
        onClick={() => onSelect(notification)}
        data-read={notification.read}
      >
        <span className="notification-text">{notification.text}</span>
        <time className="notification-time" dateTime={notification.timestamp}>
          {formatDateTime(notification.timestamp)}
        </time>
      </button>
    </li>
  );
}
