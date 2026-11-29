import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse } from '../test/helpers';
import { apiRequest } from './apiClient';
import { onSessionEnded } from './authService';
import { tokenStore } from './tokenStore';

const fetchMock = vi.fn();
const expired = () => jsonResponse(401, { error: { code: 'TOKEN_EXPIRED', message: 'expired' } });

beforeEach(() => {
  tokenStore.clear();
  tokenStore.setAccessToken('old-acc');
  tokenStore.setRefreshToken('old-ref');
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const auth = (call: unknown[]) => (call[1] as { headers: Record<string, string> }).headers['Authorization'];

describe('apiClient', () => {
  it('attaches the bearer token and parses JSON', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { ok: true }));
    expect(await apiRequest('/api/tasks')).toEqual({ ok: true });
    expect(auth(fetchMock.mock.calls[0] as unknown[])).toBe('Bearer old-acc');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://api.test/api/tasks');
  });

  it('refreshes once on an expired token and retries the original request once', async () => {
    fetchMock.mockImplementation(async (url: string, init: { headers: Record<string, string> }) => {
      if (url.endsWith('/api/auth/refresh')) return jsonResponse(200, { accessToken: 'new-acc', refreshToken: 'new-ref' });
      return init.headers['Authorization'] === 'Bearer new-acc' ? jsonResponse(200, { tasks: [] }) : expired();
    });
    expect(await apiRequest('/api/tasks')).toEqual({ tasks: [] });
    const urls = fetchMock.mock.calls.map((c) => c[0]);
    expect(urls).toEqual(['http://api.test/api/tasks', 'http://api.test/api/auth/refresh', 'http://api.test/api/tasks']);
  });

  it('uses a single refresh for many concurrent expired requests', async () => {
    fetchMock.mockImplementation(async (url: string, init: { headers: Record<string, string> }) => {
      if (url.endsWith('/api/auth/refresh')) return jsonResponse(200, { accessToken: 'new-acc', refreshToken: 'new-ref' });
      return init.headers['Authorization'] === 'Bearer new-acc' ? jsonResponse(200, { ok: 1 }) : expired();
    });
    await Promise.all([apiRequest('/api/a'), apiRequest('/api/b'), apiRequest('/api/c')]);
    expect(fetchMock.mock.calls.filter((c) => String(c[0]).endsWith('/api/auth/refresh'))).toHaveLength(1);
  });

  it('does not refresh for non-authentication 401 codes', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: { code: 'INVALID_CREDENTIALS', message: 'nope' } }));
    await expect(apiRequest('/api/whatever')).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not loop when the retry is still unauthorized', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith('/api/auth/refresh') ? jsonResponse(200, { accessToken: 'n', refreshToken: 'r' }) : expired(),
    );
    await expect(apiRequest('/api/tasks')).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(3); // request, refresh, single retry
  });

  it('ends the session when the refresh fails', async () => {
    const ended = vi.fn();
    const off = onSessionEnded(ended);
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith('/api/auth/refresh') ? jsonResponse(401, { error: { code: 'INVALID_REFRESH_TOKEN', message: 'x' } }) : expired(),
    );
    await expect(apiRequest('/api/tasks')).rejects.toMatchObject({ status: 401 });
    expect(ended).toHaveBeenCalledTimes(1);
    expect(tokenStore.getRefreshToken()).toBeNull();
    off();
  });

  it('surfaces other API errors with their message', async () => {
    fetchMock.mockResolvedValue(jsonResponse(403, { error: { code: 'FORBIDDEN', message: 'Not a member' } }));
    await expect(apiRequest('/api/tasks/1')).rejects.toMatchObject({ status: 403, message: 'Not a member' });
  });

  it('handles 204 responses', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    expect(await apiRequest('/api/tasks/1', { method: 'DELETE' })).toBeUndefined();
  });
});
