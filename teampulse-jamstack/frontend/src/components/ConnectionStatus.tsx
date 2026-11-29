import { useSocket } from '../hooks/useSocket';

const LABEL = {
  connected: 'Live',
  connecting: 'Connecting',
  authenticating: 'Authenticating',
  reconnecting: 'Reconnecting',
  disconnected: 'Offline',
} as const;

export function ConnectionStatus() {
  const { status } = useSocket();
  return (
    <span className={`conn conn-${status}`} role="status" aria-label={`WebSocket ${LABEL[status]}`} data-testid="ws-status">
      <span className="conn-dot" aria-hidden="true" />
      {LABEL[status]}
    </span>
  );
}
