# Authentication & Data-Access Security Evaluation

Scope: the React app in this folder, the **unchanged** MERN backend (`../backend`), and the Firebase configuration
(Auth, Firestore, `firestore.rules`). This is a code-inspection and test-based review by the project authors, not an
independent penetration test. Test counts live only in [TEST_RESULTS.md](TEST_RESULTS.md). Nothing here claims the system
is "secure"; it lists what is protected, what is not, and what was not checked.

## 1. MERN provider

### How it actually works (verified by integration tests against the real backend)

- Login returns a 15-minute HS256 JWT as an HttpOnly cookie (`token`) **and** as an `X-Auth-Token` response header.
- `requireAuth` authenticates **only** from the `X-Auth-Token` request header. A request with only the cookie gets `401`.
- Cookie: `httpOnly`, `sameSite: "lax"`, `secure` only when `NODE_ENV=production`.

### Consequences for the React client

| Topic | Finding |
|---|---|
| Token storage | Held in a module variable in `src/services/mern/apiClient.ts`. Not in `localStorage`/`sessionStorage`, so it is not persisted and not readable by other tabs. |
| Exposure to XSS | Any script running in the page can still call the API (it can use the in-memory token via the app's own client, or read it from the response header of its own request). HttpOnly protection does **not** apply to the header token. Mitigation is preventing XSS (React escapes by default; the app uses no `dangerouslySetInnerHTML`; there is no CSP configured by this project - add one at the host). |
| Session lifetime | 15 minutes, no refresh endpoint is used. A **page reload loses the session** immediately. Users must log in again. This is a usability cost of the deviation, not a security feature. |
| CSRF | Because authentication is by custom header (not by the cookie), a cross-site form post cannot authenticate. The cookie is therefore not usable as a CSRF vector against protected routes. |
| CORS | The backend allows a configured origin with credentials; deployment must set it to the exact frontend origin. |
| Transport | Needs HTTPS in production, otherwise the token is exposed on the network. Not verified here (no real deployment). |

### Backend gaps found (not fixed - the backend must not be modified)

1. **No ownership check on `/:id` routes.** A second authenticated user can read (200), patch (200) and delete (204)
   another user's todo or project by id. List and create are owner-scoped. This is a classic *broken object level
   authorization* flaw; the mitigation is "ids are unguessable ObjectIds", which is obscurity, not authorization. Recorded
   by a labelled integration test, which must be updated if the backend is ever fixed.
2. The OpenAPI document and the cookie suggest cookie auth works; it does not.
3. No MFA, no email verification, no password reset, no account lockout observed in the API surface we integrated with.
4. Passwords are hashed with scrypt per the backend's design (not independently audited here).

## 2. Firebase provider

### Strengths

- Passwords and sessions are handled by Firebase Authentication; the app never stores passwords or Firebase tokens itself.
- **Authorization is in `firestore.rules`**, enforced by Google's servers regardless of what the client code does:
  - ownership is structural: only `users/{userId}/...` where `request.auth.uid == userId`;
  - todos/projects whitelist exact keys, check types and string sizes, and `createdAt` cannot change;
  - everything else is denied by default.
  - 11 rules tests run in the Firestore emulator (cross-user read/write denied, unauthenticated denied, invalid fields denied, etc.; see TEST_RESULTS).
- Email verification, password reset and Google sign-in use Firebase's flows rather than custom code.
- TOTP MFA is enforced server-side (see [MFA_SECURITY_EVALUATION.md](MFA_SECURITY_EVALUATION.md)).

### Limitations and risks

| Item | Notes |
|---|---|
| Rules are only as good as their tests | 11 tests cover the main paths, not every edge (for example, map/array fields, very large batches). |
| Email verification is not enforced by rules | An unverified user can use the app's data. If your product requires verified emails, add `request.auth.token.email_verified == true` to the rules. We chose not to, so the registration flow stays usable. |
| Firebase API key in the bundle | Normal for Firebase web apps; it identifies the project and is not a secret. Protection comes from rules, authorized domains and (optionally) App Check - **App Check is not configured**. |
| Brute-force / abuse | Handled by Firebase's built-in limits; not tested here. |
| Account enumeration | Firebase's "email enumeration protection" setting is a console option; check it for a real project. |
| Google sign-in | Verified only against the emulator's fake popup, not against real Google. |
| Account linking | A user who registered with email/password and then uses Google with the same address gets `account-exists-with-different-credential`; the UI shows a message but does not implement linking. |

## 3. Frontend guards are not security

`ProtectedRoute`/`PublicOnlyRoute` redirect based on client state. Anyone can modify or bypass client code. They improve
UX only. The real controls are `requireAuth` (MERN, with the ownership gap above) and Firestore rules / Firebase Auth.

## 4. Other client-side considerations

- Error messages are mapped to user-friendly text (`firebaseErrors.ts`); raw SDK errors are not shown. Login errors avoid
  stating whether the email or password was wrong (as far as each backend permits).
- No secrets are in the repo except placeholder values; `.env` is git-ignored. `test-results/` and `playwright-report/`
  should also be added to `.gitignore` (they currently are not).
- Dependencies were not audited with a vulnerability scanner as part of this work (`npm audit` not recorded).

## 5. What was not verified

- Real Firebase project behaviour of rules (only emulator), real Google sign-in, real email delivery.
- TOTP MFA end to end (see TEST_RESULTS).
- Any deployment over HTTPS, security headers, CSP, rate limiting.
- No third-party review or penetration test.

## 6. Recommendations (priority order)

1. Fix the backend's `/:id` ownership checks (outside this project's scope).
2. Have the backend honour the HttpOnly cookie, then remove the in-memory token from the client (this also restores
   reload persistence).
3. Serve over HTTPS with a CSP; set cookie `secure` via `NODE_ENV=production`.
4. For Firebase: enable App Check, email-enumeration protection, require verified email in rules if the product needs it.
5. Run `npm audit` and keep Firebase SDK updated.
