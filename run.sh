#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_URL="http://127.0.0.1:8000"
FRONTEND_URL="http://127.0.0.1:5173"

echo "Starting backend at $BACKEND_URL..."
(cd "$BACKEND_DIR" && exec .venv/bin/uvicorn app.main:app --reload) &
backend_pid=$!
echo "Starting frontend at $FRONTEND_URL..."
(cd "$FRONTEND_DIR" && exec ./node_modules/.bin/vite --host 127.0.0.1 --port 5173 --strictPort) &
frontend_pid=$!

ready=false
for _ in {1..60}; do
  if ! kill -0 "$backend_pid" 2>/dev/null; then
    echo "Backend stopped during startup." >&2
    exit 1
  fi
  if ! kill -0 "$frontend_pid" 2>/dev/null; then
    echo "Frontend stopped during startup." >&2
    exit 1
  fi
  if curl --silent --fail "$BACKEND_URL/health" >/dev/null &&
    curl --silent --fail "$FRONTEND_URL" >/dev/null; then
    ready=true
    break
  fi
  sleep 0.5
done

if [[ "$ready" != true ]]; then
  echo "Servers did not become ready in time. Check the startup output above." >&2
  exit 1
fi

echo "Both servers are ready. Opening $FRONTEND_URL"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$FRONTEND_URL" >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
  open "$FRONTEND_URL" >/dev/null 2>&1 &
else
  echo "Open $FRONTEND_URL in your browser."
fi
echo "Press Ctrl+C to stop both servers."

while kill -0 "$backend_pid" 2>/dev/null &&
  kill -0 "$frontend_pid" 2>/dev/null; do
  sleep 1
done

echo "A server stopped; shutting down the other."
