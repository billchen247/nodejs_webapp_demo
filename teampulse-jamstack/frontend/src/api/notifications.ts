import { apiRequest } from '../services/apiClient';
import type { AppNotification } from '../types';

export async function listNotifications(limit = 50): Promise<AppNotification[]> {
  return (await apiRequest<{ notifications: AppNotification[] }>(`/api/notifications?limit=${limit}`)).notifications;
}
export async function getUnreadCount(): Promise<number> {
  return (await apiRequest<{ count: number }>('/api/notifications/unread-count')).count;
}
export async function markNotificationRead(id: string): Promise<void> {
  await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
}
export async function markAllNotificationsRead(): Promise<void> {
  await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
}
