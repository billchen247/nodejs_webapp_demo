import { API_BASE_URL } from '../config/env';
import { ApiError, toApiError } from './apiError';
import { refreshAccessToken } from './authService';
import { tokenStore } from './tokenStore';

// Only these codes mean "your access token is the problem"; other 401s are real application errors.
const REFRESHABLE_CODES = new Set(['TOKEN_EXPIRED', 'INVALID_TOKEN', 'UNAUTHENTICATED']);

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = tokenStore.getAccessToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  return fetch(`${API_BASE_URL}${path}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

/** Authenticated request: on an auth 401, refresh once (shared) and retry exactly once. */
export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await send(path, opts);
  if (res.status === 401) {
    const err = await toApiError(res.clone());
    if (REFRESHABLE_CODES.has(err.code)) {
      await refreshAccessToken(); // throws (and ends the session) if the refresh token is rejected
      res = await send(path, opts); // single retry; no further refresh attempts
    }
  }
  if (!res.ok) throw await toApiError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export { ApiError };
