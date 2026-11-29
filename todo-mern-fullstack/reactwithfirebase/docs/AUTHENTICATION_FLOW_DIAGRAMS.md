# Authentication Flow Diagrams

Mermaid diagrams (render on GitHub or in a Mermaid-aware viewer). They describe what the code does; the MFA flows
describe expected Firebase behaviour that has **not** been verified against a real project (see [TEST_RESULTS.md](TEST_RESULTS.md)).

## 1. Provider selection

```mermaid
flowchart LR
  ENV[VITE_BACKEND] --> F{createServices}
  F -->|mern| M[MERN adapters<br/>apiClient + repositories]
  F -->|firebase| B[Firebase adapters<br/>Auth + Firestore + MFA]
  F -->|other| E[Startup error]
  M --> S[BackendServices]
  B --> S
  S --> C[AuthContext / hooks]
  C --> UI[Pages and components]
```

## 2. MERN login (as implemented)

```mermaid
sequenceDiagram
  participant U as User
  participant R as React (AuthContext)
  participant A as apiClient (in-memory token)
  participant S as Express backend
  U->>R: email + password
  R->>A: POST /api/auth/login
  A->>S: credentials
  S-->>A: 200 {user}, Set-Cookie token (HttpOnly), X-Auth-Token header
  A->>A: keep X-Auth-Token in memory only
  A-->>R: user
  Note over R,S: Later requests send X-Auth-Token. The server ignores the cookie.
  U->>R: reload page
  Note over R: memory cleared -> next request 401 -> /login
```

## 3. Firebase email/password registration and verification

```mermaid
sequenceDiagram
  participant U as User
  participant R as React
  participant F as Firebase Auth
  U->>R: register
  R->>F: createUserWithEmailAndPassword
  F-->>R: user (emailVerified=false)
  R->>F: sendEmailVerification
  F-->>U: email with link
  U->>F: opens link
  U->>R: "I have verified" -> reload user
  R->>F: user.reload()
  F-->>R: emailVerified=true
```

## 4. Google sign-in

```mermaid
sequenceDiagram
  participant R as React
  participant F as Firebase Auth
  participant G as Google
  R->>F: signInWithPopup(GoogleAuthProvider)
  F->>G: OAuth popup
  G-->>F: identity
  F-->>R: user
  alt popup closed
    F-->>R: auth/popup-closed-by-user -> friendly message
  else same email, other provider
    F-->>R: account-exists-with-different-credential -> message (no linking)
  end
```

## 5. TOTP enrollment

```mermaid
sequenceDiagram
  participant U as User
  participant R as React
  participant F as Firebase Auth
  U->>R: open /account/security/mfa
  R->>R: email verified? else block
  R->>F: multiFactor(user).getSession()
  alt requires-recent-login
    F-->>R: error
    R->>U: ReauthDialog (password or Google)
    U->>R: credentials
    R->>F: reauthenticate, retry once
  end
  R->>F: TotpMultiFactorGenerator.generateSecret(session)
  F-->>R: secret (kept in memory)
  R-->>U: QR + manual key
  U->>R: 6-digit code from authenticator app
  R->>F: enroll(assertion)
  F-->>R: factor enrolled
```

## 6. Sign-in with MFA

```mermaid
sequenceDiagram
  participant U as User
  participant R as AuthContext
  participant F as Firebase Auth
  U->>R: email + password
  R->>F: signInWithEmailAndPassword
  F-->>R: auth/multi-factor-auth-required (resolver)
  R->>R: MfaRequiredError -> pendingMfa = resolver, user = null
  R-->>U: navigate /login/mfa
  U->>R: 6-digit code
  R->>F: resolver.resolveSignIn(TOTP assertion)
  alt valid
    F-->>R: signed-in user
    R->>R: clear pendingMfa, set user
  else invalid
    F-->>R: auth/invalid-verification-code -> error, stay on page
  end
```

## 7. MFA unenrollment

```mermaid
flowchart TD
  A[Security page: Remove] --> B[ConfirmDialog]
  B -->|cancel| X[Stay]
  B -->|confirm| C[multiFactor.unenroll]
  C -->|requires-recent-login| D[ReauthDialog<br/>+ TOTP code if enrolled]
  D --> C
  C -->|ok| E[Refresh factor list]
```

## 8. Where authorization is enforced

```mermaid
flowchart LR
  subgraph Client[Browser - untrusted]
    G[ProtectedRoute: UX only]
  end
  Client -->|X-Auth-Token| MW[requireAuth middleware<br/>MERN: list/create scoped, /:id NOT]
  Client -->|Firebase ID token| RU[Firestore Security Rules<br/>uid == path userId]
```
