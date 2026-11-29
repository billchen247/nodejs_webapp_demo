# UX Evaluation

**Method:** heuristic review (Nielsen's heuristics) by inspecting the code and the rendered flows exercised by component and
Playwright tests. **No user study was run; no participant data, task times or satisfaction scores exist.** Anything below
is an inspection finding or a hypothesis to test, not a measured result. No assistive-technology testing was done.

## Findings by flow

| Flow | Observed in code/tests | Issue / risk | Severity |
|---|---|---|---|
| Register (Firebase) | Verification email sent, banner explains next step, "I have verified" refresh | Users may not notice the banner; spam-folder guidance not shown | Low |
| Register (MERN) | Server validation errors (`details[].message`) shown on the form | Messages come from the backend wording | Low |
| Login | Generic friendly errors, loading state, disabled submit while pending | - | - |
| **MERN reload** | Reload logs the user out (token only in memory) | **High** friction; users lose their place every refresh and every 15 minutes. A direct consequence of the documented deviation | High |
| Google sign-in | Popup, cancel handled with a message | Popup blockers; account-exists-with-different-credential has no linking flow | Medium |
| Password reset | Dedicated page, neutral confirmation | - | Low |
| MFA enrollment | Steps: verify email -> start -> QR + manual key -> code. Reauth dialog when needed | Many steps; users unfamiliar with authenticator apps need guidance (the page should link to an explainer). Not user-tested | Medium |
| MFA sign-in | Separate `/login/mfa`, digits-only input, cancel returns to login | No recovery path in-app (Firebase has no recovery codes); user who lost the phone is stuck | High (inherent) |
| MFA removal | Confirmation + reauth | Two prompts in a row may feel heavy but are intentional | Low |
| Todos/projects | Loading, empty and error states exist; optimistic duplicates were fixed | No undo for delete | Low |
| MERN account page | Explains that MFA is not available instead of hiding it | - | - |
| Not found / guards | Redirects to login and back | - | - |

## Heuristic notes

- Visibility of system status: loading and pending states are present on forms and lists.
- Error prevention: confirmation dialogs for destructive MFA actions; none for deleting todos.
- Consistency: both providers share the same pages; only capability-gated sections differ.
- Accessibility (inspection only): form fields use labels (`FormField`), status messages use roles intended for screen
  readers; contrast, focus order, and keyboard-only operation were **not** audited with tools or people.
- Security vs usability trade-off: reauthentication and MFA add steps by design.

## Student usability checklist (to run with 3-5 classmates)

Give each participant the task without hints; note time, errors and quotes. Do **not** use real accounts or real
authenticator secrets for your own real accounts.

- [ ] Register with email/password (Firebase emulator). Did they find the verification message?
- [ ] Sign in with Google (emulator). Any confusion about the popup?
- [ ] Reset a password. Did they understand the confirmation message?
- [ ] Create, complete, edit and delete a todo; create a project and add items.
- [ ] (Real test project only) Enroll TOTP: could they scan the QR, and what did they do when the code was rejected?
- [ ] (Real test project only) Sign in with MFA; what do they expect when they have no phone?
- [ ] Switch `VITE_BACKEND` to `mern`: did anyone notice what changed? What did they think when a reload logged them out?
- [ ] Keyboard only: can every form be completed with Tab/Enter?
- [ ] Screen reader (VoiceOver/NVDA): are errors announced?
- [ ] Questions: What was the most confusing step? Where did you feel unsafe or safe? Rate each flow 1-5 (record raw numbers; do not infer percentages from 3-5 people).

Record results in a new file (for example `docs/UX_STUDY_RESULTS.md`) so measured data stays separate from this inspection.

## Top recommendations

1. Make the backend honour the cookie so MERN sessions survive reload (outside this project's scope).
2. Add a short "what is an authenticator app" explainer and a recovery warning on the MFA enrollment page.
3. Add account linking for the Google/password conflict.
4. Run the checklist above and replace hypotheses with data.
