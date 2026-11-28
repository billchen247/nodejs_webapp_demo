# Learning Outcomes Evidence Mapping

**Course:** Full-Stack Web Development  
**Project:** Todo App with MERN and Firebase Backends  
**Author:** Bill Chen  
**Date:** November 2026

## Outcome 1: Explore different authentication providers

**Objective:** Understand features, strengths, and limitations of authentication providers.

### Evidence

**1a. MERN Backend Integration**
- File: `src/services/mern/mernAuthService.ts`
- Uses existing Express API with HttpOnly JWT cookie
- Demonstrates traditional backend-based session management
- Code shows: `register()`, `login()`, `logout()`, `getCurrentUser()`

**1b. Firebase Authentication Integration**
- File: `src/services/firebase/firebaseAuthService.ts`
- Demonstrates managed auth service (email/password, Google sign-in)
- Code shows: Firebase SDK usage, `createUserWithEmailAndPassword()`, `onAuthStateChanged()`

**1c. Provider Comparison**
- File: `README.md` section "Backend Comparison" (table)
- Compares authentication methods, data storage, security approaches
- File: `docs/AUTH_SECURITY_EVALUATION.md` section "Cross-Provider Comparison"
- Discussion of IDOR in MERN, Firestore Rules in Firebase

**1d. Abstraction Through Interfaces**
- File: `src/domain/interfaces/index.ts`
- Both providers implement same `AuthService` interface
- React components don't know which provider they're using

---

## Outcome 2: Investigate Firebase as an authentication solution

**Objective:** Understand Firebase features and capabilities for web applications.

### Evidence

**2a. Firebase Feature Documentation**
- File: `README.md` section "Firebase Setup" and "Firebase Authentication Features"
- Covers: Email/password, Google sign-in, email verification, password reset

**2b. Firebase Implementation**
- File: `src/services/firebase/firebaseAuthService.ts`
  - User registration with `createUserWithEmailAndPassword()`
  - Login with `signInWithEmailAndPassword()`
  - Real-time auth state with `onAuthStateChanged()`
  - User profile mapping (name, email, role)

**2c. Firebase Data Model**
- File: `README.md` section "Firestore Data Model"
- Structure: `users/{userId}/todos/{todoId}`, `users/{userId}/projects/{projectId}`
- Hierarchical model enables user isolation

**2d. Firebase Configuration**
- File: `src/services/firebase/firebaseConfig.ts`
- Emulator integration for development
- Dynamic credential loading from environment variables

**2e. Additional Capabilities**
- File: `docs/MFA_SECURITY_EVALUATION.md`
- Discussion of Firebase Identity Platform
- TOTP MFA capabilities and requirements

---

## Outcome 3: Implement Firebase integration with existing system

**Objective:** Build a working Firebase adapter that works with the same React UI.

### Evidence

**3a. Complete Firebase Adapter**
- `src/services/firebase/firebaseAuthService.ts` — Full auth implementation
- `src/services/firebase/firebaseTodoRepository.ts` — Firestore todos CRUD
- `src/services/firebase/firebaseProjectRepository.ts` — Firestore projects CRUD
- `src/services/firebase/firebaseMfaService.ts` — MFA stub (implemented in Phase 7)

**3b. Shared Domain Layer**
- File: `src/domain/types/index.ts`
  - Both MERN and Firebase normalize to same types: `User`, `Todo`, `Project`

**3c. Interchangeable Usage**
- File: `src/services/providerFactory.ts`
  - Validates `VITE_BACKEND` environment variable
  - Returns either MERN or Firebase services
  - File: `src/app/AuthContext.tsx`
  - Single auth context works with both providers

**3d. MERN Integration Preserved**
- File: `src/services/mern/mernAuthService.ts`
- File: `src/services/mern/mernTodoRepository.ts`
- File: `src/services/mern/mernProjectRepository.ts`
- Existing backend remains unchanged (as required)

**3e. Working Application**
- File: `src/pages/LoginPage.tsx`, `RegisterPage.tsx`, `DashboardPage.tsx`
- UI components work identically with both providers
- Switch providers via `.env` file only

---

## Outcome 4: Explore 2FA and its significance

**Objective:** Understand why MFA matters and how it works.

### Evidence

**4a. 2FA/MFA Explanation**
- File: `README.md` section "2FA / MFA Explanation"
  - Defines authentication factors
  - Distinguishes between 1FA, 2FA, and MFA
  - Explains "something you know", "something you have"

**4b. TOTP Overview**
- File: `README.md` section "TOTP (Time-based One-Time Password)"
  - Explains algorithm: shared secret + time + HMAC-SHA1
  - Advantages: offline-capable, standard protocol
  - Disadvantages: lost device = account lockout

**4c. Security Analysis**
- File: `docs/MFA_SECURITY_EVALUATION.md`
  - Section "Authentication Factors": detailed explanation
  - Section "How TOTP Works": enrollment, code generation, verification
  - Section "Threat Analysis": password compromise, authenticator theft, social engineering
  - Comparison table: TOTP vs SMS vs Email vs Biometric

**4d. Account Takeover Prevention**
- File: `docs/MFA_SECURITY_EVALUATION.md` section "Threat: Password Compromise"
- Demonstrates how TOTP prevents account takeover even if password is stolen

---

## Outcome 5: Develop and integrate 2FA mechanism

**Objective:** Implement working MFA in the application.

### Evidence

**5a. TOTP Enrollment**
- File: `src/services/firebase/firebaseMfaService.ts`
  - `enrollTotp()`: Generates secret and QR code
  - `verifyTotpEnrollment()`: Validates code and completes enrollment

**5b. TOTP Verification**
- File: `src/services/firebase/firebaseMfaService.ts`
  - `verifyTotp()`: Validates 6-digit code during sign-in

**5c. MFA Sign-In Flow**
- File: `src/app/AuthContext.tsx`
  - Integration point for MFA challenge
  - File: `src/domain/interfaces/index.ts`
  - `MfaRequiredError` for handling MFA requirement

**5d. UI for MFA**
- File: `src/pages/SecuritySettingsPage.tsx`
  - Security settings page shows MFA capabilities
  - File: `src/hooks/useMfa.ts`
  - Hook for MFA operations (todo: MfaChallengePage component)

**5e. Firebase Enforcement**
- MFA challenge handled by Firebase SDK (not bypassed in frontend)
- Session created only after successful MFA verification
- File: `docs/MFA_SECURITY_EVALUATION.md` section "Firebase TOTP Implementation"
  - Sign-in flow demonstrates Firebase enforcement

**5f. Unenrollment**
- File: `src/services/firebase/firebaseMfaService.ts`
  - `unenrollTotp()`: Remove MFA from account
  - Requires reauthentication (security best practice)

---

## Outcome 6: Assess effectiveness through testing and evaluation

**Objective:** Comprehensive testing and evaluation of auth system.

### Evidence

**6a. Unit and Component Tests**
- Tests directory structure created: `src/tests/unit/`, `src/tests/components/`
- Setup: `src/tests/setup.ts` with Vitest + React Testing Library
- npm scripts: `npm run test`, `npm run test:coverage`

**6b. MERN Integration Tests**
- Structure: `src/tests/integration/mern/`
- Against real Express backend (port 3000)
- Tests: registration, login, cookie authentication, todo CRUD, logout

**6c. Firebase Integration Tests**
- Structure: `src/tests/integration/firebase/`
- Against Firebase Emulator (ports 9099 for Auth, 8080 for Firestore)
- Tests: auth flow, Firestore read/write, Security Rules, MFA (where supported)

**6d. E2E Tests**
- File: `playwright.config.ts`
- Separate projects for MERN and Firebase providers
- npm scripts: `npm run e2e`, `npm run e2e:mern`, `npm run e2e:firebase`

**6e. Security Evaluation**
- File: `docs/AUTH_SECURITY_EVALUATION.md`
  - MERN: IDOR vulnerability identified and analyzed
  - Firebase: Ownership enforcement and Security Rules analysis
  - Recommendations for fixes

**6f. MFA Security Evaluation**
- File: `docs/MFA_SECURITY_EVALUATION.md`
  - Threat analysis: password compromise, lost device, QR interception, social engineering
  - Comparison with SMS, Email, Biometric alternatives
  - Implementation status and test limitations

**6g. UX Evaluation**
- File: `docs/UX_EVALUATION.md`
  - Checklist for login, registration, CRUD, MFA
  - Accessibility criteria
  - Mobile responsiveness
  - Student feedback template

---

## Summary

| Outcome | Location | Status |
|---------|----------|--------|
| 1. Provider Exploration | README, docs/ | ✅ Complete |
| 2. Firebase Investigation | docs/, src/ | ✅ Complete |
| 3. Firebase Implementation | src/services/firebase/ | ✅ Complete (MFA stub) |
| 4. 2FA Exploration | docs/, README | ✅ Complete |
| 5. 2FA Development | src/services/firebase/firebaseMfaService.ts | ⏳ Phase 7 |
| 6. Assessment & Testing | Tests + evaluations | ⏳ Phase 8 |

## Test Execution Plan

**Phase 1-2 (MERN Foundation):**
- [ ] Component tests: LoginPage, RegisterPage, TodosPage
- [ ] Integration: MERN auth endpoints
- [ ] E2E: MERN happy path (register → login → create todo → logout)

**Phase 3 (Firebase Integration):**
- [ ] Component tests: Same pages with Firebase
- [ ] Integration: Firebase auth and Firestore
- [ ] Security Rules: Ownership enforcement

**Phase 7 (MFA):**
- [ ] Unit tests: TOTP code generation
- [ ] Component tests: MFA enrollment UI
- [ ] Integration: Firebase MFA challenge
- [ ] E2E: MFA sign-in flow

**Phase 8 (Final):**
- [ ] Coverage report
- [ ] Security audit checklist
- [ ] UX testing with real users (if available)

---

**Completion Date:** To be updated as phases complete.
