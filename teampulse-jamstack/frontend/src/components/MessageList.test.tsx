import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../types';
import { MessageList } from './MessageList';

const msg = (id: string, sender: string, content: string): ChatMessage => ({
  id, conversation: 'c1', sender: { id: sender, name: sender === 'u1' ? 'Alice' : 'Bob' }, content, createdAt: '2026-01-01T10:00:00Z',
});

describe('MessageList', () => {
  it('renders messages with sender, content and timestamp', () => {
    render(<MessageList currentUserId="u1" messages={[msg('1', 'u1', 'Hi Bob'), msg('2', 'u2', 'Hello Alice')]} />);
    expect(screen.getByText('Hi Bob')).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(document.querySelectorAll('time')).toHaveLength(2);
  });
  it('renders message content as text, not HTML', () => {
    render(<MessageList currentUserId="u1" messages={[msg('1', 'u2', '<img src=x onerror=alert(1)>')]} />);
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });
});
