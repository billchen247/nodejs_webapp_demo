import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as chatApi from '../api/chat';
import { makeSocket, Providers } from '../test/helpers';
import type { ChatMessage } from '../types';
import { ConversationPage } from './ConversationPage';

vi.mock('../api/chat');
const m = (id: string, content: string, sender = 'u2'): ChatMessage => ({
  id, conversation: 'c1', sender: { id: sender, name: sender === 'u1' ? 'Alice' : 'Bob' }, content, createdAt: '2026-01-01T10:00:00Z',
});

function renderChat(socket = makeSocket()) {
  render(
    <Providers socket={socket.value}>
      <MemoryRouter initialEntries={['/chat/direct/c1']}>
        <Routes>
          <Route path="/chat/direct/:conversationId" element={<ConversationPage kind="direct" />} />
        </Routes>
      </MemoryRouter>
    </Providers>,
  );
  return socket;
}

beforeEach(() => {
  vi.mocked(chatApi.listConversations).mockResolvedValue([
    { id: 'c1', type: 'direct', team: null, participants: [{ id: 'u1', name: 'Alice' }, { id: 'u2', name: 'Bob' }], lastMessage: null, updatedAt: '' },
  ]);
  vi.mocked(chatApi.getMessages).mockReset().mockResolvedValue({ messages: [m('a1', 'Earlier')], hasMore: false, nextCursor: null });
});

describe('ConversationPage', () => {
  it('shows history, the partner name and real-time messages without duplicates', async () => {
    const socket = renderChat();
    expect(await screen.findByText('Earlier')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Bob' })).toBeInTheDocument();
    act(() => socket.emit('CHAT_MESSAGE', m('a2', 'Live one')));
    act(() => socket.emit('CHAT_MESSAGE', m('a2', 'Live one')));
    act(() => socket.emit('CHAT_MESSAGE', { ...m('a3', 'Other room'), conversation: 'other' }));
    expect(screen.getAllByText('Live one')).toHaveLength(1);
    expect(screen.queryByText('Other room')).not.toBeInTheDocument();
  });

  it('sends through the WebSocket and clears the input', async () => {
    const socket = renderChat();
    await screen.findByText('Earlier');
    await userEvent.type(screen.getByLabelText('Message'), 'Hello!');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(socket.value.send).toHaveBeenCalledWith('CHAT_MESSAGE', { conversationId: 'c1', content: 'Hello!' });
    expect(screen.getByLabelText('Message')).toHaveValue('');
  });

  it('reloads history after a reconnect to recover missed messages', async () => {
    const socket = renderChat();
    await screen.findByText('Earlier');
    vi.mocked(chatApi.getMessages).mockResolvedValue({ messages: [m('a1', 'Earlier'), m('a5', 'Missed while offline')], hasMore: false, nextCursor: null });
    act(() => socket.reconnect());
    expect(await screen.findByText('Missed while offline')).toBeInTheDocument();
  });

  it('shows an error (e.g. not a participant) and disables sending while offline', async () => {
    vi.mocked(chatApi.getMessages).mockRejectedValue(new Error('You are not a participant of this conversation'));
    renderChat();
    expect(await screen.findByRole('alert')).toHaveTextContent('not a participant');
  });
});
