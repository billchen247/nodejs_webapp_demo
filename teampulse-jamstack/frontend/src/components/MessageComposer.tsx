import { useState, type FormEvent } from 'react';

export function MessageComposer({ disabled, onSend }: { disabled: boolean; onSend: (content: string) => boolean }) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    if (onSend(content)) setText('');
  };
  return (
    <form className="composer" onSubmit={submit}>
      <input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Write a message..." />
      <button type="submit" className="btn btn-primary" disabled={disabled}>
        Send
      </button>
    </form>
  );
}
