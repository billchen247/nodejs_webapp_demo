import type { AppNotification } from '../types';

/** Where clicking a notification should go. Deleted tasks have no detail page, so they go to the list. */
export function notificationPath(n: Pick<AppNotification, 'type' | 'resourceId'>): string {
  switch (n.type) {
    case 'task_deleted':
      return '/tasks';
    case 'direct_message':
      return `/chat/direct/${n.resourceId}`;
    case 'team_message':
      return `/chat/team/${n.resourceId}`;
    default:
      return `/tasks/${n.resourceId}`;
  }
}
