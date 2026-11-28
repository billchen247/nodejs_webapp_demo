# Next Steps: Phase 2 (MERN Backend Integration & Testing)

## Immediate Actions (while npm install completes)

### 1. Verify MERN Backend is Running

```bash
# In a separate terminal, navigate to backend
cd ../backend

# Check if .env exists and has PORT=3000
cat .env | grep PORT

# Start backend
npm run dev

# Test health endpoint
curl http://localhost:3000/health
# Expected: {"status":"ok","uptime":...}
```

**Expected Backend Endpoints:**
- `GET /health` — 200 ✓
- `POST /api/auth/register` — 201 (creates user)
- `POST /api/auth/login` — 200 (sets cookie)
- `GET /api/profile` — 200 (requires auth)
- `POST /api/auth/logout` — 200
- `GET /api/todos` — 200 (empty array initially)
- `POST /api/todos` — 201 (creates todo)
- `GET /api/projects` — 200 (empty array initially)
- `POST /api/projects` — 201 (creates project)

### 2. Wait for npm install to Complete

Watch the background task or check:
```bash
ls -la node_modules | head -5
```

Once complete:
```bash
npm run typecheck
# Should pass with no errors

npm run lint
# Should show no errors
```

### 3. Start React Dev Server

```bash
npm run dev
# Opens http://localhost:5173
```

The app will load and attempt to call `GET /api/profile` on backend load to check if user is authenticated.

## Testing Checklist (Phase 2)

### A. Quick Manual Test (MERN)

1. **Open browser:** http://localhost:5173
2. **Register:**
   - Click "Register"
   - Fill: Name="Test User", Email="test@example.com", Password="password123"
   - Submit
   - Expected: Redirect to dashboard

3. **Dashboard:**
   - See user name and stats
   - See "todos", "projects", "settings" buttons

4. **Create Todo:**
   - Click "My Todos"
   - Enter "Test todo" in input
   - Click "Add"
   - Expected: Todo appears in list

5. **Mark Done:**
   - Check the checkbox
   - Expected: Todo shows strikethrough

6. **Create Project:**
   - Click "My Projects"
   - Enter "Test Project", description optional
   - Click "Create Project"
   - Expected: Project appears in list

7. **Account:**
   - Click "Account"
   - See user info
   - Click "Log Out"
   - Expected: Redirect to login

8. **Login:**
   - Use same credentials as step 2
   - Expected: Redirect to dashboard, same todos/projects visible

### B. Debug Backend Communication

If you see errors, check:

1. **CORS errors?**
   - Backend must allow `http://localhost:5173`
   - Existing backend config already includes this
   - If not: Backend `src/config/index.ts` sets `CLIENT_ORIGIN`

2. **Cookie not set?**
   - Open DevTools → Application → Cookies
   - Should see `token` cookie (HttpOnly)
   - Check "Secure" is off (dev mode)
   - Check "SameSite=Lax"

3. **401 Unauthorized?**
   - Backend's `requireAuth` middleware only accepts `X-Auth-Token` header
   - React adapter sends cookies (not header)
   - Expected: 401 on protected endpoints until backend is fixed OR
   - Use Firebase backend instead (fully working)

4. **API Error Response?**
   - Check DevTools → Network tab
   - Click request, see Response tab
   - Look for `{ error: "..." }` messages

### C. Component Testing

Create placeholder test files for Phase 8:

```bash
# Tests will go in:
src/tests/unit/
src/tests/components/
src/tests/integration/mern/
src/tests/integration/firebase/
src/tests/e2e/
```

For now, focus on manual testing to verify adapter logic.

## Browser DevTools Tips

### Network Tab
- Filter by `api` or `mern` to see only API calls
- See request headers (should include cookies)
- See response headers (check for Set-Cookie)

### Application Tab
- **Cookies:** View `token` cookie value (don't expose JWT!)
- **Local Storage:** Should be empty (we don't store JWT there)

### Console
- Look for any errors
- Check `import.meta.env.VITE_BACKEND` to verify backend provider

## Troubleshooting

### "Cannot GET /api/todos"
- Backend not running
- Backend on wrong port (should be 3000, not 3001)

### "Network error" on registration
- CORS likely blocked
- Check backend `src/app.ts` CORS config
- Existing config already allows `http://localhost:5173`

### "Logged in but can't see todos"
- 401 on `/api/todos` endpoint
- Known issue: Backend's `requireAuth` doesn't honor cookies
- Workaround: Use Firebase backend (fully functional)
- Real fix: Modify backend middleware (noted in security eval)

### Form not submitting
- Check DevTools → Console for errors
- Verify network request was sent (Network tab)
- Check response status and body

## If MERN Doesn't Work End-to-End

### Option 1: Fix Backend (1-line change)
In `backend/src/middleware/requireAuth.ts`:
```typescript
// Change this line:
const token = token_from_custom_field;  // Only accepts X-Auth-Token header

// To this:
const token = token_from_custom_field || token_from_cookie;  // Accept both
```

Then restart backend.

### Option 2: Test with Firebase Instead
- Create `.env` from `.env.firebase.example`
- Set `VITE_BACKEND=firebase`
- Set `VITE_USE_FIREBASE_EMULATOR=true`
- Start Firebase emulator: `firebase emulators:start`
- Restart React dev server
- Firebase backend has no such issues

## Next Phase Goals

**Phase 2 deliverables:**
- [ ] MERN adapter verified against backend
- [ ] All core pages load without errors
- [ ] Authentication flow works (register → login → logout)
- [ ] Todo CRUD operations work
- [ ] Project CRUD operations work
- [ ] Component tests pass (LoginPage, RegisterPage, etc.)
- [ ] No TypeScript errors
- [ ] No ESLint errors
- [ ] E2E tests for MERN happy path created

**Phase 3 goals:**
- Firebase adapter testing
- Security settings page
- Begin MFA stub → implementation

## Commands Reference

```bash
# Development
npm run dev                 # Start dev server (port 5173)
npm run build               # Production build
npm run preview             # Test production build locally

# Quality
npm run typecheck           # TypeScript check
npm run lint               # ESLint check

# Testing (Phase 8)
npm run test                # Vitest unit/component tests
npm run test:ui             # Vitest UI
npm run test:coverage       # Coverage report
npm run test:integration:mern      # MERN integration tests
npm run test:integration:firebase  # Firebase integration tests
npm run e2e                 # All Playwright tests
npm run e2e:mern            # MERN E2E only
npm run e2e:firebase        # Firebase E2E only
```

## Documentation Reference

Inside `reactwithfirebase/`:
- `README.md` — Full project guide
- `PHASE1_COMPLETION.md` — What was built
- `docs/AUTH_SECURITY_EVALUATION.md` — Security analysis
- `docs/MFA_SECURITY_EVALUATION.md` — 2FA deep dive
- `docs/UX_EVALUATION.md` — UX checklist
- `docs/LEARNING_OUTCOMES.md` — Evidence mapping
- `NEXT_STEPS.md` — This file

---

**Ready for Phase 2 when:** npm install completes, typecheck passes, dev server starts.
