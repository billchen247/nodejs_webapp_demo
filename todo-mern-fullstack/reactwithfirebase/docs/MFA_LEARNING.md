# 2FA / MFA Learning Guide

Concepts behind the TOTP feature in this project. No statistics are quoted here on purpose: figures about "percent of
attacks blocked" are easy to get wrong and are not needed to understand the design. For what has been *verified* in this
repository, see [TEST_RESULTS.md](TEST_RESULTS.md).

## 1. Authentication, authorization, email verification

| Term | Question it answers | Example here |
|---|---|---|
| Authentication | Who are you? | Password, Google sign-in, TOTP code |
| Authorization | What may you do? | Firestore rules: only `users/{your uid}/...`; MERN `requireAuth` |
| Email verification | Do you control this address? | Firebase verification link; shown as a banner |

Email verification is **not** a second factor: it is done once, at registration, and does not challenge you at sign-in.
(We do require a verified email before MFA enrollment, so a factor is not attached to an address nobody controls.)

## 2. Factors

A factor is a *category* of evidence:

- **Knowledge** - something you know (password, PIN).
- **Possession** - something you have (phone with an authenticator app, hardware key).
- **Inherence** - something you are (fingerprint, face).

**1FA** = one factor (password only). **2FA** = exactly two factors from different categories. **MFA** = two or more.
2FA is a special case of MFA; Firebase's feature is called "multi-factor authentication" and this project enrolls one
TOTP factor (a possession factor) on top of the password (knowledge).

### Two passwords is not 2FA

A password plus a "security answer" or a second password are both *knowledge*. A phisher who tricks you into typing one
can ask for the other. The value of MFA comes from the factors failing independently: stealing a password database does
not give an attacker your phone.

## 3. SMS codes vs. authenticator apps (TOTP)

| | SMS code | TOTP (authenticator app) |
|---|---|---|
| Secret travels over | The phone network, each login | Nowhere after enrollment (shared once via QR) |
| Typical weaknesses | SIM swapping, number reassignment, interception, delivery failures | Phishing (a real-time proxy can relay a code), device loss, malware on the phone |
| Needs signal / cost | Yes / per-message cost | No / free |
| Firebase support | Phone MFA (billing, region/abuse limits) | TOTP via Identity Platform |

Neither is phishing-proof. Hardware keys / passkeys (WebAuthn) are stronger against phishing but are not supported as a
Firebase second factor, so they are out of scope.

## 4. How TOTP works

1. At enrollment the server and your app share a random **secret** (the QR code encodes it, usually as an `otpauth://` URI).
2. Both sides compute `HMAC(secret, floor(unix_time / 30))` and truncate it to 6 digits (RFC 6238, built on RFC 4226).
3. At sign-in you type the current code. The server computes the same value for the current (and slightly adjacent) time
   steps and compares.

Consequences worth discussing in class:

- The secret is as sensitive as a password. It is shown **once**, held in memory during enrollment, and never stored in
  Firestore by this app. Do not screenshot the QR code into a shared folder.
- Codes depend on the clock; a phone with a wrong clock produces invalid codes.
- A code is valid for a short window, so a stolen code is only useful immediately - but a phishing proxy works immediately.
- Brute force: 10^6 possibilities; the provider must rate-limit. That is the provider's job, not ours.

## 5. MFA in this project's sign-in flow

Password success is **not** a session when MFA is on. Firebase throws `auth/multi-factor-auth-required`; our adapter turns it
into `MfaRequiredError` carrying the SDK *resolver*; `AuthContext` parks it as `pendingMfa` and keeps the user
unauthenticated until `completeMfaSignIn` succeeds. See [AUTHENTICATION_FLOW_DIAGRAMS.md](AUTHENTICATION_FLOW_DIAGRAMS.md).
Because Firebase enforces the second step on the server side, a student who edits the React code cannot skip it.

## 6. Recovery: the hard part

Firebase TOTP has **no recovery codes**. If a user loses the phone:

- They cannot sign in with the password alone (that is the point).
- Recovery means a human/administrative process outside the app: verify identity out-of-band, then an administrator removes
  the factor (Admin SDK or console), after which the user can sign in and re-enroll.
- Recommendations for a real product: enroll a second factor (Firebase allows several), tell users to keep the
  authenticator backed up/synced, and write a support procedure. Weak recovery (for example "email us and we'll turn it
  off") makes MFA only as strong as the recovery path.
- This project deliberately has **no** frontend bypass or "skip MFA" button.

## 7. Reauthentication

Sensitive actions (enrolling or removing a factor, changing credentials) require a recent login. Firebase raises
`auth/requires-recent-login`; the UI shows a reauthentication dialog (password, or Google popup; plus a TOTP code if
a factor is enrolled), then retries the original action once (`useReauthRetry`).

## 8. MFA availability by backend

| | MERN backend | Firebase |
|---|---|---|
| MFA | None. The backend is unchanged, and adding MFA there would be a new server feature (secret storage, verification, rate limiting, recovery) | TOTP |

The UI states this instead of showing broken controls.

## 9. Setup requirements (real project)

TOTP needs Identity Platform (billing account) and the TOTP provider enabled under Authentication -> Settings ->
Multi-factor authentication. Check Google's current documentation and pricing before enabling. The local Auth emulator
cannot emulate TOTP, so this feature requires the manual procedure in
[MFA_MANUAL_TEST_PROCEDURE.md](MFA_MANUAL_TEST_PROCEDURE.md).

## Discussion questions

1. Why is "password + email link" not obviously 2FA? Which categories does each prove?
2. Why does the app hold `pendingMfa` instead of a `mfaRequired` flag on a signed-in user?
3. What is the weakest link in your recovery process, and who can exploit it?
4. Which attacks does TOTP stop, and which does it not?
