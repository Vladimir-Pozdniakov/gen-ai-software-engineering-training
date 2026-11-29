# CLAUDE.md

Course repository for *GenAI and Agentic AI for Software Engineering*: one folder per homework (`homework-1` … `homework-6`). Submission rules are in the root `README.md`: work on a `homework-N-submission` branch, and each homework needs `README.md`, `HOWTORUN.md`, and screenshots in `docs/screenshots/`.

Homework 2 is implemented (below). The other homework folders are still placeholders unless they contain code.

## Homework 2: customer support ticket system (`homework-2/`)

Assignment text: `homework-2/TASKS.md`. Stack: **FastAPI** backend, **Vue 3 + Vite** front-end, in-memory storage.

### Layout

```
homework-2/
├── README.md HOWTORUN.md TASKS.md
├── docs/                   API_REFERENCE, ARCHITECTURE, TESTING_GUIDE, memory-setup, screenshots/
├── demo/                   run_demo.sh, sample-data/ (sample_tickets.csv|json|xml)
└── src/
    ├── backend/
    │   ├── app/            main.py (routes), models.py, importers.py, classifier.py, store.py
    │   ├── scripts/        generate_samples.py (sample + invalid data, deterministic)
    │   └── tests/          8 test files + fixtures/
    └── frontend/           src/views, src/api/client.js, src/validation.js, src/stores
```

### Commands

Run from the folder shown. Everything installs inside `homework-2/`.

```bash
# Backend (src/backend)
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload                       # API on :8000, docs at /docs
.venv/bin/python -m pytest --cov=app --cov-report=term-missing   # all tests, coverage must stay > 85%
.venv/bin/python -m pytest tests/test_categorization.py          # one file

# Front-end (src/frontend)
npm install
npm run dev        # UI on :5173, Vite proxies /api/* to :8000
npm test           # Vitest
npm run build      # dist/ is served by FastAPI at / when present
```

### Rules

- **All packages stay inside `homework-2/`.** The Python virtualenv is `src/backend/.venv`, Node packages are in `src/frontend/node_modules`. Never install at the repo root or globally, and never add a root `package.json` or lockfile. `.venv/`, `node_modules/`, `dist/`, `__pycache__/`, `.pytest_cache/`, `.coverage` and `htmlcov/` are gitignored; keep them that way.
- **Run dependency audits after changing dependencies**, and fix findings by upgrading: `npm audit` in `src/frontend`, and `.venv/bin/pip-audit -r requirements.txt` in `src/backend` (`pip install pip-audit` first). Both are clean now; keep them at zero.
- Keep backend coverage above 85% (currently 99%) and add a regression test with every bug fix.
- No PRs unless the owner asks; push to `homework-2-submission`.
- The owner's claude-mem data is kept outside the repo. Never commit memory databases, secrets or machine-local paths.

### Behavior worth knowing

- Validation lives in `models.py` and is shared by create, update and import. `PUT /tickets/{id}` is a partial update: `null` is rejected except for `assigned_to`, and blank strings are rejected.
- Import returns 400 only for unparseable files; invalid records are reported per record in the summary and never fail the request.
- The classifier is keyword-based with whole-word matching (plus simple plurals). Priority order: urgent, high, low, else medium.
- The store is in-memory, so data resets on restart.
- Front-end validation (`validation.js`) mirrors the backend rules; update both together.
- In tests, import helpers with `from tests.conftest import upload`.
