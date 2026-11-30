# Deployment guide (JAMstack style)

Two independently deployed parts plus a database:

```mermaid
flowchart LR
  Dev[git push] --> CI[CI: install, test, build]
  CI -->|frontend/dist + VITE_* vars| CDN[Static host / CDN]
  CI -->|backend/dist, npm start| API[Node host with WebSocket support]
  CDN -. browser .-> API
  API --> DB[(MongoDB Atlas)]
```

**Hard requirement:** the API host must support long-lived WebSocket connections and a persistent Node process.
Vercel/Netlify *Functions*, Cloudflare Workers and Lambda do not fit. Host the frontend on any static host, and the API on
Render, Fly.io, Railway, a container platform (ECS/Cloud Run with session affinity and timeout raised) or a VM.

## Order of operations

The two sides need each other's URL, so deploy in this order:

1. **Database**: create a MongoDB Atlas cluster, a least-privilege DB user, and an IP/network allow-list (Render/Fly egress IPs, or `0.0.0.0/0` for a demo only).
2. **API**: deploy with a placeholder `CLIENT_ORIGIN`; note the public API URL.
3. **Frontend**: build with `VITE_API_BASE_URL=https://<api>` and `VITE_WS_URL=wss://<api>/ws`; note the frontend URL.
4. **API again**: set `CLIENT_ORIGIN` to the exact frontend origin (scheme + host, no trailing slash, no path) and redeploy/restart.
5. **Seed** (demo only) and **smoke test**.

## Configuration

| Variable | Where | Notes |
| --- | --- | --- |
| `NODE_ENV=production` | API | enables `trust proxy`, strict rate limits; blocks seeding |
| `PORT` | API | most platforms inject it |
| `MONGODB_URI` | API (secret) | Atlas SRV string |
| `CLIENT_ORIGIN` | API | exact origin; used for CORS **and** WS `Origin` check. Mismatch = CORS errors and WS `403` |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | API (secret) | >= 32 chars, must differ. Generate: `openssl rand -base64 48` |
| `ACCESS_TOKEN_EXPIRES_IN`, `REFRESH_TOKEN_EXPIRES_IN` | API | default `15m` / `7d` |
| `VITE_API_BASE_URL` | frontend build | no secrets here, ever |
| `VITE_WS_URL` | frontend build | must be `wss://` in production |
| `NODE_VERSION=22` | both | `.nvmrc` is 22 |

Rotating either JWT secret invalidates the corresponding tokens (users must log in again).

## Option A: Render (blueprint, in repo)

`render.yaml` defines a static site `teampulse-frontend` (SPA rewrite `/* -> /index.html`, security headers) and web service `teampulse-api` (health check `/health`, generated JWT secrets).

1. Push the repo, **New > Blueprint**, select `render.yaml`.
2. On `teampulse-api` set `MONGODB_URI` and `CLIENT_ORIGIN`.
3. On `teampulse-frontend` set `VITE_API_BASE_URL` and `VITE_WS_URL`, then **redeploy** (build-time vars).
4. Seed from your machine: `MONGODB_URI=<uri> npm run seed` (with `NODE_ENV` unset).

Free tier: the API sleeps after inactivity (first request 30-60 s) and sockets drop on spin-down; the client reconnects automatically.

## Option B: Netlify or Vercel (frontend) + any Node host (API)

Build settings:

| Setting | Value |
| --- | --- |
| Base / root | repo root (npm workspaces) |
| Build command | `npm ci && npm run build -w frontend` |
| Publish directory | `frontend/dist` |
| Node | 22 |
| Env vars | `VITE_API_BASE_URL`, `VITE_WS_URL` |

Netlify `netlify.toml`:

```toml
[build]
  command = "npm ci && npm run build -w frontend"
  publish = "frontend/dist"
[build.environment]
  NODE_VERSION = "22"
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "DENY"
    Referrer-Policy = "no-referrer"
    Strict-Transport-Security = "max-age=63072000; includeSubDomains"
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

Vercel `vercel.json` (set Output Directory `frontend/dist` in project settings):

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    { "source": "/(.*)", "headers": [
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "X-Frame-Options", "value": "DENY" },
      { "key": "Referrer-Policy", "value": "no-referrer" }
    ]},
    { "source": "/assets/(.*)", "headers": [
      { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
    ]}
  ]
}
```

Do not use the platform's functions or proxy rewrites to reach the API; the browser must call the API origin directly (the CSP `connect-src` allows only that origin, and rewrites would not carry WebSocket upgrades).

## Option C: S3 + CloudFront (frontend)

1. `npm ci && npm run build -w frontend`; `aws s3 sync frontend/dist s3://<bucket> --delete`.
2. Serve through CloudFront with Origin Access Control (bucket stays private).
3. Custom error responses: `403` and `404` -> `/index.html` with status `200` (SPA fallback).
4. Response headers policy with the security headers above; long cache for `/assets/*`, `no-cache` for `index.html`.
5. After each deploy, invalidate `/index.html`.

## API as a container (Fly.io, Cloud Run, ECS, VM)

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci -w backend
COPY backend backend
RUN npm run build -w backend

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY backend/package.json backend/
RUN npm ci -w backend --omit=dev
COPY --from=build /app/backend/dist backend/dist
USER node
EXPOSE 3000
CMD ["npm", "run", "start", "-w", "backend"]
```

Notes: `package-lock.json` is git-ignored in this repo, so commit it (or drop it from the `COPY`) before building images or relying on `npm ci`.
Set the platform health check to `GET /health`. Raise idle/request timeouts above the 30 s heartbeat interval (Cloud Run: max request timeout, session affinity on).
Run exactly **one instance** until a pub/sub backplane exists.

## Custom domains (recommended)

Put both under one registrable domain, e.g. `app.example.com` (frontend) and `api.example.com` (API). Then:
set `CLIENT_ORIGIN=https://app.example.com`, `VITE_API_BASE_URL=https://api.example.com`, `VITE_WS_URL=wss://api.example.com/ws`.
Same-site domains also make a future move to an `HttpOnly` refresh cookie possible.

## CI/CD sketch (GitHub Actions)

```yaml
name: ci
on: [push, pull_request]
jobs:
  test-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: npm }
      - run: npm ci
      - run: npm test
      - run: npm run build
        env:
          VITE_API_BASE_URL: https://api.example.com
          VITE_WS_URL: wss://api.example.com/ws
```

Deploy on merge to `main` through the platform's git integration (Render/Netlify/Vercel auto-deploy) or a deploy step.
Run `npm run test:e2e` as a separate job (needs Playwright browsers).

## Smoke test checklist

- [ ] `curl https://<api>/health` -> `{"status":"ok","db":"up"}`
- [ ] Frontend loads; deep link (e.g. `/chat`) reloads without 404
- [ ] Browser devtools: no CORS errors; CSP has no violations
- [ ] Login succeeds; **WebSocket demo** page shows *Authenticated*
- [ ] Echo round-trip works; chat message appears in a second browser/user in real time
- [ ] Wait past access-token expiry (or set `ACCESS_TOKEN_EXPIRES_IN=10s` on a staging API): reconnect counter increments and the session survives
- [ ] Response headers on the frontend include `X-Content-Type-Options`, `X-Frame-Options`

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| API exits at boot with "Invalid environment configuration" | missing/short/identical JWT secrets, bad `CLIENT_ORIGIN` or `MONGODB_URI` |
| Browser CORS error | `CLIENT_ORIGIN` differs from the real frontend origin (trailing slash, `http` vs `https`, `www`) |
| WS fails immediately with `403` | same origin mismatch (checked on upgrade) |
| WS closes `1008` right after connect | expired/invalid token; repeated failures log the user out by design |
| Frontend calls `localhost` or throws "VITE_... is not set" | variables missing at **build** time; set them and redeploy |
| Blocked by CSP `connect-src` | `VITE_*` values at build do not match the API actually called |
| Rate limit hits for all users | `trust proxy` not applied (`NODE_ENV` not `production`), so all traffic shares the proxy IP |
| Real-time events missing with 2+ instances | in-memory registry; scale to 1 or add the backplane |
| Atlas connection timeout (10 s) | network allow-list missing the API host's egress IPs |

## Rollback

Static host: redeploy a previous build (Netlify/Vercel/Render keep immutable deploys). API: roll back to the previous image/commit; there are no schema migrations to reverse (Mongoose indexes are additive). Keep API changes backward compatible with the currently deployed frontend, because the two roll out independently.
