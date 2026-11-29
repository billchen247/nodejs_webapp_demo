import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { NotificationsContext, type NotificationsContextValue } from '../context/NotificationsContext';
import type { AppNotification } from '../types';
import { notificationPath } from '../utils/notificationPath';
import { NotificationBell } from './NotificationBell';

const n = (over: Partial<AppNotification>): AppNotification => ({
  id: 'n1', type: 'task_assigned', text: 'Alice assigned you "Ship it"', resourceType: 'task', resourceId: 't1', read: false,
  timestamp: '2026-01-01T10:00:00Z', eventId: 'e1', ...over,
});

function renderBell(list: AppNotification[]) {
  const value: NotificationsContextValue = {
    notifications: list, unreadCount: list.filter((x) => !x.read).length, loading: false, error: null,
    reload: vi.fn(), markRead: vi.fn().mockResolvedValue(undefined), markAllRead: vi.fn().mockResolvedValue(undefined),
  };
  render(
    <NotificationsContext.Provider value={value}>
      <MemoryRouter>
        <NotificationBell />
        <Routes>
          <Route path="*" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>
    </NotificationsContext.Provider>,
  );
  return value;
}
import { useLocation } from 'react-router-dom';
function LocationEcho() {
  return <p data-testid="loc">{useLocation().pathname}</p>;
}

describe('NotificationBell', () => {
  it('shows the unread count and read/unread states', async () => {
    renderBell([n({}), n({ id: 'n2', read: true, text: 'Old news' })]);
    expect(screen.getByTestId('unread-count')).toHaveTextContent('1');
    await userEvent.click(screen.getByRole('button', { name: /notifications, 1 unread/i }));
    expect(screen.getByText('Old news').closest('button')).toHaveAttribute('data-read', 'true');
    expect(screen.getByText(/assigned you/).closest('button')).toHaveAttribute('data-read', 'false');
  });

  it('marks as read and navigates to the related task on click', async () => {
    const value = renderBell([n({})]);
    await userEvent.click(screen.getByRole('button', { name: /notifications/i }));
    await userEvent.click(screen.getByText(/assigned you/));
    expect(value.markRead).toHaveBeenCalledWith('n1');
    expect(screen.getByTestId('loc')).toHaveTextContent('/tasks/t1');
  });

  it('shows an empty state', async () => {
    renderBell([]);
    expect(screen.queryByTestId('unread-count')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /notifications/i }));
    expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
  });
});

describe('notificationPath', () => {
  it('routes by notification type; deleted tasks go to the list', () => {
    expect(notificationPath({ type: 'task_deleted', resourceId: 't1' })).toBe('/tasks');
    expect(notificationPath({ type: 'task_updated', resourceId: 't1' })).toBe('/tasks/t1');
    expect(notificationPath({ type: 'direct_message', resourceId: 'c1' })).toBe('/chat/direct/c1');
    expect(notificationPath({ type: 'team_message', resourceId: 'c2' })).toBe('/chat/team/c2');
  });
});
