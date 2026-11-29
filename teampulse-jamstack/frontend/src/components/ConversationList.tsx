import { Link } from 'react-router-dom';
import type { Conversation } from '../types';
import { formatTime } from '../utils/format';

export function conversationTitle(c: Conversation, currentUserId: string): string {
  if (c.type === 'team') return 'Team chat';
  return c.participants.find((p) => p.id !== currentUserId)?.name ?? 'Direct message';
}
export const conversationPath = (c: Conversation) => `/chat/${c.type}/${c.id}`;

export function ConversationList({ conversations, currentUserId }: { conversations: Conversation[]; currentUserId: string }) {
  return (
    <ul className="conversation-list">
      {conversations.map((c) => (
        <li key={c.id}>
          <Link to={conversationPath(c)} className="card conversation">
            <strong>{conversationTitle(c, currentUserId)}</strong>
            <span className="muted">
              {c.lastMessage ? `${c.lastMessage.sender?.name ?? '?'}: ${c.lastMessage.content}` : 'No messages yet'}
            </span>
            {c.lastMessage && <time className="muted">{formatTime(c.lastMessage.createdAt)}</time>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
