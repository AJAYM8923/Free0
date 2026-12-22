import { ChatMessage, Conversation, PaginatedResponse } from '../types/api';
import { apiClient } from './api';

export async function fetchConversations(): Promise<PaginatedResponse<Conversation>> {
  const { data } = await apiClient.get<PaginatedResponse<Conversation>>('/conversations/');
  return data;
}

export async function fetchConversationMessages(
  conversationId: string,
): Promise<ChatMessage[]> {
  const { data } = await apiClient.get<ChatMessage[]>(
    `/conversations/${conversationId}/messages/`,
  );
  return data;
}

export async function sendConversationMessage(
  conversationId: string,
  content: string,
): Promise<ChatMessage> {
  const { data } = await apiClient.post<ChatMessage>(
    `/conversations/${conversationId}/messages/`,
    { content },
  );
  return data;
}
