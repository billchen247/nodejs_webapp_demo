import { API_BASE_URL } from '../config/env';
import type { User } from '../types';
import { ApiError, toApiError } from './apiError';
import { tokenStore } from './tokenStore';

type Listener = () => void;
const sessionEndedListeners = new Set<Listener>();
let refreshPromise: Promise<string> | null = null;

/** Subscribe to "session is over" events (refresh failed or logout). Returns an unsubscribe fn. */
export function onSessionEnded(listener: Listener): () => void {
  sessionEndedListeners.add(listener);
  return () => sessionEndedListeners.delete(listener);
}

function endSession(): void {
  tokenStore.clear();
  sessionEndedListeners.forEach((l) => l());
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await toApiError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function login(email: string, password: string): Promise<User> {
  const data = await post<{ user: User; accessToken: string; refreshToken: string }>('/api/auth/login', {
    email,
    password,
  });
  tokenStore.setAccessToken(data.accessToken);
  tokenStore.setRefreshToken(data.refreshToken);
  return data.user;
}

/**
 * Exchanges the stored refresh token for a new pair. Concurrent callers share one request.
 * Clears the session when the server rejects the token; network/server errors keep it so a retry is possible.
 */
export function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  const refreshToken = tokenStore.getRefreshToken();
  if (!refreshToken) {
    return Promise.reject(new ApiError(401, 'NO_REFRESH_TOKEN', 'No refresh token'));
  }
  refreshPromise = (async () => {
    try {
      const data = await post<{ accessToken: string; refreshToken: string }>('/api/auth/refresh', { refreshToken });
      tokenStore.setAccessToken(data.accessToken);
      tokenStore.setRefreshToken(data.refreshToken);
      return data.accessToken;
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 429) endSession();
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

/** Restores a session after a page load: never trusts the mere presence of a refresh token. */
export async function restoreSession(): Promise<User | null> {
  if (!tokenStore.getRefreshToken()) return null;
  try {
    await refreshAccessToken();
    const { apiRequest } = await import('./apiClient');
    const data = await apiRequest<{ user: User }>('/api/auth/me');
    return data.user;
  } catch {
    return null;
  }
}

/** Revokes the server-side session (best effort), then clears local state. */
export async function logout(): Promise<void> {
  const refreshToken = tokenStore.getRefreshToken();
  try {
    if (refreshToken) await post('/api/auth/logout', { refreshToken });
  } catch {
    // Local sign-out must succeed even if the server is unreachable.
  } finally {
    endSession();
  }
}
