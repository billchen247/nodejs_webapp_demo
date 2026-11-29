// Access token: memory only. Refresh token: sessionStorage (per-tab session).
const REFRESH_KEY = 'teampulse.refreshToken';

let accessToken: string | null = null;

export const tokenStore = {
  getAccessToken: (): string | null => accessToken,
  setAccessToken(token: string | null): void {
    accessToken = token;
  },
  getRefreshToken: (): string | null => sessionStorage.getItem(REFRESH_KEY),
  setRefreshToken(token: string): void {
    sessionStorage.setItem(REFRESH_KEY, token);
  },
  clear(): void {
    accessToken = null;
    sessionStorage.removeItem(REFRESH_KEY);
  },
};
