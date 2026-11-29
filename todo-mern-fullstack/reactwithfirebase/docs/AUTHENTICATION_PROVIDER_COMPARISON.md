# Authentication Provider Comparison

Providers actually implemented in this repo: **MERN JWT API** (existing backend) and **Firebase Authentication**
(email/password, Google, optional TOTP MFA). Claims about Firebase come from its public documentation as understood by the
authors; check current docs/pricing. Claims about MERN come from reading and testing the unchanged backend.

## Side by side

| Dimension | MERN (existing Express API) | Firebase Auth | Firebase + TOTP MFA |
|---|---|---|---|
| Credential check | scrypt-hashed password in MongoDB | Managed by Google | Password/Google + TOTP |
| Session token | 15-min HS256 JWT (cookie + `X-Auth-Token` header) | Firebase ID token (about 1 h) + refresh token, SDK-managed | Same, after second factor |
| What the server actually trusts | `X-Auth-Token` header only (cookie ignored) | Verified by Firebase / Firestore rules | Same |
| Survives reload in this app | No (token in memory) | Yes (SDK persistence) | Yes |
| Email verification | No | Yes | Required by our UI before enrollment |
| Password reset | No | Yes (email link) | Yes |
| Social login | No | Google (implemented) | Yes |
| MFA | No | Available (needs Identity Platform) | TOTP; SMS also exists in Firebase but is not implemented here |
| Authorization | Express middleware; **ownership gap on `/:id` routes** | Firestore Security Rules (11 tests) | Same |
| Operating burden | You run, patch and scale Node + MongoDB | Managed | Managed + billing account |
| Cost | Hosting you pay for | Free tier for basics; MFA needs Identity Platform, check pricing | Same |
| Portability | Full control, standard stack | Vendor lock-in (SDK, rules language, Firestore model) | Same |
| Offline/real-time | None | Firestore offers it (not used in this app) | - |
| Local testing | Real backend + in-memory Mongo | Emulators (Auth, Firestore) | **TOTP not emulated** |

## Integration effort observed in this project

- MERN adapter: simple HTTP mapping, but the cookie-vs-header mismatch forced a documented deviation, and response shapes
  (bare arrays/objects, 204 deletes, Zod `details`) needed mapping.
- Firebase adapter: no server to write, but needed security rules, data modelling for ownership (path-based), error-code
  mapping, MFA resolver handling and reauthentication.
- Both sit behind the same `AuthService` / repository interfaces, so UI code is provider-agnostic. The cost of the
  abstraction: MFA and email features are optional capabilities (`capabilities`), so the "common" interface is the
  lowest common denominator plus feature flags.

## When to choose which (opinionated)

- **Existing API, team already operates Node/Mongo, need custom business logic** -> keep the API, but fix cookie auth,
  ownership checks, and add verification/reset/MFA yourself or put an identity provider in front.
- **Small team, want auth/data without servers, accept lock-in** -> Firebase, with rules written and tested as carefully as
  server code.
- **Need MFA quickly and robustly** -> a managed identity provider is far cheaper than building TOTP, recovery and rate
  limiting yourself.

## Other providers (not implemented here)

Auth0/Okta, AWS Cognito, Keycloak, Supabase Auth, and Passport.js-based custom auth exist; they were not evaluated and
no claims are made about them beyond that they are alternatives worth a class comparison.

## Caveats

Comparisons are qualitative. No performance, latency or cost measurements were taken.
