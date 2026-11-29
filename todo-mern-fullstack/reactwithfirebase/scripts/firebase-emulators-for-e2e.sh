#!/usr/bin/env bash
# Starts the Auth+Firestore emulators for Playwright and guarantees the Java children die with
# it. Playwright kills this script's whole process group, which leaves the emulator's Java
# processes orphaned, so a watchdog in its OWN session (perl setsid) waits for this script to
# disappear and then frees the emulator ports.
set -u
cd "$(dirname "$0")/.."
me=$$
perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV' bash -c '
    while kill -0 '"$me"' 2>/dev/null; do sleep 1; done
    for port in 8080 9099 4400 4500 9150; do
        pids=$(lsof -tiTCP:$port -sTCP:LISTEN 2>/dev/null)
        [ -n "$pids" ] && kill $pids 2>/dev/null
    done
' >/dev/null 2>&1 &
exec npx firebase emulators:start --only auth,firestore --project demo-todo-app
