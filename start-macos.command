#!/bin/zsh
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${SNACKLEARN_PORT:-3000}"
LOG_FILE="${TMPDIR:-/tmp}/snacklearn-${PORT}.log"
APP_URL="http://127.0.0.1:${PORT}"

cd "$PROJECT_DIR"

fail() {
  local message="$1"
  printf '%s\n' "$message"
  if [ -f "$LOG_FILE" ]; then
    cat "$LOG_FILE"
  fi
  osascript -e "display alert \"Snacklearn\" message \"${message}\"" >/dev/null 2>&1 || true
  exit 1
}

for command_name in node npm curl open osascript; do
  command -v "$command_name" >/dev/null 2>&1 || fail "Benötigtes Programm fehlt: ${command_name}"
done

app_running() {
  curl -fsS "$APP_URL" 2>/dev/null | grep -qi "snacklearn"
}

if app_running; then
  open -a Safari "$APP_URL"
  exit 0
fi

if [ ! -f node_modules/.package-lock.json ]; then
  npm ci
fi

npm run build

SNACKLEARN_LOCAL_AI=true node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$PORT" >"$LOG_FILE" 2>&1 &
SERVER_PID=$!

cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
}

trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

ready=0
for ((attempt = 0; attempt < 60; attempt += 1)); do
  if app_running; then
    ready=1
    break
  fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    break
  fi
  sleep 1
done

if [ "$ready" -ne 1 ]; then
  fail "Snacklearn konnte nicht gestartet werden. Details: ${LOG_FILE}"
fi

printf 'Snacklearn läuft unter %s\n' "$APP_URL"
open -a Safari "$APP_URL"
wait "$SERVER_PID"
