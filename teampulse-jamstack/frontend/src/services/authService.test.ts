import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse } from '../test/helpers';
import { login, logout, onSessionEnded, refreshAccessToken, restoreSession } from './authService';
import { tokenStore } from './tokenStore';

const fetchMock = vi.fn();
beforeEach(() => {
  tokenStore.clear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('authService', () => {
  it('keeps the access token in memory and the refresh token in sessionStorage only', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { user: { id: '1', name: 'A', email: 'a@x.com' }, accessToken: 'acc', refreshToken: 'ref' }));
    const user = await login('a@x.com', 'pw');
    expect(user.name).toBe('A');
    expect(tokenStore.getAccessToken()).toBe('acc');
    expect(sessionStorage.getItem('teampulse.refreshToken')).toBe('ref');
    expect(JSON.stringify(localStorage)).not.toContain('acc');
    expect(JSON.stringify(sessionStorage)).not.toContain('acc');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://api.test/api/auth/login');
  });

  it('shares one refresh request between concurrent callers and rotates the token', async () => {
    tokenStore.setRefreshToken('old');
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'new-acc', refreshToken: 'new-ref' }));
    const [a, b, c] = await Promise.all([refreshAccessToken(), refreshAccessToken(), refreshAccessToken()]);
    expect([a, b, c]).toEqual(['new-acc', 'new-acc', 'new-acc']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('teampulse.refreshToken')).toBe('new-ref');
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body)).toEqual({ refreshToken: 'old' });
  });

  it('clears the session and notifies listeners when the refresh token is rejected', async () => {
    tokenStore.setRefreshToken('bad');
    tokenStore.setAccessToken('stale');
    const ended = vi.fn();
    const off = onSessionEnded(ended);
    fetchMock.mockResolvedValue(jsonResponse(401, { error: { code: 'INVALID_REFRESH_TOKEN', message: 'no' } }));
    await expect(refreshAccessToken()).rejects.toMatchObject({ status: 401 });
    expect(ended).toHaveBeenCalledTimes(1);
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(tokenStore.getRefreshToken()).toBeNull();
    off();
  });

  it('keeps the session on network errors so a retry is possible', async () => {
    tokenStore.setRefreshToken('keep');
    fetchMock.mockRejectedValue(new TypeError('network'));
    await expect(refreshAccessToken()).rejects.toThrow();
    expect(tokenStore.getRefreshToken()).toBe('keep');
  });

  it('restores a session only after a successful refresh, then loads the profile', async () => {
    expect(await restoreSession()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    tokenStore.setRefreshToken('r1');
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { accessToken: 'a2', refreshToken: 'r2' }))
      .mockResolvedValueOnce(jsonResponse(200, { user: { id: '1', name: 'A', email: 'a@x.com' } }));
    expect((await restoreSession())?.name).toBe('A');
    expect(fetchMock.mock.calls[1]?.[1].headers.Authorization).toBe('Bearer a2');
  });

  it('does not treat a stale refresh token as a valid session', async () => {
    tokenStore.setRefreshToken('stale');
    fetchMock.mockResolvedValue(jsonResponse(401, { error: { code: 'REFRESH_TOKEN_REVOKED', message: 'x' } }));
    expect(await restoreSession()).toBeNull();
    expect(tokenStore.getRefreshToken()).toBeNull();
  });

  it('logout revokes server-side and clears local state even if the server is down', async () => {
    tokenStore.setRefreshToken('r');
    tokenStore.setAccessToken('a');
    const ended = vi.fn();
    const off = onSessionEnded(ended);
    fetchMock.mockRejectedValue(new TypeError('offline'));
    await logout();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://api.test/api/auth/logout');
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(tokenStore.getRefreshToken()).toBeNull();
    expect(ended).toHaveBeenCalled();
    off();
  });
});
