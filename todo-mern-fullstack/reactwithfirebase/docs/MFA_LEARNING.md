# Two-Factor Authentication & Multi-Factor Authentication

## Learning Objectives

This document explains what 2FA and MFA are, why they matter, and how they work.

---

## 1. Authentication Factors

An **authentication factor** is a method to verify identity. The three main categories are:

### Something You Know
- Passwords
- PIN codes
- Security questions
- Passphrases

### Something You Have
- Physical keys
- Hardware tokens
- Authenticator apps
- Smartphones

### Something You Are
- Fingerprints
- Face recognition
- Iris scanning
- Voice recognition

---

## 2. Single-Factor vs. Multi-Factor Authentication

### Single-Factor Authentication (1FA)
- Uses **only one factor** to verify identity
- Example: password only
- Vulnerable if that one factor is compromised

### Multi-Factor Authentication (MFA)
- Uses **two or more factors** from different categories
- Example: password + authenticator app code
- Much more secure because an attacker needs to compromise multiple factors

---

## 3. Two-Factor Authentication (2FA)

**2FA is a specific type of MFA that uses exactly two factors.**

- **First factor:** Something you know (password)
- **Second factor:** Something you have (authenticator app) or something you are (biometric)

**Important:** Two passwords or two security questions are NOT 2FA. The factors must be from different categories.

---

## 4. Why MFA Matters

### Password Vulnerabilities

Passwords alone have weaknesses:
- Weak passwords are easy to guess
- Compromised passwords leak in data breaches
- Phishing can capture passwords
- Users reuse passwords across websites

### How MFA Helps

Even if an attacker gets your password, they still cannot log in without the second factor:
- Leaked password + no access to authenticator app = no entry
- Password + stolen authenticator app + no access to recovery codes = no entry

### Statistics
- MFA reduces account takeover attacks by ~99.9%
- Password-only accounts are 50x more likely to be compromised than MFA-protected accounts

---

## 5. Common MFA Methods

### SMS/Text Message Verification
**How it works:**
1. User logs in with password
2. System sends a code via SMS
3. User enters the code

**Advantages:**
- Easy to understand
- No special app needed
- Works on any phone

**Limitations:**
- SMS can be intercepted (less secure than TOTP)
- Requires cellular service
- Vulnerable to SIM swapping attacks
- Dependent on carrier reliability

### Authenticator Applications

**How it works:**
1. User scans QR code from app/website
2. Authenticator app generates time-based codes
3. User enters the code

**Common apps:**
- Google Authenticator
- Microsoft Authenticator
- Authy
- 1Password
- LastPass Authenticator

**Advantages:**
- More secure than SMS
- Works offline
- Codes change every 30 seconds
- Can't be intercepted

**Limitations:**
- If user loses phone, they lose access
- Requires the app to be installed
- Codes expire quickly
- Requires recovery codes for account recovery

### Push Notifications

**How it works:**
1. User logs in with password
2. System sends push notification to authorized app
3. User approves notification

**Advantages:**
- Very user-friendly
- Fast
- Can't be guessed

**Limitations:**
- Requires app installation
- Phone must have signal
- Vulnerable to compromise if app is hacked

---

## 6. Time-Based One-Time Passwords (TOTP)

TOTP is the standard used by most authenticator apps.

### How TOTP Works

**Setup:**
1. Server generates a secret key
2. QR code encodes the secret + account info
3. User scans QR with authenticator app
4. App stores the secret locally

**Authentication:**
1. App generates a 6-digit code using:
   - The stored secret
   - Current time (synced with server)
   - Special algorithm (HMAC-SHA1)
2. Code changes every 30 seconds
3. User enters code when prompted
4. Server verifies using the same algorithm

**Why it's secure:**
- Secret never leaves the authenticator app
- Codes expire in 30 seconds
- Server can't predict the next code without the secret
- Each code can only be used once (or within a small time window)

### TOTP Implementation Standards

- Defined in RFC 6238
- 6 digits (sometimes 8)
- 30-second validity window
- Uses HMAC-SHA1 algorithm
- Uses current Unix timestamp

---

## 7. MFA Recovery & Account Lockout Risks

### What Happens When Users Lose Their Authenticator?

**Scenarios:**
- Phone is stolen
- Phone is broken or lost
- App is uninstalled
- Authenticator app crashes

**Without Recovery Plan:**
- User is locked out of their account
- Cannot access any data
- Difficult to prove identity

**With Recovery Plan:**
- Recovery codes (10-16 single-use codes generated during enrollment)
- Backup authenticators
- Support ticket process
- Identity verification

### Recovery Code Best Practices

1. **Generated at enrollment time** — before MFA is active
2. **Stored securely by user** — printed, saved in password manager, etc.
3. **Used once only** — each code works exactly once
4. **Properly secured** — treated like passwords
5. **Replacement codes issued** — if user uses a code, they can request new ones

### Why This Matters

- Recovery codes are the last line of defense
- Weak recovery process = users get locked out permanently
- Too easy recovery process = attackers bypass MFA
- Balance is critical

---

## 8. MFA vs. Email Verification

### Email Verification

**What it is:**
- Confirms the email address is valid
- Usually done once at registration

**Security level:**
- Not MFA (only 1 factor)
- Useful for account validity, not authentication

**Use cases:**
- Confirming new registrations
- Resetting passwords (via email link)

### MFA

**What it is:**
- Required for every login
- Uses 2+ factors

**Security level:**
- Much more secure

**Use cases:**
- Protecting sensitive accounts
- Meeting compliance requirements
- High-security applications

---

## 9. MFA in This Application

### MERN Backend
- Not implemented (backend intentionally kept unchanged)
- Password-based authentication only
- Students can study existing implementation

### Firebase Backend
- Implemented with TOTP authenticator apps
- Optional enrollment (not required during registration)
- Accessible from Security Settings page
- Recovery codes generated during enrollment

---

## 10. Summary

| Concept | Explanation |
|---------|-------------|
| **1FA** | One authentication factor (usually password) |
| **2FA** | Exactly two factors from different categories |
| **MFA** | Two or more factors |
| **TOTP** | Time-based code generator (30-second window) |
| **Recovery Codes** | Backup codes for account recovery |
| **Email Verification** | Confirms email is valid (not MFA) |
| **Authenticator App** | Generates TOTP codes locally |
| **SIM Swap Attack** | Attacker steals phone number, intercepts SMS |
| **Account Lockout** | User can't access account (needs recovery) |

---

## References

- RFC 6238: TOTP (https://tools.ietf.org/html/rfc6238)
- NIST SP 800-63B: Authentication Guidelines
- Firebase MFA Documentation: https://firebase.google.com/docs/auth/mfa
- OWASP: Authentication Cheat Sheet

