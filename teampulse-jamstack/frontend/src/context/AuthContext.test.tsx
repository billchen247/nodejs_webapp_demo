import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../hooks/useAuth';
import { tokenStore } from '../services/tokenStore';
import { jsonResponse } from '../test/helpers';
import { AuthProvider } from './AuthContext';

function Probe() {
  const { user, loading, logout } = useAuth();
  return (
    <div>
      <span data-testid="state">{loading ? 'loading' : (user?.name ?? 'anonymous')}</span>
      <button onClick={() => void logout()}>logout</button>
    </div>
  );
}
const fetchMock = vi.fn();
beforeEach(() => {
  tokenStore.clear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('AuthProvider', () => {
  it('is anonymous without a refresh token', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('restores the session through the refresh flow and logs out', async () => {
    tokenStore.setRefreshToken('r1');
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { accessToken: 'a2', refreshToken: 'r2' }))
      .mockResolvedValueOnce(jsonResponse(200, { user: { id: '1', name: 'Alice', email: 'a@x.com' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByTestId('state')).toHaveTextContent('loading');
    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(tokenStore.getAccessToken()).toBe('a2');

    await act(async () => screen.getByText('logout').click());
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(sessionStorage.getItem('teampulse.refreshToken')).toBeNull();
    expect(fetchMock.mock.calls[2]?.[0]).toBe('http://api.test/api/auth/logout');
  });

  it('becomes anonymous when the stored refresh token is invalid', async () => {
    tokenStore.setRefreshToken('dead');
    fetchMock.mockResolvedValue(jsonResponse(401, { error: { code: 'INVALID_REFRESH_TOKEN', message: 'x' } }));
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
  });
});
