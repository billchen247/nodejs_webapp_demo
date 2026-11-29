#!/usr/bin/env bash
# Runs the Firebase integration tests against the Auth + Firestore emulators.
set -euo pipefail
cd "$(dirname "$0")/.."
exec npx firebase emulators:exec --only auth,firestore --project demo-todo-app \
  "npx vitest run --config vitest.integration.firebase.config.ts"
