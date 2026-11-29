# Learning Outcomes: Evidence and Honest Status

Status key: **Done** = implemented and exercised by an executed test or reviewable artifact; **Partial** = implemented but
a key part is unverified; **Documented** = explanation only. Test counts live in [TEST_RESULTS.md](TEST_RESULTS.md).

| LO | Outcome | Status |
|---|---|---|
| 1 | Explore authentication providers | Done (compare two implemented; others only named) |
| 2 | Investigate Firebase Authentication features | Done for email, Google, reset, verification; MFA partial |
| 3 | Implement Firebase auth/data behind the same UI | Done (emulator-verified) |
| 4 | Explore 2FA/MFA concepts | Documented |
| 5 | Develop TOTP 2FA with Firebase | **Partial: implemented, not verified against real Firebase** |
| 6 | Assess with tests, security and UX evaluation | Done within stated limits; UX is inspection only |

## LO1 - Explore providers
- Evidence: `src/services/mern/*`, `src/services/firebase/*`, [AUTHENTICATION_PROVIDER_COMPARISON.md](AUTHENTICATION_PROVIDER_COMPARISON.md); MERN integration tests record the real backend's behaviour (cookie ignored, no ownership checks).
- Gaps: only two providers implemented; others are named, not evaluated.

## LO2 - Investigate Firebase Authentication
- Evidence: `firebaseAuthService.ts` (email/password, Google, verification, reset, reauth), `firebaseErrors.ts`, Firebase adapter integration tests (13) against the Auth emulator, README feature section.
- Gaps: Google tested only with the emulator's fake popup; real email delivery not tested.

## LO3 - Implement Firebase integration
- Evidence: Repository/Adapter/DIP structure (`src/domain`, `src/services`, `providerFactory.ts`); `firestore.rules` with 11 rules tests; the same pages/components run on both providers (e2e specs for each).
- Gaps: not deployed to a real project.

## LO4 - Explore 2FA/MFA
- Evidence: [MFA_LEARNING.md](MFA_LEARNING.md), [AUTHENTICATION_FLOW_DIAGRAMS.md](AUTHENTICATION_FLOW_DIAGRAMS.md).
- Gaps: knowledge material only; no assessment of student understanding was performed.

## LO5 - Develop TOTP 2FA
- Evidence: `firebaseMfaService.ts` (enroll/challenge/unenroll, 20 mocked tests), `AuthContext` `pendingMfa`/`MfaRequiredError`, security/enrollment/challenge components and pages with component tests, 3 emulator e2e tests of MFA UI gating, [MFA_MANUAL_TEST_PROCEDURE.md](MFA_MANUAL_TEST_PROCEDURE.md).
- **Not verified:** the Auth emulator cannot do TOTP, the 6 real-MFA e2e tests are skipped, and the manual procedure has not been executed. Mocked tests show our code calls the SDK as intended, not that Firebase accepts it. Do not claim this outcome is fully met until the manual checklist is completed on a test project.

## LO6 - Assess
- Evidence: unit/component, MERN and Firebase integration, and two Playwright suites (see TEST_RESULTS); [AUTH_SECURITY_EVALUATION.md](AUTH_SECURITY_EVALUATION.md), [MFA_SECURITY_EVALUATION.md](MFA_SECURITY_EVALUATION.md), [UX_EVALUATION.md](UX_EVALUATION.md).
- Gaps: Chromium only; no penetration test; no user study; lint config was weak (see TEST_RESULTS "Lint caveat").
- Real value shown: running the tests found seven bugs that type checking missed (listed in TEST_RESULTS).
