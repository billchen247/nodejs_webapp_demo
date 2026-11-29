import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeSocket, Providers } from '../test/helpers';
import type { WsStatus } from '../types';
import { ConnectionStatus } from './ConnectionStatus';

describe('ConnectionStatus', () => {
  it.each<[WsStatus, string]>([
    ['connected', 'Live'],
    ['reconnecting', 'Reconnecting'],
    ['disconnected', 'Offline'],
    ['authenticating', 'Authenticating'],
  ])('renders %s as %s', (status, label) => {
    render(
      <Providers socket={makeSocket(status).value}>
        <ConnectionStatus />
      </Providers>,
    );
    expect(screen.getByTestId('ws-status')).toHaveTextContent(label);
    expect(screen.getByTestId('ws-status')).toHaveClass(`conn-${status}`);
  });
});
