import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listConversations } from '../api/chat';
import { conversationTitle } from '../components/ConversationList';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { MessageComposer } from '../components/MessageComposer';
import { MessageList } from '../components/MessageList';
import { useAuth } from '../hooks/useAuth';
import { useMessages } from '../hooks/useMessages';
import { useSocket } from '../hooks/useSocket';
import type { Conversation } from '../types';

export function ConversationPage({ kind }: { kind: 'direct' | 'team' }) {
  const { conversationId = '' } = useParams();
  const { user } = useAuth();
  const socket = useSocket();
  const { messages, loading, error, hasMore, loadOlder } = useMessages(conversationId);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listConversations()
      .then((all) => active && setConversation(all.find((c) => c.id === conversationId) ?? null))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [conversationId]);

  useEffect(
    () =>
      socket.subscribe((m) => {
        if (m.type === 'ERROR') setSendError((m.payload as { message?: string }).message ?? 'Message failed');
      }),
    [socket],
  );

  const send = (content: string): boolean => {
    setSendError(null);
    const id = socket.send('CHAT_MESSAGE', { conversationId, content });
    if (!id) {
      setSendError('You are offline. Reconnecting...');
      return false;
    }
    return true;
  };

  const title = conversation ? conversationTitle(conversation, user?.id ?? '') : kind === 'team' ? 'Team chat' : 'Direct message';
  return (
    <div className="page chat-page">
      <div className="page-head">
        <h1>{title}</h1>
        <Link to="/chat">&larr; Conversations</Link>
      </div>
      {loading ? (
        <LoadingState label="Loading messages..." />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <>
          {hasMore && (
            <button type="button" className="btn btn-small" onClick={() => void loadOlder()}>
              Load older messages
            </button>
          )}
          {messages.length === 0 && <p className="state state-empty">No messages yet. Say hello!</p>}
          <MessageList messages={messages} currentUserId={user?.id ?? ''} />
          {sendError && (
            <p className="form-error" role="alert">
              {sendError}
            </p>
          )}
          <MessageComposer disabled={socket.status !== 'connected'} onSend={send} />
        </>
      )}
    </div>
  );
}
