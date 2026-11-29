import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** Injects a restrictive CSP into production builds, allowing only the configured API/WS origins. */
function cspPlugin(apiUrl: string, wsUrl: string): Plugin {
  return {
    name: 'teampulse-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const origin = (u: string) => {
        try {
          return new URL(u).origin;
        } catch {
          return '';
        }
      };
      const wsOrigin = (() => {
        try {
          const u = new URL(wsUrl);
          return `${u.protocol}//${u.host}`;
        } catch {
          return '';
        }
      })();
      const csp = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data:",
        `connect-src 'self' ${origin(apiUrl)} ${wsOrigin}`.trim(),
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ');
      return html.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${csp}" />`);
    },
  };
}

// NOTE: intentionally no `server.proxy`. The browser talks to the API/WS origins directly.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), cspPlugin(env['VITE_API_BASE_URL'] ?? '', env['VITE_WS_URL'] ?? '')],
    server: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      globals: false,
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      env: { VITE_API_BASE_URL: 'http://api.test', VITE_WS_URL: 'ws://api.test/ws' },
    },
  };
});
