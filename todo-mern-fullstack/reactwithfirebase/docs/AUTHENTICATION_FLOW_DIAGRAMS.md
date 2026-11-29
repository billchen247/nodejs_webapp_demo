# Authentication Flow Diagrams

## 1. MERN Registration & Login Flow

```
┌─────────────────────────────────────────────────────────┐
│ MERN Authentication Flow                                 │
└─────────────────────────────────────────────────────────┘

REGISTRATION:
─────────────────────────────────────────────────────────

User Browser                Express API              MongoDB
    │                            │                        │
    ├─ POST /api/auth/register   │                        │
    │  {name, email, password}   │                        │
    │──────────────────────────→ │                        │
    │                            │ Validate, hash         │
    │                            │ password               │
    │                            ├─ Create user ────────→ │
    │                            │ Save to DB ←──────────┤
    │                            │                        │
    │                            │ Generate JWT           │
    │                            │ Set X-Auth-Token       │
    │  200 OK                    │ Set HttpOnly cookie    │
    │  Set-Cookie: token=...     │                        │
    │  X-Auth-Token: jwt...      │                        │
    │←────────────────────────── │                        │
    │                            │                        │
    │ Store JWT in memory        │                        │
    │ (Axios interceptor)        │                        │
    │                            │                        │


LOGIN:
─────────────────────────────────────────────────────────

User Browser                Express API              MongoDB
    │                            │                        │
    ├─ POST /api/auth/login      │                        │
    │  {email, password}         │                        │
    │──────────────────────────→ │                        │
    │                            │                        │
    │                            │ Find user ────────────→ │
    │                            │ Check password ←──────┤
    │                            │ Generate JWT          │
    │                            │ Set X-Auth-Token      │
    │  200 OK                    │                        │
    │  Set-Cookie: token=...     │                        │
    │  X-Auth-Token: jwt...      │                        │
    │←────────────────────────── │                        │
    │                            │                        │
    │ Store JWT in memory        │                        │
    │ Set auth state             │                        │
    │                            │                        │


SUBSEQUENT REQUESTS:
─────────────────────────────────────────────────────────

User Browser                Express API              MongoDB
    │                            │                        │
    ├─ GET /api/todos           │                        │
    │  (Axios interceptor adds:) │                        │
    │  X-Auth-Token: jwt...      │                        │
    │  Cookie: (auto)            │                        │
    │──────────────────────────→ │                        │
    │                            │                        │
    │                            │ Verify JWT             │
    │                            │ Extract userId         │
    │                            │ Query todos ──────────→ │
    │                            │ for this user ←────────┤
    │  200 OK [todos...]         │                        │
    │←────────────────────────── │                        │
    │                            │                        │


LOGOUT:
─────────────────────────────────────────────────────────

User Browser                Express API              MongoDB
    │                            │                        │
    ├─ POST /api/auth/logout     │                        │
    │  X-Auth-Token: jwt...      │                        │
    │──────────────────────────→ │                        │
    │                            │ Clear session          │
    │  200 OK                    │ (Backend clears       │
    │  Set-Cookie: token=        │  cookie data)         │
    │  (empty - deletes cookie)  │                        │
    │←────────────────────────── │                        │
    │                            │                        │
    │ Clear JWT from memory      │                        │
    │ Clear auth state           │                        │
    │                            │                        │

```

---

## 2. Firebase Registration & Login Flow

```
┌─────────────────────────────────────────────────────────┐
│ Firebase Authentication Flow                             │
└─────────────────────────────────────────────────────────┘

REGISTRATION:
─────────────────────────────────────────────────────────

User Browser                Firebase Auth        Firestore
    │                            │                    │
    ├─ createUserWithEmailAndPassword()               │
    │  {email, password}                              │
    │──────────────────────────→ │                    │
    │                            │ Validate           │
    │                            │ Hash password      │
    │                            │ Create user        │
    │                            ├─ Create /users/{uid} ──→
    │                            │ Update profile     │
    │                            │ Send verification  │
    │                            │ email              │
    │  FirebaseUser object       │                    │
    │←────────────────────────── │                    │
    │                            │                    │
    │ Update React auth state    │                    │
    │ onAuthStateChanged         │                    │
    │ Fire context update        │                    │
    │                            │                    │


LOGIN (without MFA):
─────────────────────────────────────────────────────────

User Browser                Firebase Auth        Firestore
    │                            │                    │
    ├─ signInWithEmailAndPassword()                   │
    │  {email, password}                              │
    │──────────────────────────→ │                    │
    │                            │ Verify credentials │
    │                            │ Generate tokens    │
    │                            │ (stored in SDK)    │
    │  FirebaseUser object       │                    │
    │←────────────────────────── │                    │
    │                            │                    │
    │ onAuthStateChanged fires   │                    │
    │ Update auth state          │                    │
    │ Redirect to app            │                    │
    │                            │                    │


LOGIN (with MFA enrolled):
─────────────────────────────────────────────────────────

User Browser                Firebase Auth        Firestore
    │                            │                    │
    ├─ signInWithEmailAndPassword()                   │
    │  {email, password}                              │
    │──────────────────────────→ │                    │
    │                            │ Verify credentials │
    │                            │ Check MFA enrolled │
    │  Error: MFA Required       │                    │
    │  (MfaError)                │                    │
    │←────────────────────────── │                    │
    │                            │                    │
    │ Show MFA challenge screen  │                    │
    │ User enters TOTP code      │                    │
    │                            │                    │
    ├─ Call MFA resolver         │                    │
    │  with verification code    │                    │
    │──────────────────────────→ │                    │
    │                            │ Verify TOTP code   │
    │                            │ Generate tokens    │
    │  FirebaseUser object       │                    │
    │←────────────────────────── │                    │
    │                            │                    │
    │ Logged in successfully     │                    │
    │ Redirect to app            │                    │
    │                            │                    │


SUBSEQUENT REQUESTS:
─────────────────────────────────────────────────────────

User Browser                Firebase SDK         Firestore
    │                            │                    │
    ├─ db.collection('todos')   │                    │
    │  .where('userId', '==',    │                    │
    │         currentUser.uid)   │                    │
    │──────────────────────────→ │                    │
    │                            │ Check Security     │
    │                            │ Rules              │
    │                            │ (must auth.uid ==  │
    │                            │  userId)           │
    │                            ├─ Query todos ────→ │
    │                            │ for this user ←────┤
    │  todos snapshot            │                    │
    │←────────────────────────── │                    │
    │                            │                    │


LOGOUT:
─────────────────────────────────────────────────────────

User Browser                Firebase Auth        Firestore
    │                            │                    │
    ├─ signOut()                 │                    │
    │──────────────────────────→ │                    │
    │                            │ Clear tokens       │
    │                            │ Clear session      │
    │  Success                   │                    │
    │←────────────────────────── │                    │
    │                            │                    │
    │ onAuthStateChanged fires   │                    │
    │ Clear auth state           │                    │
    │ Redirect to login          │                    │
    │                            │                    │

```

---

## 3. MFA Enrollment Flow

```
┌─────────────────────────────────────────────────────────┐
│ Firebase MFA TOTP Enrollment                             │
└─────────────────────────────────────────────────────────┘

User Flow:
─────────────────────────────────────────────────────────

User Browser              Firebase MFA         Authenticator App
    │                            │                        │
    │ 1. Click "Enable MFA"      │                        │
    ├─ enrollMfa()               │                        │
    │──────────────────────────→ │                        │
    │                            │ Generate secret key    │
    │                            │ Create QR code         │
    │                            │ Return:                │
    │                            │  - secret              │
    │                            │  - QR code             │
    │                            │  - manual key          │
    │  QR code + manual key      │                        │
    │←────────────────────────── │                        │
    │                            │                        │
    │ 2. Display QR code         │                        │
    │                            │                        │
    │ User scans QR code         │                        │
    ├─ Open authenticator ───────────────────────────────→
    │                            │                        │
    │                            │  Scan QR              │
    │                            │  Store secret         │
    │                            │  Start generating     │
    │                            │  codes (every 30s)    │
    │                            ├─ Show code: 123456    │
    │                            │  (valid 30 seconds)   │
    │  3. App shows code         │                        │
    │  User enters code ────────────────────────────────→
    │                            │                        │
    │ 4. Verify TOTP code        │                        │
    │  (user copied from app)    │                        │
    ├─ verifyMfaEnrollment()     │                        │
    │  code=123456               │                        │
    │──────────────────────────→ │                        │
    │                            │ Check code matches     │
    │                            │ Store enrollment       │
    │                            │ Generate recovery codes│
    │  Success                   │                        │
    │  recovery: [abc123, ...]   │                        │
    │←────────────────────────── │                        │
    │                            │                        │
    │ 5. Display recovery codes  │                        │
    │  "Save these codes"        │                        │
    │  User prints / screenshots │                        │
    │                            │                        │
    │ MFA is now enabled!        │                        │
    │                            │                        │

```

---

## 4. MFA Sign-in Flow

```
┌─────────────────────────────────────────────────────────┐
│ Firebase MFA Sign-in                                     │
└─────────────────────────────────────────────────────────┘

Step 1: First Factor
─────────────────────────────────────────────────────────

User Browser              Firebase Auth        Authenticator
    │                            │                    │
    │ Login page                 │                    │
    ├─ signInWithEmailAndPassword()                   │
    │  email, password           │                    │
    │──────────────────────────→ │                    │
    │                            │ Verify password    │
    │                            │ Check MFA enrolled │
    │  Error: MFA Required       │                    │
    │  (FirebaseError)           │                    │
    │←────────────────────────── │                    │
    │                            │                    │

Step 2: Second Factor
─────────────────────────────────────────────────────────

User Browser              Firebase Auth        Authenticator
    │                            │                    │
    │ Show MFA screen            │                    │
    │ "Enter TOTP code"          │                    │
    │                            │                    │
    │ User opens authenticator   │                    │
    ├─ Request code ───────────────────────────────→
    │                            │                    │
    │                            │  Time-based        │
    │                            │  code generated    │
    │                            │  TOTP(secret,      │
    │                            │        time)       │
    │                            │  = 654321          │
    │  Show: 654321              │                    │
    │  Valid: 30 seconds ←───────────────────────────┤
    │                            │                    │
    │ User enters: 654321        │                    │
    │                            │                    │
    │ Call MFA resolver          │                    │
    ├─ verifyMfaChallenge()      │                    │
    │  code=654321               │                    │
    │──────────────────────────→ │                    │
    │                            │ Verify code        │
    │                            │ Check time window  │
    │                            │ Generate tokens    │
    │  Success                   │                    │
    │  FirebaseUser object       │                    │
    │←────────────────────────── │                    │
    │                            │                    │
    │ Login complete!            │                    │
    │ Redirect to app            │                    │
    │                            │                    │

```

---

## 5. Authorization: Data Access

```
┌─────────────────────────────────────────────────────────┐
│ Authorization: User Accessing Their Own Data             │
└─────────────────────────────────────────────────────────┘

MERN Backend (Express + MongoDB):
─────────────────────────────────────────────────────────

User Browser (ID: user123)      Express API       MongoDB
    │                                 │                │
    ├─ GET /api/todos                │                │
    │  X-Auth-Token: jwt123          │                │
    │  (extracted by interceptor)    │                │
    │───────────────────────────────→│                │
    │                                 │ requireAuth    │
    │                                 │ middleware:    │
    │                                 │ - Verify token │
    │                                 │ - Extract      │
    │                                 │   userId       │
    │                                 ├─ Query:       │
    │                                 │  todos where  │
    │                                 │  userId ==    │
    │                                 │  user123 ────→│
    │                                 │               │
    │                                 │ [todo1,       │
    │                                 │ todo2]  ←─────┤
    │  todos (for user123 only)      │                │
    │───────────────────────────────→│                │
    │                                 │                │

Firebase (Firestore Security Rules):
─────────────────────────────────────────────────────────

User Browser (UID: user123)      Firebase SDK      Firestore
    │                                 │                │
    ├─ db.collection()                │                │
    │  .where('userId',               │                │
    │         '==',                   │                │
    │         currentUser.uid)        │                │
    │───────────────────────────────→│                │
    │                                 │                │
    │                                 │ Check rules:   │
    │                                 │ allow read if  │
    │                                 │ auth.uid ==    │
    │                                 │ resource.data  │
    │                                 │   .userId      │
    │                                 │                │
    │                                 ├─ Query:       │
    │                                 │  /users/user123
    │                                 │  /todos ──────→│
    │                                 │               │
    │                                 │ [todo1,       │
    │                                 │  todo2]  ←────┤
    │  todos (for user123 only)      │                │
    │───────────────────────────────→│                │
    │                                 │                │

```

---

## 6. Authentication vs Authorization

```
┌─────────────────────────────────────────────────────────┐
│ The Difference: Authentication vs Authorization         │
└─────────────────────────────────────────────────────────┘

AUTHENTICATION: "Who are you?"
─────────────────────────────────────────────────────────

Action: Verify identity
Examples:
  ✓ Login with password
  ✓ TOTP code verification
  ✓ Google sign-in

Result: "You are authenticated as User ID: 12345"

Question Asked: Am I who I say I am?


AUTHORIZATION: "What can you access?"
─────────────────────────────────────────────────────────

Action: Check permissions
Examples:
  ✓ Can this user read this todo?
  ✓ Can this user delete this project?
  ✓ Can this user modify this document?

Result: "Yes, you can access this resource"
        OR
        "No, you cannot access this resource"

Question Asked: Do I have permission to do this?


Full Auth Flow:
─────────────────────────────────────────────────────────

1. User logs in with email + password
   ↓
   AUTHENTICATION
   "Verified: This is User 12345"
   ↓

2. User requests their todos
   ↓
   AUTHORIZATION
   "Check: Can User 12345 read todos for User 12345?"
   "Yes! These are their own todos"
   ↓

3. User tries to delete another user's project
   ↓
   AUTHORIZATION
   "Check: Can User 12345 delete Project of User 999?"
   "No! This is not their project"
   ↓
   Error: Forbidden (403)

```

