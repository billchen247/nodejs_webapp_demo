# React + Interchangeable MERN / Firebase Backends (with Firebase TOTP MFA)

A student-friendly React + TypeScript app that runs against **two different backends with the same UI**:

1. the **existing MERN backend** (`../backend`: Express 5 + MongoDB/Mongoose + JWT) - **unchanged**;
2. **Firebase** (Authentication + Cloud Firestore + Security Rules), including Google sign-in, email verification,
   password reset and TOTP multi-factor authentication.

You pick the backend with one environment variable. No component or page changes.

> **Honest status.** Everything described here is implemented. What has and has not been *verified* is listed in
> [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) (the only place test counts live). The headline caveat: **TOTP MFA has
> not been verified against a real Firebase project** (the Auth emulator cannot do TOTP). A manual procedure is provided
> but has not been run.

## Deviations from the original requirements (read this first)

| # | Requirement | What actually happens | Why |
|---|---|---|---|
| 1 | MERN auth must be **cookie-only**; React must **ignore `X-Auth-Token`** | The React app keeps the JWT **in memory only** (never `localStorage`/`sessionStorage`) and sends it in the `X-Auth-Token` header. `withCredentials: true` is still set. | The unmodified backend's `requireAuth` reads **only** `X-Auth-Token` (it reads the cookie but then ignores it: `const token = token_from_custom_field`). A cookie-only request gets `401`. The backend must not change, so this is the only way MERN can work. |
| 1b | (consequence) | A **page reload loses the MERN session**: the in-memory token is gone, `/api/profile` returns 401, the user lands on `/login`. | Same cause. Tokens also expire after 15 minutes. |
| 2 | Firebase | `firebase` is `^11` (not 10). | `TotpMultiFactorGenerator` is a v11 API. `@firebase/rules-unit-testing` is `^4` for compatibility. |
| 3 | MERN integration tests use a "separate test database" | They use an **in-memory MongoDB** (`mongodb-memory-server`), not a Docker container. | Docker Desktop in the dev environment required an organization sign-in. |
| 4 | Playwright cross-browser | Chromium (Desktop Chrome) only. | Only Chromium is installed. |
| 5 | Firebase MFA tests "in the emulator where supported" | TOTP is **not** supported by the Auth emulator, so those 6 e2e tests are skipped and covered by mocked/unit tests + a manual procedure. | Emulator limitation (verified). |
| 6 | Port | `VITE_MERN_API_URL` defaults to `http://localhost:4000`. | The backend's `PORT` defaults to 4000. |

Backend behaviour discovered while integrating (not changed, because the backend is off-limits) - see
[docs/AUTH_SECURITY_EVALUATION.md](docs/AUTH_SECURITY_EVALUATION.md):

- `GET/PATCH/DELETE /api/todos/:id` and `/api/projects/:id` do **not** check ownership: any logged-in user can access any
  record by id. Only the list and create endpoints are owner-scoped.
- The OpenAPI spec advertises cookie auth; the implementation does not honour it.

## Learning objectives

1. Compare authentication providers (existing JWT-cookie API vs. Firebase email/password vs. Google vs. MFA).
2. Understand Firebase Authentication features and limits.
3. Integrate Firebase auth + Firestore + Security Rules behind the same interfaces as an existing backend.
4. Understand 2FA/MFA, factors, TOTP, SMS vs authenticator apps, and recovery risks.
5. Implement TOTP MFA with Firebase (enrollment, challenge, unenrollment, reauthentication).
6. Assess the system with unit, integration and end-to-end tests plus security and UX evaluation.

Evidence per outcome, with honest status: [docs/LEARNING_OUTCOMES.md](docs/LEARNING_OUTCOMES.md).

## Architecture

```text
                    React UI (pages + components)
                              |
                 depends ONLY on interfaces + domain types
                              v
        +-------------------------------------------------+
        |  AuthContext (src/app)  ->  useAuth(), hooks    |
        +-------------------------------------------------+
                              |  BackendServices { auth, todos, projects, capabilities, mfa? }
                              v
                  providerFactory.createServices()   <-- VITE_BACKEND = mern | firebase
                     /                          \
        MERN adapter                              Firebase adapter
   apiClient (Axios, in-memory               firebaseAuthService, firebaseMfaService,
   X-Auth-Token, withCredentials)            Todo/Project repositories (Firestore)
   mernAuthService, Todo/Project repos
              |                                          |
   Express 5 + MongoDB (unchanged)            Firebase Auth + Firestore + Security Rules
```

- **Repository pattern**: `TodoRepository` / `ProjectRepository` hide *how* data is stored.
- **Adapter pattern**: the MERN and Firebase classes adapt very different APIs to the same interfaces and the same
  domain types (`User`, `Todo`, `Project`, ...). IDs (`_id`/doc id -> `id`) and timestamps (ISO strings) are normalized.
- **Dependency inversion**: components import interfaces (`src/domain/interfaces`) and the `useAuth()` hook - never Axios or
  the Firebase SDK. Only `src/services/**` knows about them. Tests inject fake services into `AuthProvider`.
- **MFA is a separate capability**: `BackendServices.mfa` exists only for Firebase. The MERN `AuthService` is not
  polluted with MFA methods; the UI checks `capabilities.supportsMfa`.

### Backend provider vs. authentication provider

`VITE_BACKEND` selects the **whole bundle** (auth + data) - `mern` or `firebase`. Within the Firebase bundle there are
several *authentication methods* (email/password, Google, optional TOTP second factor). They are chosen by the user at
runtime, not by configuration. There is deliberately no "Firebase auth + MERN data" mix: the MERN API only trusts its own
JWTs, and Firestore rules only trust Firebase ID tokens.

## Folder structure

```text
reactwithfirebase/
  src/
    app/            App.tsx, router.tsx (BrowserRouter), AuthContext.tsx
    components/
      common/       Loading, ErrorMessage, EmptyState, FormField, StatusMessage, ProtectedRoute, PublicOnlyRoute
      layout/       Header, DashboardSummary
      auth/         LoginForm, RegisterForm, GoogleSignInButton, EmailVerificationBanner, PasswordResetForm, MfaCodeInput
      todos/        TodoList, TodoItem, TodoForm, TodoProgress
      projects/     ProjectList, ProjectCard, ProjectForm, ProjectDetails
      security/     MfaStatus, EnrolledFactorsList, MfaFactorsManager, TotpEnrollment, ReauthDialog, ConfirmDialog
    pages/          Login, Register, PasswordReset, MfaChallenge, Dashboard, Todos, Projects, ProjectDetails,
                    Account, SecuritySettings, MfaEnrollment, NotFound
    domain/         types/ and interfaces/  (the contract shared by both providers)
    services/
      providerFactory.ts
      mern/         apiClient, mappers, mernAuthService, mernTodoRepository, mernProjectRepository
      firebase/     firebaseConfig, firebaseAuthService, firebaseMfaService, firebaseErrors, firebaseUserMapper,
                    firebaseTodoRepository, firebaseProjectRepository
    hooks/          useAuth, useMfa, useTodos, useProjects, useProject, useReauthRetry
    utils/          timestamps
    tests/          unit + component tests (Vitest)
  tests/integration/{mern,firebase}/   integration tests
  e2e/{mern,firebase,shared}/          Playwright specs
  scripts/          mern-test-env.mjs, test-firebase-integration.sh, firebase-emulators-for-e2e.sh
  docs/             learning material, evaluations, deployment, test results
  firestore.rules, firebase.json, firestore.indexes.json
```

Routes: `/login`, `/login/mfa`, `/register`, `/reset-password`, `/dashboard`, `/todos`, `/projects`,
`/projects/:projectId`, `/account`, `/account/security`, `/account/security/mfa`, `*` (not found).

## Technology stack

React 19, TypeScript (strict), Vite 6, React Router 7 (`BrowserRouter`, normal paths), Axios (MERN only), Firebase Web SDK 11
(Auth + Firestore), `qrcode` (enrollment QR), Vitest + React Testing Library + user-event, `@firebase/rules-unit-testing`,
Playwright, `mongodb-memory-server` (test only), Firebase Emulator Suite.

## Setup

Requirements: Node >= 22.6. Java (for Firebase emulators). The backend dependencies installed for MERN work.

```bash
cd reactwithfirebase
npm install
cp .env.example .env        # then edit
```

### Environment variables

| Variable | Meaning |
|---|---|
| `VITE_BACKEND` | `mern` or `firebase`. Anything else shows a clear error at startup. |
| `VITE_MERN_API_URL` | Backend base URL, default `http://localhost:4000` (the backend's default `PORT`). |
| `VITE_FIREBASE_*` | Web app config from the Firebase console (`PROJECT_ID`, `API_KEY`, `AUTH_DOMAIN`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`). The API key is not a secret, but do not commit real ones. `.env` is git-ignored. |
| `VITE_USE_FIREBASE_EMULATOR` | `true` -> Auth emulator on `localhost:9099`, Firestore on `localhost:8080`. |

Ready-made templates: `.env.mern.example`, `.env.firebase.example`.

### Run with the existing MERN backend

```bash
# terminal 1 - the existing backend (needs MongoDB; see ../backend)
cd ../backend && npm install && npm run dev      # http://localhost:4000
# terminal 2
# .env: VITE_BACKEND=mern  VITE_MERN_API_URL=http://localhost:4000
npm run dev                                      # http://localhost:5173
```

The backend allows the origin in its `CLIENT_ORIGIN` setting (default `http://localhost:5173`) with credentials, and exposes
the `X-Auth-Token` header. Remember: reloading the page logs MERN users out (see deviations).

### Run with Firebase

Local, no Firebase account needed (emulators):

```bash
npx firebase emulators:start --only auth,firestore --project demo-todo-app
# .env: VITE_BACKEND=firebase  VITE_USE_FIREBASE_EMULATOR=true  VITE_FIREBASE_PROJECT_ID=demo-todo-app
#       VITE_FIREBASE_API_KEY=demo-api-key  VITE_FIREBASE_AUTH_DOMAIN=localhost
npm run dev
```

The emulator UI is at http://localhost:4001. Verification and reset "emails" appear in the Auth emulator UI instead of being
sent. **TOTP MFA cannot be tried in the emulator.**

Real Firebase project:

1. Firebase console -> create a project -> add a Web app -> copy the config into `.env`.
2. Authentication -> Sign-in method -> enable **Email/Password**.
3. Enable **Google**: same page -> Google -> Enable -> choose a support email -> Save. Add `localhost` (and your hosting
   domain) under Authentication -> Settings -> Authorized domains.
4. Create the Firestore database (production mode), then deploy rules: `npx firebase deploy --only firestore:rules`.
5. **TOTP MFA**: upgrade Authentication to **Identity Platform** (requires a billing account - check current pricing and
   limits in the Firebase docs), then Authentication -> Settings -> Multi-factor authentication -> enable and turn on
   **TOTP**. Without this, MFA enrollment fails with an operation-not-allowed style error.
6. Copy `.firebaserc.example` to `.firebaserc` and set your project id.

## Authentication explained

- **Authentication** = proving who you are. **Authorization** = deciding what you may do. **Email verification** = proving
  you control an email address (not a second factor). **MFA** = requiring two or more *different kinds* of proof.
- **MERN**: `POST /api/auth/login` verifies a scrypt-hashed password and issues a 15-minute HS256 JWT, delivered as an
  HttpOnly `token` cookie *and* an `X-Auth-Token` header. Every `/api/todos|projects|profile` call needs the header; the
  server derives the user id from the token and filters list queries by it. See deviations for what React does.
- **Firebase**: the SDK signs the user in and keeps the session; `onAuthStateChanged` drives `AuthContext`. Firestore Security
  Rules read `request.auth.uid` and compare it with the `{userId}` in the document path.
- **Route guards in React are a UX feature, not security.** Anyone can edit client code. Real protection is the MERN
  `requireAuth` middleware and Firestore Security Rules.

### Provider comparison

| Topic | MERN REST API | Firebase |
|---|---|---|
| Authentication | Existing Express API, scrypt passwords, JWT (cookie + header) | Firebase Authentication |
| API communication | HTTP REST (Axios) | Firebase SDK |
| Data storage | MongoDB/Mongoose | Cloud Firestore |
| Backend implementation | Existing Express server (you run it) | Firebase managed services |
| Security | Express middleware, per-route checks (gaps noted above) | Firebase Auth + Security Rules |
| MFA | Not implemented (backend intentionally unchanged) | TOTP via Identity Platform |
| Email verification / reset / Google | Not available | Built in |
| Session | 15-min JWT; held in memory by React; lost on reload | SDK-managed, persists across reloads |
| Frontend abstraction | MERN adapter | Firebase adapter |

Trade-offs, strengths and limits of each (integration effort, UX, who is responsible for security, scaling, vendor
lock-in): [docs/AUTHENTICATION_PROVIDER_COMPARISON.md](docs/AUTHENTICATION_PROVIDER_COMPARISON.md).

## Firebase authentication features

Email/password register + login + logout; verification email on registration with a banner and an "I have verified"
refresh; password reset page (`/reset-password`); Google sign-in (popup; handles cancel, popup errors, and
account-exists-with-different-credential); account page (email, verified status, providers, MFA status, factors);
security page; auth-state subscription via `onAuthStateChanged`.

## 2FA / MFA / TOTP in this project

Concepts (factors, 1FA vs 2FA vs MFA, why two passwords are not 2FA, SMS vs authenticator apps, TOTP, recovery):
[docs/MFA_LEARNING.md](docs/MFA_LEARNING.md). Diagrams: [docs/AUTHENTICATION_FLOW_DIAGRAMS.md](docs/AUTHENTICATION_FLOW_DIAGRAMS.md).

**Enrollment** (`/account/security/mfa`, Firebase only): email must be verified -> start enrollment -> (reauthenticate
if the session is old) -> Firebase generates a TOTP secret in memory -> QR code + manual key shown -> user scans and types
the 6-digit code -> Firebase verifies and stores the factor. Secrets are never written to Firestore.

**Sign-in**: password login -> Firebase throws `auth/multi-factor-auth-required` -> the adapter raises `MfaRequiredError`
carrying the resolver -> `AuthContext` stores it as `pendingMfa` and the user is **not authenticated** -> `/login/mfa` ->
valid code -> `resolver.resolveSignIn` -> signed in. Firebase enforces the challenge server-side; there is no
frontend-only flag.

**Unenrollment**: security page -> Remove -> confirmation -> reauthentication if required (password or Google, plus a
TOTP code if one is enrolled) -> Firebase removes the factor.

**Recovery**: Firebase TOTP provides **no recovery codes**. A user who loses their authenticator must be handled through
account-management processes (for example an admin/Firebase console action after identity verification). We do not
implement any frontend bypass, and never should. See the recovery section of `MFA_LEARNING.md`.

MERN users see the supported features and an explanation that MFA is not implemented; no MFA controls are shown.

## Firebase data model and security rules

```text
users/{userId}/todos/{todoId}      { title, completed, createdAt, updatedAt }
users/{userId}/projects/{projectId} { name, description, createdAt, updatedAt }
```

Ownership is structural: the path contains the owner's uid and the rules require `request.auth.uid == userId`. There is no
client-writable `ownerId`, so ownership cannot be reassigned. Rules also whitelist exact fields, check types and sizes
(title <= 200, name <= 120, description <= 2000) and forbid changing `createdAt`. Everything else is denied. This mirrors
the MERN behaviour "each user sees only their own todos/projects" - and is stricter, because the MERN `/:id` routes lack the
ownership check. See `firestore.rules` and the 11 rules tests.

## Testing

Everything below is documented with current results in [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md).

```bash
npm test -- --run                  # unit + component tests (no backend, no Firebase)
npm run test:integration:mern      # spins up in-memory Mongo + the unmodified backend on :4100
npm run test:integration:firebase  # firebase emulators:exec (Auth + Firestore) -> rules + adapter tests
npm run e2e:mern                   # Playwright against the isolated MERN stack (Vite :5183, API :4100)
npm run e2e:firebase               # Playwright against emulators (Vite :5193)
npm run typecheck && npm run lint && npm run build
```

First time only: `npx playwright install chromium`. Emulator tests need Java. Real TOTP MFA needs the manual procedure in
[docs/MFA_MANUAL_TEST_PROCEDURE.md](docs/MFA_MANUAL_TEST_PROCEDURE.md) on a **dedicated test project** - never use
production accounts or data.

## Deployment

Full guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Summary:

- **MERN**: serve `dist/` over HTTPS anywhere (static host/CDN) with SPA fallback to `index.html`; set `VITE_MERN_API_URL`
  at build time; the backend's `CLIENT_ORIGIN` must equal the frontend origin and the backend must run with
  `NODE_ENV=production` (that makes its cookie `Secure`; it is already `HttpOnly` and `SameSite=Lax`). Because React uses the
  header, the cookie's SameSite setting does not block the app, but it also means CSRF is not the main concern for header
  authentication - XSS is (any script on the page could read the in-memory token).
- **Firebase**: `npm run build && npx firebase deploy`. `firebase.json` already rewrites all paths to `/index.html` so
  `/todos`, `/projects/...` work after refresh; it also deploys the Firestore rules.

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Blank page or "Invalid VITE_BACKEND" | `.env` missing/typo; value must be `mern` or `firebase`; restart Vite after editing `.env`. |
| MERN requests fail with CORS errors | Backend `CLIENT_ORIGIN` must exactly match the Vite origin (`http://localhost:5173`). |
| MERN 401 right after reload | Expected: the in-memory token is lost on reload. Log in again. |
| MERN network error | Wrong `VITE_MERN_API_URL` (backend default port is 4000) or backend/Mongo not running. |
| Firebase `auth/operation-not-allowed` on MFA | Identity Platform / TOTP not enabled for the project. |
| `auth/requires-recent-login` | Expected for sensitive actions; the app opens a reauthentication dialog. |
| Google popup blocked/closed | Allow popups; the app shows a friendly message on cancel. |
| Emulator "port 8080 already used" | A previous emulator Java process is still running; stop it (`lsof -i :8080`). |
| Firestore `permission-denied` | Not signed in, wrong path, or the document fails the rules' field validation. |

## Security evaluation

[docs/AUTH_SECURITY_EVALUATION.md](docs/AUTH_SECURITY_EVALUATION.md), [docs/MFA_SECURITY_EVALUATION.md](docs/MFA_SECURITY_EVALUATION.md),
[docs/UX_EVALUATION.md](docs/UX_EVALUATION.md). They list limitations as well as strengths; nothing here is "completely secure".

## Learning outcome mapping (summary)

| LO | Evidence | Status |
|---|---|---|
| 1 Explore providers | MERN + Firebase email + Google adapters, comparison doc | Implemented; Google verified only via emulator popup |
| 2 Investigate Firebase | Firebase auth service, features section, comparison | Implemented |
| 3 Implement Firebase auth | Adapters, Firestore, rules (11 rules tests), same UI for both | Implemented and tested in emulators |
| 4 Explore 2FA | `MFA_LEARNING.md`, diagrams, SMS vs TOTP | Documented |
| 5 Develop 2FA | TOTP enroll/challenge/unenroll code + UI | Implemented; **not verified against real Firebase** |
| 6 Assess | Tests (see TEST_RESULTS), security + UX evaluations | Done within the limits listed there |

Details: [docs/LEARNING_OUTCOMES.md](docs/LEARNING_OUTCOMES.md).
