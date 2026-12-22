import { NotificationItem, PaginatedResponse } from '../types/api';
import { apiClient } from './api';

export async function fetchNotifications(): Promise<PaginatedResponse<NotificationItem>> {
  const { data } = await apiClient.get<PaginatedResponse<NotificationItem>>('/notifications/');
  return data;
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const { data } = await apiClient.get<{ unread_count: number }>(
    '/notifications/unread-count/',
  );
  return data.unread_count;
}

export async function markNotificationRead(
  notificationId: string,
): Promise<NotificationItem> {
  const { data } = await apiClient.post<NotificationItem>(
    `/notifications/${notificationId}/read/`,
  );
  return data;
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.post('/notifications/read-all/');
}
