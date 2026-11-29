import { apiRequest } from '../services/apiClient';
import type { Conversation, MessagePage } from '../types';

export async function listConversations(): Promise<Conversation[]> {
  return (await apiRequest<{ conversations: Conversation[] }>('/api/conversations')).conversations;
}
export async function createDirectConversation(userId: string): Promise<Conversation> {
  return (await apiRequest<{ conversation: Conversation }>('/api/conversations/direct', { method: 'POST', body: { userId } }))
    .conversation;
}
export async function getMessages(conversationId: string, before?: string, limit = 30): Promise<MessagePage> {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (before) qs.set('before', before);
  return apiRequest<MessagePage>(`/api/conversations/${conversationId}/messages?${qs.toString()}`);
}
