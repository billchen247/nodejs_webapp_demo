# MFA (TOTP) Manual Test Procedure

## Why this is manual

The Firebase Auth emulator **does not support TOTP MFA**. This was checked, not assumed: with the
Auth emulator running, `accounts/mfaEnrollment:start` with a `totpEnrollmentInfo` payload is rejected
because the emulator only implements phone-based MFA. Consequently:

- TOTP enrollment, MFA-required sign-in, second-factor code validation and unenrollment can only be
  verified against a **real Firebase project with Identity Platform**.
- What *is* automated: `src/tests/firebaseMfaService.test.ts` (service logic against a **mocked** `firebase/auth`)
  and the emulator e2e checks in `e2e/firebase/mfa.spec.ts` (UI gating and graceful failure).
- **This procedure has not been executed against real Firebase by the automated work in this repo.** Nothing
  below should be read as "verified"; record your own results in the checklist.

## Prerequisites

1. A **dedicated Firebase test project** (never production data). Use a throwaway project.
2. Upgrade Authentication to **Identity Platform** (Firebase console -> Authentication -> Settings / upgrade; billing
   account required, TOTP is within the free tier at time of writing - check current pricing).
3. Authentication -> Sign-in method -> enable **Email/Password** (and Google if testing it).
4. Authentication -> Settings -> **Multi-factor authentication** -> enable it and enable **TOTP**.
5. Authorized domains: add `localhost`.
6. Create `.env.local` with the project's web config and `VITE_BACKEND=firebase`, `VITE_USE_FIREBASE_EMULATOR=false`.
7. Deploy rules to the test project: `firebase deploy --only firestore:rules --project <test-project>`.
8. Install an authenticator app (Google Authenticator, 1Password, Authy...). Keep device clock correct (TOTP is time based).
9. `npm run dev` and open http://localhost:5173.

## Test account

Register `mfa-test+1@example.com` (use an inbox you control). Open the verification email and click the link,
then press **I have verified** in the banner. Firebase requires a verified email before a second factor can be enrolled.

## Steps and expected results

| # | Step | Expected |
|---|------|----------|
| 1 | Register a new user, do NOT verify. Go to `/account/security/mfa`. | Message "Verify your email address before enabling two-factor authentication."; no Start enrollment button. |
| 2 | Verify the email, refresh via **I have verified**. Open `/account/security`. | MFA shown as not enabled. |
| 3 | `/account/security/mfa` -> **Start enrollment**. | QR code and manual secret displayed. |
| 4 | Scan the QR code. Enter a deliberately wrong 6-digit code. | Error shown; factor NOT enrolled. |
| 5 | Enter the current valid code (give the factor a display name). | Success; factor listed on the security page. |
| 6 | Log out, log in with email + password. | Redirect to `/login/mfa`; **not** authenticated yet (visiting `/dashboard` redirects back). |
| 7 | Enter a wrong code. | Error; still unauthenticated. |
| 8 | Enter a valid code. | Signed in, lands on `/dashboard`. |
| 9 | Click Cancel on the MFA challenge, then visit `/dashboard`. | Redirected to `/login`. |
| 10 | Security page -> remove the factor. Wait >5 minutes first (or use a recent-login-expired session). | Re-authentication dialog appears (password, then MFA code if prompted). |
| 11 | After reauth, confirm the removal. | Factor removed; next login needs no second factor. |
| 12 | Re-enroll, then sign in with Google (if enabled) using the same email. | Document the observed behaviour (MFA challenge vs not) - Google accounts with enrolled MFA follow Firebase's policy. |
| 13 | Firestore: with MFA enrolled, confirm todos/projects still load after the challenge. | Data visible only after the second factor completes. |

## Results checklist (fill in)

Tester: ____  Date: ____  Firebase project: ____  Authenticator app: ____

- [ ] 1 Unverified user blocked
- [ ] 2 MFA shown disabled
- [ ] 3 QR + secret shown
- [ ] 4 Wrong enrollment code rejected
- [ ] 5 Enrollment succeeds
- [ ] 6 Login requires challenge, not authenticated early
- [ ] 7 Wrong sign-in code rejected
- [ ] 8 Valid sign-in code works
- [ ] 9 Cancel leaves user signed out
- [ ] 10 Reauthentication required for sensitive change
- [ ] 11 Unenroll works
- [ ] 12 Google + MFA behaviour documented
- [ ] 13 Data access after MFA

Cleanup: delete the test user(s) and, if finished, disable Identity Platform / delete the project to avoid charges.
