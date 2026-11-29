import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../types';
import { formatTime } from '../utils/format';

export function MessageList({ messages, currentUserId }: { messages: ChatMessage[]; currentUserId: string }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length]);
  return (
    <ul className="messages" aria-label="Messages">
      {messages.map((m) => {
        const mine = m.sender?.id === currentUserId;
        return (
          <li key={m.id} className={`message ${mine ? 'message-mine' : ''}`}>
            <div className="message-meta">
              <strong>{mine ? 'You' : (m.sender?.name ?? 'Unknown')}</strong>
              <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time>
            </div>
            <div className="message-body">{m.content}</div>
          </li>
        );
      })}
      <div ref={endRef} />
    </ul>
  );
}
