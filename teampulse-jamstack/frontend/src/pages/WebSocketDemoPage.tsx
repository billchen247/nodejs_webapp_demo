import { useEffect, useState, type FormEvent } from 'react';
import { useSocket } from '../hooks/useSocket';
import type { WsEnvelope } from '../types';

export function WebSocketDemoPage() {
  const socket = useSocket();
  const [text, setText] = useState('Hello TeamPulse');
  const [echo, setEcho] = useState<string | null>(null);
  const [events, setEvents] = useState<WsEnvelope[]>([]);

  useEffect(
    () =>
      socket.subscribe((m) => {
        if (m.type === 'DEMO_ECHO_RESPONSE') setEcho((m.payload as { message: string }).message);
        setEvents((prev) => [m, ...prev].slice(0, 20));
      }),
    [socket],
  );

  const send = (e: FormEvent) => {
    e.preventDefault();
    socket.send('DEMO_ECHO', { message: text });
  };
  const connected = socket.status === 'connected';

  return (
    <div className="page">
      <h1>WebSocket demo</h1>
      <section className="card">
        <dl className="details">
          <dt>Connection</dt>
          <dd data-testid="demo-status">{socket.status}</dd>
          <dt>Authenticated</dt>
          <dd data-testid="demo-auth">{connected ? 'yes' : 'no'}</dd>
          <dt>Reconnections</dt>
          <dd data-testid="demo-reconnects">{socket.reconnectCount}</dd>
          <dt>Last close</dt>
          <dd>{socket.lastClose ? `${socket.lastClose.code} ${socket.lastClose.reason}` : 'none'}</dd>
        </dl>
        <div className="form-actions">
          <button type="button" className="btn" onClick={socket.connect} disabled={socket.status !== 'disconnected'}>
            Connect
          </button>
          <button type="button" className="btn" onClick={socket.disconnect} disabled={socket.status === 'disconnected'}>
            Disconnect
          </button>
        </div>
      </section>
      <form className="card form" onSubmit={send}>
        <label>
          Echo message
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={!connected}>
          Send
        </button>
        <p>
          Received echo: <strong data-testid="echo-response">{echo ?? '—'}</strong>
        </p>
      </form>
      <section>
        <h2>Events</h2>
        <ul className="event-log" aria-label="Events">
          {events.length === 0 && <li className="muted">No events yet.</li>}
          {events.map((m) => (
            <li key={`${m.eventId}-${m.type}`}>
              <code>{m.type}</code> <span className="muted">{new Date(m.timestamp).toLocaleTimeString()}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
