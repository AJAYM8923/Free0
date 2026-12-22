import { BlockedUserItem, PaginatedResponse, ReportReason } from '../types/api';
import { apiClient } from './api';

export async function fetchBlockedUsers(): Promise<PaginatedResponse<BlockedUserItem>> {
  const { data } = await apiClient.get<PaginatedResponse<BlockedUserItem>>(
    '/users/blocked/',
  );
  return data;
}

export async function blockUser(userId: string): Promise<BlockedUserItem> {
  const { data } = await apiClient.post<BlockedUserItem>(`/users/${userId}/block/`);
  return data;
}

export async function unblockUser(userId: string): Promise<void> {
  await apiClient.delete(`/users/${userId}/block/`);
}

export async function submitReport(payload: {
  reported_user?: string | null;
  reported_listing?: string | null;
  reason: ReportReason;
  description: string;
}): Promise<void> {
  await apiClient.post('/reports/', payload);
}
