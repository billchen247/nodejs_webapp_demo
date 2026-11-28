# Authentication Security Evaluation

**Author:** Bill Chen  
**Date:** November 2026  
**Status:** To be completed with test results

## Overview

This document evaluates the authentication security of the todo application supporting both MERN and Firebase backends.

## MERN Backend Evaluation

### Cookie-Based Authentication

- ✅ **HttpOnly Cookie:** The JWT is stored in an HttpOnly cookie, making it inaccessible to JavaScript
- ✅ **SameSite=Lax:** Prevents cross-site request forgery attacks
- ✅ **React Best Practice:** React never reads, stores, or attaches the JWT manually
- ✅ **withCredentials:** Axios configured to send cookies automatically
- ✅ **Credential Header Ignored:** React ignores the `X-Auth-Token` response header

### Known Vulnerabilities

#### 1. **IDOR (Insecure Direct Object Reference)**
- **Issue:** Endpoints `/api/todos/:id`, `/api/projects/:id` have no owner verification
- **Impact:** Any authenticated user can read, update, or delete another user's todos/projects
- **Example:** User A can call `PATCH /api/todos/B's-todo-id` and modify it
- **Status:** Existing backend behavior — not addressed in React app
- **Mitigation:** Backend needs to add ownership checks in route handlers

#### 2. **Missing CSRF Protection**
- **Issue:** Backend has no CSRF token validation
- **Mitigation:** SameSite=Lax provides incidental protection for same-site requests
- **Risk:** Cross-site POST requests from other sites cannot read the response due to CORS

### Session Management

- **Duration:** 15 minutes (JWT_LIFETIME_SECONDS)
- **On Expiry:** Backend returns 401; React redirects to login
- **On Logout:** Cookie cleared; React state reset

## Firebase Authentication Evaluation

### Account Security

- ✅ **No Credentials in React:** Firebase SDK manages all tokens (refresh tokens stored securely)
- ✅ **Automatic Token Refresh:** SDK handles expired token renewal
- ✅ **Email Verification:** Optional; can be enforced in security rules
- ✅ **Password Reset:** Built-in flow with email verification

### Firestore Security Rules

- ✅ **User Ownership:** Rules enforce `request.auth.uid == userId` before any access
- ✅ **Field Validation:** Rules validate `title` length, `completed` type, etc.
- ✅ **No IDOR:** Firestore paths include user ID; cross-user access is blocked at the database level

### MFA Implementation

- ✅ **TOTP:** Time-based One-Time Password via authenticator app
- ✅ **Firebase-Enforced:** MFA challenge is enforced by Firebase, not bypassed in frontend
- ✅ **Recovery Consideration:** ⚠️ Lost authenticator without recovery codes = account lockout

## Cross-Provider Comparison

| Aspect | MERN | Firebase |
|--------|------|----------|
| Token Storage | HttpOnly Cookie | Firebase SDK (secure) |
| Backend Auth | Manual implementation | Managed service |
| Authorization | IDOR vulnerability | Firestore Rules enforce |
| Session Mgmt | 15-min JWT expiry | Automatic refresh |
| MFA | Not implemented | TOTP |
| Email Verification | Manual | Built-in |
| Data Encryption | HTTPS only | HTTPS + encryption at rest |

## Frontend Security

### Route Protection

- ✅ **Protected Routes:** Redirect unauthenticated users to login
- ⚠️ **Frontend Only:** Route guards are UI convenience, not security
- ✅ **Backend Enforces:** Both backends return 401 for protected resources

### Sensitive Data

- ✅ **No Secrets in Code:** API keys are environment variables only
- ✅ **No Console Logging:** Auth tokens never logged
- ⚠️ **Firebase Config Public:** API key exposure is low-risk (domain-restricted by default)

## Recommendations

### For MERN Backend

1. **Fix IDOR immediately:** Add ownership checks in `/api/todos/:id` and `/api/projects/:id` routes
2. **Enable CSRF token:** Add CSRF protection for state-changing requests
3. **Rate limiting:** Prevent brute-force attacks on login

### For Firebase

1. **Enforce email verification:** Require verified email for account creation
2. **Document MFA recovery:** Explain recovery codes during enrollment
3. **Monitor suspicious activity:** Log sign-in attempts for analysis

### For Both

1. **HTTPS in production:** Enforce secure cookie transmission
2. **Rotate secrets regularly:** Regenerate JWT_SECRET and Firebase keys
3. **Monitor auth events:** Log successful and failed login attempts
4. **Test breach scenarios:** Verify handling of compromised credentials

## Conclusion

**MERN:** Traditional but requires careful backend configuration. The existing IDOR vulnerability is a significant security concern.

**Firebase:** Managed solution reduces backend security burden. MFA and Firestore rules provide strong protections at the application layer.

Both solutions are production-ready with proper deployment configuration.

---

**Test Results:** To be added after test suite execution.
