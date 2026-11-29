# Deployment Guide

**Not verified:** no real deployment of either provider was performed during development. The steps below are derived
from the configuration in this repo and the providers' documentation; follow them on a staging environment first.

The React app is a static bundle (`npm run build` -> `dist/`). It is a single-page app using `BrowserRouter`, so the host
must serve `index.html` for every unknown path.

## Build-time configuration

Vite inlines `VITE_*` variables at build time; changing `.env` requires a rebuild. Use separate env files per target
(`.env.mern.example`, `.env.firebase.example`).

## A. Firebase provider (Hosting + Auth + Firestore)

1. Create a Firebase project; enable Email/Password and Google (Authentication -> Sign-in method).
2. Add your production domain(s) to Authentication -> Settings -> **Authorized domains** (needed for Google popup).
3. Create Firestore, then `npx firebase deploy --only firestore:rules,firestore:indexes`.
4. For TOTP: upgrade to Identity Platform (billing required) and enable TOTP MFA. Check current pricing.
5. `.env` with `VITE_BACKEND=firebase`, `VITE_USE_FIREBASE_EMULATOR=false` and the real `VITE_FIREBASE_*` values.
6. `npm run build && npx firebase deploy --only hosting`.
   `firebase.json` rewrites `**` to `/index.html`, so deep links (`/projects/abc`) survive refresh.
7. Recommended: enable App Check, email-enumeration protection, set a budget alert, and consider requiring
   `email_verified` in the rules.
8. Smoke test: register, verify email, create a todo, confirm another account cannot read it (try in the Rules Playground).

## B. MERN provider

Frontend: host `dist/` over HTTPS on any static host/CDN with SPA fallback (examples: nginx `try_files $uri /index.html;`,
Netlify `/* /index.html 200`). Set `VITE_BACKEND=mern`, `VITE_MERN_API_URL=https://api.example.com` at build time.

Backend (unchanged code, configuration only):

| Setting | Requirement |
|---|---|
| `NODE_ENV=production` | Makes the auth cookie `Secure`. Requires HTTPS end to end (terminate TLS at the proxy and trust it as the backend needs). |
| Client origin (`CLIENT_ORIGIN`) | Exactly the frontend origin, e.g. `https://app.example.com`. CORS uses credentials, so wildcard origins will not work. |
| JWT secret | Long random value in the host's secret manager, never in git. |
| MongoDB | Managed instance with auth, network restrictions and backups. |

### Cookie, SameSite and CSRF, as they apply here

- The cookie is `HttpOnly; SameSite=Lax`. On a **different site** (for example `app.example.com` + `api.other.com`) a Lax
  cookie is not sent on cross-site XHR/fetch; same-site (sibling subdomains of one registrable domain) is fine.
- The backend ignores the cookie anyway; the app authenticates with the `X-Auth-Token` header from memory. So SameSite
  does not break login, and cross-site forged requests cannot authenticate (a browser will not attach a custom header).
- Consequences to accept: sessions end on reload and after 15 minutes; XSS on the frontend origin can use the token. Set a
  strict CSP and security headers at the host.
- If the backend is later fixed to read cookies, prefer same-site deployment with `SameSite=Lax`/`Strict`, add CSRF
  protection for cookie-authenticated state-changing routes, and delete the in-memory token logic.

### Firebase Hosting in front of a MERN API?

You can host the static MERN-mode bundle anywhere, including Firebase Hosting, but that does not make it a Firebase deployment: the data and auth are still the Express API.

## CI suggestions

Run `npm run typecheck`, `npm test -- --run`, `npm run build`; integration/e2e jobs need Java (Firebase) and the ability to
download a MongoDB binary (MERN). Playwright needs `npx playwright install chromium`. See [TEST_RESULTS.md](TEST_RESULTS.md).

## Rollback and ops

Firebase Hosting keeps release history (roll back in the console). Rules are versioned in git - deploy them with the
frontend. For MERN, keep the previous `dist/` build and a database backup before releases.
