# Test Results (single source of truth)

All test counts for this project live **only in this file**. Other documents link here so the numbers cannot drift.

> Counts below were taken from the most recent runs reported during development. They are re-run at the end of
> this session (all numbers above matched); if you re-run a command and get a different number, trust your run and update this file.

| Suite | Command | Last reported result | Needs |
|---|---|---|---|
| Unit + component (Vitest, jsdom, React Testing Library) | `npm test -- --run` | 151 passed, 13 files | nothing external |
| MERN integration (real adapters vs. the unmodified Express backend) | `npm run test:integration:mern` | 19 of 19 passed | backend `node_modules` installed (`../backend`), downloads a `mongod` binary on first run |
| MERN end-to-end (Playwright, Chromium) | `npm run e2e:mern` | 6 of 6 passed | same as above + Playwright Chromium |
| Firebase integration (Firestore rules + Firebase adapters vs. Auth/Firestore emulators) | `npm run test:integration:firebase` | 24 passed (11 rules + 13 adapter), 0 skipped | Java + `firebase-tools` (a devDependency) |
| Firebase end-to-end (Playwright, Chromium, emulators) | `npm run e2e:firebase` | 11 passed, 6 skipped, 0 failed | same as above + Playwright Chromium |
| Type check | `npm run typecheck` | clean | |
| Lint | `npm run lint` | clean (TypeScript + react-hooks rules enabled) | |
| Build | `npm run build` | succeeds (one >500 kB chunk warning) | |

## What the skipped tests are

The 6 skipped Firebase e2e tests are the real TOTP MFA scenarios in `e2e/firebase/mfa.spec.ts`
(enrollment with valid/invalid code, MFA-required sign-in, valid/invalid second factor, unenrollment).
They are `test.skip(...)`-ed on purpose.

## What was NOT verified, and why

**Real TOTP MFA against a real Firebase project has not been run.**

- The Firebase **Auth emulator does not support TOTP MFA** (it only emulates phone MFA). This was checked directly:
  `accounts/mfaEnrollment:start` with TOTP info is rejected by the emulator.
- TOTP is therefore covered only by:
  - 20 mocked tests of `firebaseMfaService` (`src/tests/firebaseMfaService.test.ts`) - these prove our code calls the
    Firebase SDK correctly, **not** that Firebase accepts the calls;
  - component tests for the MFA screens (`src/tests/components/MfaSecurity.test.tsx` and friends) using fake services;
  - 3 emulator e2e tests of the MFA *UI* (gating and graceful failure).
- [`MFA_MANUAL_TEST_PROCEDURE.md`](MFA_MANUAL_TEST_PROCEDURE.md) is a step-by-step manual test for a dedicated Firebase test
  project. **It has not been executed.** Until someone fills in its checklist, "TOTP MFA works end to end" is an
  unproven claim, and Learning Outcome 5 is only partially evidenced (see [LEARNING_OUTCOMES.md](LEARNING_OUTCOMES.md)).

Other things not tested:

- Google sign-in against real Google (only the emulator's fake popup was exercised).
- Real email delivery (verification and reset emails are read from the emulator's OOB-code endpoint).
- Real Firebase Hosting deployment, and deployment of the MERN stack to a real host with HTTPS.
- Firefox/WebKit: only Chromium is installed, so Playwright runs on Desktop Chrome only.
- Accessibility with real assistive technology; no user study was performed (see [UX_EVALUATION.md](UX_EVALUATION.md)).

## How the isolated test environments work

- **MERN**: `scripts/mern-test-env.mjs` starts an in-memory MongoDB (`mongodb-memory-server`) and the **unmodified**
  backend (`../backend`, `tsx src/server.ts`) on port 4100 with a throw-away JWT secret passed as inline environment
  variables. No real database and no backend `.env` is read. Vite for e2e runs on port 5183.
- **Firebase**: `firebase emulators:exec` / `emulators:start` with the placeholder project id `demo-todo-app` (the `demo-`
  prefix guarantees nothing can reach a real project). Vite for e2e runs on port 5193.
- No production accounts or data are used by any automated test.

## Behaviour recorded by the MERN integration tests

These are observations of the **existing backend**, recorded (not fixed - the backend must stay unchanged):

- Logging in sets an HttpOnly `token` cookie **and** an `X-Auth-Token` response header, but a request carrying only the
  cookie gets `401`. `requireAuth` authenticates from `X-Auth-Token` only.
- A second authenticated user can read (`200`), patch (`200`) and delete (`204`) another user's todo by id. List and
  create endpoints are owner-scoped; the `/:id` routes are not. Tests label this a known limitation and will need updating
  if the backend ever adds ownership checks.
- A malformed id returns `400`; a well-formed missing id returns `404`.

## Lint note

`eslint.config.mjs` now applies `@typescript-eslint` recommended and `react-hooks` rules to `src/`; `no-undef` is off because `tsc` covers it. e2e/integration folders are not linted.

## Bugs found by running the tests (and fixed)

Useful for students: these were all invisible to type checking and were only found by executing the app/tests.

1. The whole app rendered blank: `Header` used `useNavigate()` outside `<BrowserRouter>`.
2. `AuthContext` never stored the user after login/register, so every login was bounced back to `/login`.
3. The original `firestore.rules` used `request.resource` in a `read` rule (it is `null` on reads), denying all reads.
4. A register-then-logout race signed the user back in and navigated a logged-out user.
5. Creating an item while the initial list was loading produced duplicates in `useTodos`/`useProjects`.
6. A race in `MfaChallengePage` between clearing the pending MFA state and navigating.
7. Firestore `updateDoc` threw on `undefined` fields.

An earlier pass of this project wrote reports claiming "production ready" and "all tests pass" without running any
tests. Those reports were deleted. Treat any claim of success that is not backed by a command in the table above as
unverified.
