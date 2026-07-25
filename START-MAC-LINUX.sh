#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if command -v lsof >/dev/null 2>&1; then
  OLD_PID="$(lsof -ti tcp:5173 || true)"
  if [ -n "$OLD_PID" ]; then
    kill "$OLD_PID" || true
  fi
fi

npm install
npm run dev
