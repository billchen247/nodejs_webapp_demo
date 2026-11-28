# User Experience (UX) Evaluation

**Author:** Bill Chen  
**Date:** November 2026  
**Status:** To be completed with user testing

## Login Experience

### MERN Backend

**Flow:**
1. User enters email and password on login page
2. Click "Log In"
3. If successful: Redirect to dashboard
4. If unsuccessful: Show error message (email or password)

**UX Issues to Evaluate:**
- [ ] Error messages are clear (e.g., "Invalid email or password" is vague)
- [ ] Loading state is visible while request is processing
- [ ] Form is accessible (labels, keyboard navigation)
- [ ] Mobile responsiveness (form fits on small screens)

### Firebase Backend

**Additional Features:**
- [ ] Google sign-in button (SSO)
- [ ] "Forgot password" link to reset flow
- [ ] Email verification after sign-up

**UX Questions:**
- [ ] Is Google sign-in placement clear?
- [ ] Does password reset email arrive promptly?
- [ ] Is email verification step intuitive?

## Registration Experience

**Common Issues:**
- [ ] Password validation feedback (e.g., "min 8 chars" shown while typing)
- [ ] Success message after registration (e.g., "Account created, redirecting...")
- [ ] Duplicate email error (e.g., "This email is already registered")

## Dashboard

**Elements to Evaluate:**
- [ ] Summary of todos/projects displays correctly
- [ ] Quick navigation buttons are discoverable
- [ ] Welcome message feels personalized
- [ ] Backend provider is clearly displayed

## Todo CRUD

**Create:**
- [ ] Adding a new todo is intuitive (input + button)
- [ ] Success feedback (todo appears at top of list)
- [ ] Error handling (network error, validation)

**Read:**
- [ ] Todo list loads immediately or shows loading state
- [ ] Empty state message is helpful
- [ ] Todos are ordered by creation date (newest first)

**Update:**
- [ ] Checkbox toggle updates immediately
- [ ] Visual feedback (strikethrough for completed)
- [ ] Can edit title inline or via form

**Delete:**
- [ ] Delete button is visible but not accidentally triggerable
- [ ] Confirmation or undo option (if desired)
- [ ] Item disappears after deletion

## Project CRUD

**Similar to Todos:**
- [ ] Create form allows name and description
- [ ] Project list displays with descriptions
- [ ] Clicking project navigates to detail page
- [ ] Edit page has back button

## MFA (Firebase Only)

**Enrollment:**
- [ ] Clear instructions for enabling MFA
- [ ] QR code is scannable and displays correctly
- [ ] Fallback manual entry of secret key
- [ ] Verification code input provides feedback

**Sign-In:**
- [ ] After password, user is prompted for MFA code
- [ ] Correct code completes sign-in
- [ ] Invalid code shows error without signing out
- [ ] Code expiry doesn't confuse user

**Unenrollment:**
- [ ] Warning: "Are you sure?" before disabling
- [ ] Requires reauthentication (clear why)

## Account Settings

**Profile View:**
- [ ] User info (name, email) displays clearly
- [ ] Join date is readable (formatted date, not timestamp)

**Security:**
- [ ] MFA status visible
- [ ] Clear buttons to manage settings
- [ ] Log out button is prominent

## Error Handling

**Network Errors:**
- [ ] Connection timeout shows helpful message
- [ ] User can retry (not stuck)
- [ ] No cryptic HTTP status codes shown

**Authentication Errors:**
- [ ] Invalid credentials show friendly message
- [ ] Session expired redirects to login
- [ ] "Access denied" explains why (todo doesn't exist, not owned, etc.)

**Form Validation:**
- [ ] Required fields are marked
- [ ] Error messages appear near invalid input
- [ ] User can correct and resubmit

## Accessibility

- [ ] Form labels are associated with inputs
- [ ] Keyboard navigation works (Tab through form)
- [ ] Color alone doesn't convey meaning (error state)
- [ ] Loading text visible (not just spinner)
- [ ] Links are distinguishable from text

## Mobile Experience

- [ ] Form inputs are sized for touch
- [ ] Buttons are at least 44px × 44px
- [ ] Text is readable without zoom
- [ ] Layout reflows (not truncated)

## Performance

- [ ] Initial load time acceptable
- [ ] Actions respond immediately (button click)
- [ ] Network latency doesn't block UI
- [ ] List scroll is smooth (< 100 items)

## Consistency

- [ ] Button labels consistent (Log In vs Login)
- [ ] Color scheme consistent (primary, danger, success)
- [ ] Error message style uniform
- [ ] Font sizes and spacing predictable

## Student Feedback (Desired)

After using the application, students should answer:

1. **Was authentication flow intuitive?** (1-5 scale)
2. **Did you understand the difference between MERN and Firebase?** (yes/no/somewhat)
3. **Was MFA setup confusing?** (1-5 scale, lower = less confusing)
4. **Any error messages you didn't understand?** (free text)
5. **What would you improve?** (free text)

## Known Limitations

- 🔸 No "forgot password" for MERN (backend doesn't support)
- 🔸 No email verification UI for MERN
- 🔸 No SMS MFA (TOTP only)
- 🔸 No passkey/WebAuthn (future enhancement)

## Recommendations

1. **Polish error messages:** Be specific, not vague
2. **Add success toasts:** "Todo created!", "Settings saved"
3. **Provide loading states:** Show spinners on network requests
4. **Mobile-first:** Test on actual mobile devices, not just browser resize
5. **Accessibility audit:** Use aXe or similar tool
6. **User testing:** Show to 3-5 actual users; observe without guidance

---

**Testing Results:** To be added after UX testing.
