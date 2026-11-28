# Todo App with MERN and Firebase Backends

A React application demonstrating interchangeable backend providers (MERN REST API and Firebase) with comprehensive authentication features including Two-Factor Authentication (2FA/MFA).

## Project Overview

This application is built for a college-level full-stack web development course and serves as a learning platform for understanding modern authentication systems, backend abstraction patterns, and secure application architecture.

**Key Features:**
- Interchangeable backends (MERN or Firebase)
- Cookie-based authentication (MERN) or Firebase Authentication
- Todo and project management
- Two-Factor Authentication with TOTP (Firebase only)
- Email verification and password reset (Firebase)
- Google sign-in (Firebase)
- Comprehensive test suite (unit, integration, E2E)

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, React Router
- **HTTP Client:** Axios (MERN)
- **Firebase:** Firebase SDK (Auth, Firestore)
- **Testing:** Vitest, React Testing Library, Playwright
- **Build:** Vite, TypeScript
- **Code Quality:** ESLint

## Learning Outcomes

This project addresses six key learning outcomes:

1. **Explore different authentication providers** — Compare MERN and Firebase approaches
2. **Investigate Firebase** — Understand Firebase Authentication features
3. **Implement Firebase integration** — Build a working Firebase adapter
4. **Explore 2FA/MFA** — Understand authentication factors and their importance
5. **Develop 2FA mechanism** — Implement TOTP MFA with Firebase
6. **Assess through testing** — Write comprehensive tests and security evaluations

## Backend Comparison

| Feature | MERN REST API | Firebase |
|---------|---------------|----------|
| **Authentication** | Email/password via Express + HttpOnly JWT | Firebase Authentication |
| **API Communication** | HTTP REST | Firebase SDK |
| **Data Storage** | MongoDB/Mongoose | Cloud Firestore |
| **Backend Implementation** | Existing Express server | Firebase managed services |
| **Security** | Backend auth + authorization | Firebase Auth + Security Rules |
| **MFA** | Not implemented | TOTP via Identity Platform |
| **Email Verification** | Manual implementation | Built-in |
| **Password Reset** | Manual implementation | Built-in |
| **Google Sign-In** | Manual integration | Built-in |

## Project Structure

```text
src/
  app/
    App.tsx                    — Main app component
    AuthContext.tsx            — Auth state provider
    router.tsx                 — Route definitions
  components/
    common/                    — Shared UI components (todo)
    layout/                    — Layout components (todo)
    auth/                      — Auth-specific components (todo)
    todos/                     — Todo components (todo)
    projects/                  — Project components (todo)
    security/                  — Security/MFA components (todo)
  pages/
    LoginPage.tsx              — Login page
    RegisterPage.tsx           — Registration page
    DashboardPage.tsx          — Dashboard / home
    TodosPage.tsx              — Todos CRUD
    ProjectsPage.tsx           — Projects list
    ProjectDetailsPage.tsx     — Project details
    AccountPage.tsx            — Account settings
    SecuritySettingsPage.tsx   — Security settings
    NotFoundPage.tsx           — 404 page
  domain/
    types/index.ts             — Domain model types
    interfaces/index.ts        — Service interfaces
  services/
    providerFactory.ts         — Dependency injection
    mern/                      — MERN adapter
      apiClient.ts
      mernAuthService.ts
      mernTodoRepository.ts
      mernProjectRepository.ts
    firebase/                  — Firebase adapter
      firebaseConfig.ts
      firebaseAuthService.ts
      firebaseTodoRepository.ts
      firebaseProjectRepository.ts
      firebaseMfaService.ts
  hooks/
    useAuth.ts                 — Auth hook
    useTodos.ts                — Todo CRUD hook
    useProjects.ts             — Project CRUD hook
    useMfa.ts                  — MFA hook
  tests/
    setup.ts                   — Vitest setup
    unit/                      — Unit tests (todo)
    components/                — Component tests (todo)
    integration/
      mern/                    — MERN integration tests (todo)
      firebase/                — Firebase integration tests (todo)
    e2e/                       — Playwright E2E tests (todo)
```

## Setup

### Prerequisites

- Node.js 22.6.0 or later
- npm or yarn
- For MERN: existing backend running on `http://localhost:3000`
- For Firebase: Firebase project (emulator for local dev)

### Installation

```bash
cd reactwithfirebase
npm install
```

### Environment Configuration

Copy `.env.example` to `.env` and set the backend provider:

```bash
cp .env.example .env
```

**For MERN backend:**
```env
VITE_BACKEND=mern
VITE_MERN_API_URL=http://localhost:3000
```

**For Firebase (with emulator):**
```env
VITE_BACKEND=firebase
VITE_USE_FIREBASE_EMULATOR=true
VITE_FIREBASE_PROJECT_ID=todo-mern-fullstack-dev
VITE_FIREBASE_API_KEY=...
# ... other Firebase credentials
```

## Running the Application

### Development Server

```bash
npm run dev
```

The app opens at `http://localhost:5173`.

### Build for Production

```bash
npm run build
npm run preview
```

## Authentication Explanation

### MERN Authentication Flow

1. User registers → POST `/api/auth/register` with email, password, name
2. Server creates user and returns `{user}` with HttpOnly cookie `token` set
3. Browser automatically sends cookie on subsequent requests (`withCredentials: true`)
4. React never reads or stores the JWT
5. Protected routes use `/api/profile` to check authentication on app load

### Firebase Authentication Flow

1. User registers → `createUserWithEmailAndPassword()`
2. Firebase creates user and signs them in automatically
3. `onAuthStateChanged()` detects the signed-in user
4. React stores user state in context
5. Firestore Security Rules enforce user ownership on data access

### Why Different Approaches?

- **MERN:** Demonstrates traditional cookie-based sessions used by many existing applications
- **Firebase:** Shows managed authentication services reducing backend complexity

Both are production-ready; choose based on your infrastructure and preferences.

## 2FA / MFA Explanation

### Authentication Factors

An **authentication factor** is something used to verify identity:

- **Something you know** — password, PIN
- **Something you have** — phone, authenticator app, security key
- **Something you are** — biometric (fingerprint, face)

**Single-factor authentication (1FA):** Only password (insufficient)
**Two-factor authentication (2FA):** Exactly two different factors
**Multi-factor authentication (MFA):** Two or more factors

### TOTP (Time-based One-Time Password)

TOTP generates a 6-digit code that changes every 30 seconds using:
- A shared secret (stored securely)
- Current time
- HMAC-SHA1 algorithm

**Advantages:**
- No server communication needed to verify
- Works offline
- Industry standard

**Disadvantages:**
- Lost authenticator app = account lockout without recovery codes
- User must remember to back up secret codes
- Requires dedicated authenticator app

### MFA in This Application

**Firebase MFA:**
- Enrollment: User generates QR code, scans with authenticator app
- Sign-in: After password, user enters 6-digit code
- Unenrollment: Requires reauthentication

**MERN:** No MFA (backend intentionally kept unchanged)

## API Endpoints (MERN)

### Authentication

- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Sign in
- `POST /api/auth/logout` — Sign out
- `GET /api/profile` — Get current user

### Todos

- `GET /api/todos` — List todos for current user
- `GET /api/todos/:id` — Get single todo
- `POST /api/todos` — Create todo
- `PATCH /api/todos/:id` — Update todo
- `DELETE /api/todos/:id` — Delete todo

### Projects

- `GET /api/projects` — List projects
- `GET /api/projects/:id` — Get single project
- `POST /api/projects` — Create project
- `PATCH /api/projects/:id` — Update project
- `DELETE /api/projects/:id` — Delete project

## Firestore Data Model

```text
users/{userId}
  ├── todos/{todoId}
  │   ├── title: string
  │   ├── completed: boolean
  │   ├── createdAt: timestamp
  │   └── updatedAt: timestamp
  └── projects/{projectId}
      ├── name: string
      ├── description: string
      ├── createdAt: timestamp
      └── updatedAt: timestamp
```

## Firestore Security Rules

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;

      match /todos/{todoId} {
        allow read, write: if request.auth.uid == userId;
      }

      match /projects/{projectId} {
        allow read, write: if request.auth.uid == userId;
      }
    }
  }
}
```

## Testing

### Unit and Component Tests

```bash
npm run test
npm run test:ui
npm run test:coverage
```

### Integration Tests

MERN (requires running backend and local MongoDB):
```bash
npm run test:integration:mern
```

Firebase (requires emulator):
```bash
npm run test:integration:firebase
```

### End-to-End Tests

```bash
npm run e2e                    # All tests
npm run e2e:mern               # MERN backend only
npm run e2e:firebase           # Firebase only
```

## Firebase Setup

### Firebase Console

1. Create a Firebase project: https://console.firebase.google.com
2. Enable Authentication (Email/Password and Google)
3. Enable Firestore
4. (Optional) Enable Identity Platform for MFA
5. Copy credentials to `.env`

### Firebase Emulator

For local development without Firebase credentials:

```bash
npm install -g firebase-tools
firebase emulators:start
```

Then set `VITE_USE_FIREBASE_EMULATOR=true` in `.env`.

## Security Considerations

### MERN Backend

- ✅ Uses HttpOnly cookie (not accessible to JavaScript)
- ✅ SameSite=Lax prevents CSRF
- ✅ React never reads JWT
- ⚠️ **IDOR vulnerability:** `/api/todos/:id` and `/api/projects/:id` have no owner check — any authenticated user can access any todo/project

### Firebase

- ✅ No secrets in React (tokens managed by SDK)
- ✅ Security Rules enforce ownership
- ✅ TOTP requires 2FA factor verification

### General

- ⚠️ Frontend route protection is not sufficient — backend still authorizes
- ⚠️ TOTP alone doesn't prevent account takeover if password is compromised
- ✅ Both backends require HTTPS in production
- ⚠️ Lost authenticator app without recovery codes = account lockout

## Deployment

### React to Vercel/Netlify

```bash
npm run build
# Deploy the dist/ folder
```

### Firebase Hosting (SPA)

Add to `firebase.json`:
```json
{
  "hosting": {
    "public": "dist",
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

Then:
```bash
firebase deploy
```

## Troubleshooting

### "Invalid VITE_BACKEND"

Ensure `.env` has `VITE_BACKEND=mern` or `VITE_BACKEND=firebase`.

### CORS errors (MERN)

- Backend must run on `http://localhost:3000`
- Backend CORS config must include `http://localhost:5173`
- Existing backend has this configured already

### Firebase Emulator connection refused

- Start emulator: `firebase emulators:start`
- Ensure ports 9099 (Auth) and 8080 (Firestore) are free

### TOTP enrollment fails

- Firebase Identity Platform may not be enabled
- Check Firebase Console → Authentication → Sign-in method → Enable TOTP

## Documentation

For detailed information, see:
- `docs/AUTH_SECURITY_EVALUATION.md` — Security analysis
- `docs/MFA_SECURITY_EVALUATION.md` — 2FA/MFA specifics
- `docs/UX_EVALUATION.md` — User experience assessment
- `docs/LEARNING_OUTCOMES.md` — Evidence mapping

## Contributing

This is an educational project. All code follows the existing repository style:
- 4-space indentation
- Double quotes
- One component per file
- Banner comments explaining concepts

## License

MIT
