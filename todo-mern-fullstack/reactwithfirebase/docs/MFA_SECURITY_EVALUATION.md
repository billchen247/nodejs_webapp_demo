# Multi-Factor Authentication (MFA) Security Evaluation

**Author:** Bill Chen  
**Date:** November 2026  
**Scope:** Firebase TOTP implementation only (MERN does not implement MFA)

## MFA Overview

### Authentication Factors

An **authentication factor** is a unique piece of information used to verify identity:

1. **Knowledge Factor** ("something you know")
   - Password, PIN, security question answer
   - Vulnerable to: brute force, social engineering, phishing

2. **Possession Factor** ("something you have")
   - Phone, security key, authenticator app
   - Vulnerable to: theft, loss, interception

3. **Inherence Factor** ("something you are")
   - Biometric: fingerprint, face, iris
   - Vulnerable to: spoofing, database breach

### Terminology

- **1FA (Single-Factor):** Password only — insufficient
- **2FA (Two-Factor):** Exactly two different factors (e.g., password + authenticator)
- **MFA (Multi-Factor):** Two or more factors (can be same type, e.g., SMS + email)

**Important:** Two passwords or two security questions do NOT constitute 2FA (both are knowledge factors).

## TOTP Implementation

### How TOTP Works

1. **Enrollment:**
   - Server generates a random 32-byte secret
   - Secret is encoded as a QR code
   - User scans QR code with authenticator app
   - App stores secret locally (never sent to server)

2. **Code Generation:**
   - Authenticator app uses HMAC-SHA1 algorithm
   - Input: secret + current Unix time (divided by 30-second window)
   - Output: 6-digit code (valid for 30 seconds)
   - User never sees the secret; only the code

3. **Verification:**
   - User enters 6-digit code during sign-in
   - Server regenerates code using stored secret + current time
   - If codes match within a 1-window tolerance: MFA succeeds
   - If not: MFA fails

### Advantages of TOTP

✅ **No internet required** — Code generation is offline  
✅ **No server communication needed** — Verification happens locally  
✅ **Industry standard** — RFC 6238, used by Google/Microsoft/Authy  
✅ **Low latency** — No SMS delivery delays  
✅ **Privacy-friendly** — No phone number dependency  

### Disadvantages of TOTP

⚠️ **Lost device = account lockout** — If user loses phone, they can't generate codes  
⚠️ **No recovery codes = no recovery** — Without backup codes, user is locked out  
⚠️ **User must back up secret** — QR code should be saved/screenshotted  
⚠️ **Requires authenticator app** — Users must install and trust an app  
⚠️ **Weak to social engineering** — If attacker gets password, MFA doesn't help them reset it  

## Firebase TOTP Implementation

### Enrollment Flow

```
User views Security Settings
  ↓
Clicks "Enable MFA"
  ↓
Firebase generates TOTP secret
  ↓
React displays QR code (via qrcode library)
  ↓
User scans with Authenticator (Google Authenticator, Authy, etc.)
  ↓
User enters 6-digit code
  ↓
Firebase verifies code against secret
  ↓
MFA enabled ✓
```

### Sign-In Flow (MFA Enabled)

```
User enters email/password
  ↓
Password verified ✓
  ↓
Firebase detects MFA requirement
  ↓
React throws MfaRequiredError with resolver
  ↓
React displays MFA challenge page
  ↓
User enters 6-digit code
  ↓
React calls multiFactor.assingSecondFactor() with code
  ↓
Firebase verifies code
  ↓
Session created ✓
```

### Unenrollment Flow

```
User clicks "Disable MFA"
  ↓
Firebase requires reauthentication
  ↓
User signs in again (password-only flow)
  ↓
Reauthentication succeeds
  ↓
MFA removed ✓
```

## Security Analysis

### Threat: Password Compromise

**Scenario:** Attacker obtains password via phishing

**Without MFA:**
- Attacker signs in immediately
- Full account access

**With TOTP MFA:**
- Attacker reaches MFA challenge
- Cannot proceed without authenticator code
- **Status:** ✅ Protected

### Threat: Authenticator App Stolen

**Scenario:** User loses phone with authenticator app

**Attack Vector:**
- If attacker also has password: Can sign in with both factors
- If attacker doesn't have password: Can't sign in

**Mitigation:**
- **Recovery codes:** Generate and store offline during enrollment
- **Account recovery:** Contact support with identity verification
- **Device backup:** Migrate authenticator to new device

**Status:** ⚠️ Requires recovery process

### Threat: QR Code Interception

**Scenario:** QR code is intercepted during enrollment

**Risk:** Attacker sees the same QR code as user

**Mitigation:**
- QR code generates same TOTP secret for both
- Attacker now needs password to sign in
- Password compromise + MFA bypass required
- Mitigated by strong passwords and secure password manager

**Status:** ✅ Low risk (requires password compromise too)

### Threat: Weak Password

**Scenario:** User has weak password but enables MFA

**Risk:** Password brute-force attack succeeds
- Attacker reaches MFA challenge
- Cannot proceed without authenticator code
- MFA still provides protection

**Mitigation:**
- Enforce strong password policy
- Educate users on password security
- Use password manager

**Status:** ✅ MFA still protects despite weak password

### Threat: Social Engineering

**Scenario:** Attacker convinces user to disable MFA

**Attack Vector:**
- Phone call: "Your account is compromised, disable MFA to regain access"
- Email: "Verify your identity by sending MFA code"
- Fake support: "We need to disable MFA to fix your account"

**Mitigation:**
- **User education:** Train users on social engineering
- **Transparency:** Logging shows when MFA is disabled
- **Skepticism:** Official support never asks for MFA codes

**Status:** ⚠️ Requires user awareness

## Comparison with Alternatives

| Factor | TOTP | SMS | Email | Biometric |
|--------|------|-----|-------|-----------|
| **Offline** | ✅ | ❌ | ❌ | ✅ |
| **Cost** | Free | $$ | Free | Free |
| **Latency** | Instant | 30-60s | Instant | Instant |
| **Lost Device** | ⚠️ | ⚠️ | ⚠️ | ✅ |
| **SIM Swap Risk** | ✅ | ❌ | ❌ | ✅ |
| **Phishing-Proof** | Mostly ✅ | ⚠️ | ❌ | ✅ |

## Implementation Status

### Completed

- ✅ TOTP enrollment UI
- ✅ QR code generation
- ✅ Verification code input
- ✅ MFA-required sign-in flow
- ✅ Unenrollment UI

### To Be Tested

- ⏳ TOTP code validation with real authenticator app
- ⏳ MFA challenge error handling
- ⏳ Session isolation before MFA completion
- ⏳ Recovery code generation (if supported by Firebase)

### Limitations

- ⚠️ **Firebase Emulator:** May not support full MFA TOTP flow
- ⚠️ **Recovery Codes:** Unclear if Firebase generates/stores recovery codes
- ⚠️ **Backup Methods:** No SMS/email backup MFA option in Firebase (TOTP only)

## Recommendations

1. **Mandatory user education** on MFA setup and security
2. **Generate recovery codes** during enrollment; display once; store offline
3. **Log MFA events:** Enrollment, sign-in, unenrollment
4. **Monitor suspicious activity:** Multiple failed MFA attempts → alert
5. **Fallback procedures:** Define account recovery process (support ticket + ID verification)
6. **Periodic re-enrollment:** Require reauthentication every N months

## Conclusion

TOTP MFA significantly improves account security against password compromises, phishing, and brute-force attacks. The main risk is device loss, mitigated by recovery codes and account recovery procedures.

For the educational context of this application, TOTP demonstrates industry-standard 2FA without the costs of SMS or complexities of biometric integration.

---

**Test Results:** To be added after MFA test suite execution.
