# Quick Start Guide

## Prerequisites

- Node.js 22.6.0+
- npm 11.20.0+
- Backend running on port 3000 (or update `.env`)

## Setup (One-time)

```bash
cd /Users/bill.chen/workspace/mern/nodejs_webapp_demo/todo-mern-fullstack/reactwithfirebase

# Copy environment template
cp .env.mern.example .env

# If not already installed
npm install
```

## Start the App

### Terminal 1 - Backend
```bash
cd ../backend
npm run dev
# Should show: "Server listening on port 3000"
```

### Terminal 2 - Frontend
```bash
npm run dev
# Should open http://localhost:5173 in your browser
```

## First Test

1. **Register:** Name=Test, Email=test@example.com, Password=password123
2. **Create Todo:** "Buy milk"
3. **Mark Done:** Check the box
4. **Create Project:** Name="Learning React"
5. **Logout:** Click "Logout" in header
6. **Login:** Use same credentials

If everything appears and persists, it's working!

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Port 5173 in use | `npm run dev -- --port 5174` |
| Port 3000 in use | Update `.env` VITE_MERN_API_URL |
| "Cannot GET /api/..." | Backend not running, check Terminal 1 |
| "Network error" | Check CORS, backend should allow `http://localhost:5173` |
| Form not submitting | Check browser console for errors |

## Commands

```bash
npm run dev              # Development server
npm run build            # Production build
npm run typecheck        # TypeScript check
npm run lint             # ESLint check
npm run test             # Vitest unit tests (Phase 8)
npm run e2e              # Playwright tests (Phase 8)
```

## Environment Variables

```env
# Backend type (mern or firebase)
VITE_BACKEND=mern

# MERN API URL
VITE_MERN_API_URL=http://localhost:3000

# Firebase config (for Firebase testing later)
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

---

For detailed documentation, see `README.md` and `IMPLEMENTATION_REPORT.md`.
