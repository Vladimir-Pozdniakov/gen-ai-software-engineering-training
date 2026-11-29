#!/usr/bin/env bash
# Builds the UI, starts the API (serving the UI) and imports the sample data.
# Uses port 8000; set DEMO_PORT to use another one.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${DEMO_PORT:-8000}"
URL="http://127.0.0.1:$PORT"
fail() { echo "Error: $*" >&2; exit 1; }

cd "$ROOT/src/backend"
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r requirements.txt
(cd "$ROOT/src/frontend" && npm install --silent && npm run build --silent)

# Never import into a server this script did not start.
.venv/bin/python -c 'import socket, sys; sys.exit(socket.socket().connect_ex(("127.0.0.1", int(sys.argv[1]))) == 0)' "$PORT" \
  || fail "port $PORT is already in use. Stop that server or set DEMO_PORT."

.venv/bin/uvicorn app.main:app --port "$PORT" &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT

# Wait up to 30 seconds for the server to answer.
tries=0
until curl -fs -o /dev/null "$URL/tickets"; do
  kill -0 "$PID" 2>/dev/null || fail "The API server exited during startup (see its output above)."
  tries=$((tries + 1))
  [ "$tries" -lt 150 ] || fail "The API server did not answer within 30 seconds."
  sleep 0.2
done

for f in csv json xml; do
  curl -fsS -F "file=@$ROOT/demo/sample-data/sample_tickets.$f" "$URL/tickets/import?auto_classify=true" \
    || fail "importing sample_tickets.$f failed."
  echo
done
echo "Open http://localhost:$PORT  (Ctrl+C to stop)"
wait $PID
