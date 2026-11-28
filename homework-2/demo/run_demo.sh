#!/usr/bin/env bash
# Builds the UI, starts the API (serving the UI) and imports the sample data.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/src/backend"
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r requirements.txt
(cd "$ROOT/src/frontend" && npm install --silent && npm run build --silent)
.venv/bin/uvicorn app.main:app --port 8000 &
PID=$!
trap 'kill $PID 2>/dev/null' EXIT
sleep 2
for f in csv json xml; do
  curl -s -F "file=@$ROOT/demo/sample-data/sample_tickets.$f" "localhost:8000/tickets/import?auto_classify=true"; echo
done
echo "Open http://localhost:8000  (Ctrl+C to stop)"
wait $PID
