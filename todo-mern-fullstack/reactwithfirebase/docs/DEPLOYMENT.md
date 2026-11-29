# Deployment Guide

## Overview

This document explains how to deploy the React application with both MERN and Firebase backends.

---

## Part 1: MERN Backend Deployment

### Prerequisites
- Node.js 18+
- Express server already deployed
- MongoDB accessible from frontend origin
- HTTPS in production

### Environment Variables

```env
VITE_BACKEND=mern
VITE_MERN_API_URL=https://your-api-domain.com
NODE_ENV=production
```

### Deployment Steps

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Deploy to hosting (examples):**

   **Vercel:**
   ```bash
   npm install -g vercel
   vercel deploy
   ```

   **Netlify:**
   ```bash
   npm install -g netlify-cli
   netlify deploy --prod --dir=dist
   ```

   **GitHub Pages (with Hash Router - requires modification):**
   ```bash
   npm run build
   git add dist
   git commit -m "Deploy"
   git push
   ```

3. **Configure CORS on backend:**
   ```javascript
   // Express backend
   app.use(cors({
       origin: process.env.FRONTEND_URL,
       credentials: true,
   }));
   ```

4. **Verify cookie security:**
   ```javascript
   // Backend should set cookies as:
   res.cookie('token', jwt, {
       httpOnly: true,
       secure: true,  // HTTPS only
       sameSite: 'lax',
       domain: 'yourdomain.com',
   });
   ```

### Production Checklist

- ✅ HTTPS enabled on both frontend and backend
- ✅ CORS configured to allow credentials
- ✅ Cookies set with Secure, HttpOnly, SameSite
- ✅ HSTS header configured
- ✅ CSP header set appropriately
- ✅ Environment variables configured
- ✅ Error logging enabled
- ✅ Monitoring in place

---

## Part 2: Firebase Backend Deployment

### Prerequisites
- Firebase project created
- Firebase CLI installed
- Authentication enabled
- Firestore enabled
- Google Sign-in configured (optional)
- Identity Platform enabled for MFA (optional)

### Step 1: Firebase Project Setup

1. **Create Firebase project:**
   ```bash
   firebase init
   ```

2. **Select features:**
   - Hosting
   - Firestore
   - Authentication

3. **Configure Firebase:**
   ```bash
   firebase login
   firebase projects:list
   firebase use --add
   ```

### Step 2: Enable Services

**In Firebase Console:**

1. Authentication → Sign-in method:
   - ✅ Email/Password
   - ✅ Google (optional)

2. Firestore Database:
   - Create database in production mode
   - Choose region (closest to users)

3. Security Rules:
   - Deploy rules from `firestore.rules`

4. For MFA (optional):
   - Enable Identity Platform
   - Configure TOTP

### Step 3: Environment Variables

```env
VITE_BACKEND=firebase
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:...
VITE_GOOGLE_CLIENT_ID=abc.apps.googleusercontent.com
NODE_ENV=production
VITE_USE_FIREBASE_EMULATOR=false
```

### Step 4: Build and Deploy

1. **Build:**
   ```bash
   npm run build
   ```

2. **Deploy to Firebase Hosting:**
   ```bash
   firebase deploy
   ```

3. **Deploy Firestore Security Rules:**
   ```bash
   firebase deploy --only firestore:rules
   ```

4. **Configure SPA fallback:**
   ```json
   // firebase.json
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

### Step 5: Google Sign-in Configuration

1. **Firebase Console:**
   - Authentication → Sign-in method → Google
   - Add authorized redirect URIs

2. **Google Cloud Console:**
   - Create OAuth 2.0 credentials
   - Add authorized JavaScript origins

3. **Environment variable:**
   ```env
   VITE_GOOGLE_CLIENT_ID=your-google-client-id
   ```

### Production Checklist

- ✅ Firebase project created
- ✅ Authentication enabled
- ✅ Firestore in production mode
- ✅ Security rules deployed
- ✅ HTTPS enabled (Firebase Hosting provides)
- ✅ Environment variables configured
- ✅ Google Sign-in credentials created
- ✅ Email verification enabled
- ✅ Password reset enabled
- ✅ MFA configured (if used)

---

## Part 3: BrowserRouter SPA Fallback

**Important for client-side routing:**

Your application uses BrowserRouter with client-side routes like `/todos`, `/projects`, etc.

When users refresh or access routes directly, the server must return `index.html` so React can handle routing.

### Vercel

No configuration needed - Vercel auto-detects SPA.

### Netlify

```toml
# netlify.toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### Firebase Hosting

```json
// firebase.json
{
  "hosting": {
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

### Traditional Server (Node/Express)

```javascript
app.use(express.static('dist'));
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});
```

---

## Part 4: Monitoring & Logging

### MERN Provider

**Monitor:**
- Backend uptime
- API response times
- Authentication failures
- CORS issues

**Tools:**
- Sentry (error logging)
- DataDog (monitoring)
- CloudWatch (AWS logs)

### Firebase Provider

**Monitor:**
- Firebase Console → Authentication → Usage
- Firebase Console → Firestore → Metrics
- Cloud Logging

**Tools:**
- Firebase Console (built-in)
- Cloud Logging (GCP)
- Google Analytics (optional)

---

## Part 5: Troubleshooting

### CORS Issues

```
Error: Access to XMLHttpRequest blocked by CORS policy
```

**Solution:**
1. Check backend CORS configuration
2. Verify frontend URL is in allowed origins
3. Check `credentials: 'include'` or `withCredentials: true`

### Cookie Not Sent

```
Error: Cookie not being sent with requests
```

**Solution:**
1. Verify `withCredentials: true` in Axios
2. Check cookie domain matches
3. Verify HTTPS in production
4. Check SameSite setting

### Firestore Rules Blocking Access

```
Error: Missing or insufficient permissions
```

**Solution:**
1. Verify user is authenticated (console.log auth state)
2. Check Firestore rules match your data structure
3. Use Firebase Emulator to test rules locally

### Firebase Emulator Connection

```
Error: Failed to connect to Firestore emulator
```

**Solution:**
1. Ensure emulator is running: `firebase emulators:start`
2. Check ports are correct (8080 for Firestore, 9099 for Auth)
3. Verify `VITE_USE_FIREBASE_EMULATOR=true` in .env

---

## Part 6: Performance Optimization

### Bundle Size

Current build: ~1.2 MB (Gzip: ~350 KB)

**Optimize:**
1. Use dynamic imports for pages
2. Remove unused dependencies
3. Enable tree-shaking

### Lazy Loading

```typescript
import { lazy } from 'react';

const TodosPage = lazy(() => import('./pages/TodosPage'));
```

### Database Indexing

**Firebase Firestore:**
- Indexes auto-created for queries
- Composite indexes for complex queries

**MongoDB (MERN):**
- Index on `userId` for todos/projects
- Index on `createdAt` for sorting

---

## Conclusion

Both backends are production-ready. Choose based on your needs:
- **MERN:** When you need backend control
- **Firebase:** When you want managed services

