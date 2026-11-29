# How to run

Prerequisites: Python 3.11+ and Node 22.13+ (or 24, or 26+). Everything installs **inside `homework-2/`** (gitignored: `.venv/`, `node_modules/`, `dist/`).

## 1. Backend

```bash
cd homework-2/src/backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

API: <http://localhost:8000> · interactive docs: <http://localhost:8000/docs>

## 2. Front-end (development)

```bash
cd homework-2/src/frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api/*` to `http://127.0.0.1:8000` (override with `VITE_API_TARGET`).

## 3. Single-process mode (production-like)

```bash
cd homework-2/src/frontend && npm install && npm run build
cd ../backend && .venv/bin/uvicorn app.main:app --port 8000
```

FastAPI serves the built UI at <http://localhost:8000/>.

## 4. One-command demo

`bash homework-2/demo/run_demo.sh` creates the venv, builds the UI, starts the server and imports the sample data. It needs port 8000 to be free; set `DEMO_PORT` to use another port.

## 5. Tests

```bash
cd homework-2/src/backend && .venv/bin/python -m pytest --cov=app --cov-report=term-missing
cd homework-2/src/frontend && npm test
```

## 6. Dependency security audit

```bash
cd homework-2/src/frontend && npm audit
cd homework-2/src/backend && .venv/bin/pip install pip-audit && .venv/bin/pip-audit -r requirements.txt
```

Both report no known vulnerabilities as of the last update (vite 8, vitest 5, @vitejs/plugin-vue 6).

## Sample data

`demo/sample-data/sample_tickets.{csv,json,xml}` (50 / 20 / 30 tickets). Invalid files for negative tests are in `src/backend/tests/fixtures/` (`invalid_*`). Regenerate with `python scripts/generate_samples.py <dir>`.

## Troubleshooting

- *UI shows "Cannot reach the API"*: start the backend on port 8000.
- *Data disappeared*: the store is in-memory and resets on restart; re-import the samples.
