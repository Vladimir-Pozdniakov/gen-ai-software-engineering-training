# 🎧 Homework 2: Intelligent Customer Support System

> **Author**: Volodymyr Pozdniakov
> **AI tools used**: Claude Code with two models: Claude Opus 5.5 as orchestrator and Claude Sonnet 5.5 (medium effort) as implementer; claude-mem for persistent memory (see [Memory plugin](#memory-plugin))

A customer-support ticket manager: a **FastAPI** REST API that imports tickets from CSV/JSON/XML, validates them, auto-classifies category and priority, plus a **Vue 3 + Vite** web UI for agents.

![Ticket list](docs/screenshots/ui.png)

## Features

- Full ticket CRUD with filtering (category, priority, status, assignee, free-text search)
- Bulk import from **CSV / JSON / XML** with a per-record error report (total / successful / failed)
- Keyword-based **auto-classification** (category, priority, confidence 0–1, reasoning, keywords found): on demand, on creation (`?auto_classify=true`) or on import; manual override via `PUT`; every decision is logged
- Vue front-end: filters, create/edit forms with client-side validation, detail view with classification, bulk import, toasts, responsive layout
- **104 backend tests, 99% coverage**; 19 front-end tests

## Architecture

```mermaid
flowchart LR
  UI[Vue 3 + Vite UI] -- REST/JSON --> API[FastAPI app]
  API --> M[Pydantic models & validation]
  API --> I[Importers CSV/JSON/XML]
  API --> C[Keyword classifier]
  API --> S[(Thread-safe in-memory store)]
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Endpoints: [docs/API_REFERENCE.md](docs/API_REFERENCE.md). Testing: [docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md). Run instructions: [HOWTORUN.md](HOWTORUN.md).

## Quick start

All dependencies live inside `homework-2/` (virtualenv and `node_modules` are gitignored).

```bash
cd homework-2/src/backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload            # API on :8000 (docs at /docs)

# second terminal
cd homework-2/src/frontend
npm install && npm run dev                          # UI on :5173 (proxies /api -> :8000)
```

Tests: `cd src/backend && .venv/bin/python -m pytest --cov=app` and `cd src/frontend && npm test`.

## Project structure

```
homework-2/
├── README.md  HOWTORUN.md  TASKS.md
├── docs/                 API_REFERENCE, ARCHITECTURE, TESTING_GUIDE, memory-setup, screenshots/
├── demo/                 run_demo.sh, sample-data/ (sample_tickets.csv|json|xml)
└── src/
    ├── backend/
    │   ├── app/          main.py models.py importers.py classifier.py store.py
    │   ├── scripts/      generate_samples.py (deterministic sample + invalid data)
    │   └── tests/        10 test files + fixtures/ (samples and invalid files)
    └── frontend/         Vite + Vue 3 (src/views, src/api, src/stores)
```

## Memory plugin

Persistent memory uses **claude-mem**, installed in the author's own Claude Code and **kept outside the repo** (its data is user-level, so nothing machine-local is committed). The repo contains only [docs/memory-setup.md](docs/memory-setup.md): install steps, what was stored, how to reproduce.

## How AI was used (Context-Model-Prompt)

- **Context**: the assignment (`TASKS.md`), the data model, rules and constraints (everything inside `homework-2/`, venv/node_modules gitignored) were supplied up front.
- **Model**: two roles, as the author ran them:

  | Model | Role | Work |
  |---|---|---|
  | Claude Opus 5.5 | Orchestrator | planning, coordinating and directing the work |
  | Claude Sonnet 5.5 (medium effort) | Implementer | wrote the backend, front-end, tests, sample data, screenshots and all documentation (README, HOWTORUN, API_REFERENCE, ARCHITECTURE, TESTING_GUIDE, memory-setup) |

  ![Opus 5.5 orchestrating in the project chat while Sonnet 5.5 works in a thread](docs/screenshots/multy-model-agents.png)

  The screenshot shows this setup during a later follow-up task (reviewing and fixing `CLAUDE.md`).

  Note: all documentation files were written by the same implementer model, so they were not split across different models per document type.
- **Prompt**: plan first and approve, then implement in order: model → CRUD → import → classifier → samples → tests → UI → docs; verify by running tests and the real UI.
- **Verified**: all tests run locally (104 passed, 99% coverage); UI screenshots were taken from the running app against real imported data.

## Screenshots

| Screen | File |
|---|---|
| Ticket list | [ui.png](docs/screenshots/ui.png) |
| Ticket detail with classification | [ui_detail.png](docs/screenshots/ui_detail.png) |
| Filtering | [ui_filtered.png](docs/screenshots/ui_filtered.png) |
| Form validation | [ui_validation.png](docs/screenshots/ui_validation.png) |
| Import errors | [ui_import_errors.png](docs/screenshots/ui_import_errors.png) |
| Mobile layout | [ui_mobile.png](docs/screenshots/ui_mobile.png) |
| Test coverage | [test_coverage.png](docs/screenshots/test_coverage.png) |
| Two-model AI workflow | [multy-model-agents.png](docs/screenshots/multy-model-agents.png) |
| Memory recall in a new session | [memory_recall_new_session.png](docs/screenshots/memory_recall_new_session.png) |

## Known limitations

- Storage is in-memory: data resets when the server restarts (by design for this assignment).
- Classification is keyword-based, not ML; confidence is a heuristic.

*Completed as part of the AI-Assisted Development course.*
