# Testing Guide

## Test pyramid

```mermaid
flowchart TB
  P["Performance (5)"] --- I["Integration / E2E (5)"] --- U["API + unit: model, CSV, JSON, XML, classification (~50)"]
```

Backend: **99 tests, 99% coverage** (`app/` 352 statements, 2 missed). Front-end: 19 Vitest tests (validation, API errors, route changes, overlapping list requests).

## How to run

```bash
cd homework-2/src/backend
.venv/bin/python -m pytest                                  # all
.venv/bin/python -m pytest tests/test_categorization.py -v  # one file
.venv/bin/python -m pytest --cov=app --cov-report=term-missing --cov-report=html   # coverage (htmlcov/)
cd ../frontend && npm test
```

| File | Focus |
|---|---|
| `test_import_errors.py` | unparseable CSV/JSON/XML files return 400, not 500 |
| `test_demo_script.py` | demo script: slow start, server crash, busy port, failed import |
| `test_ticket_api.py` | CRUD, filters, status codes, resolved_at |
| `test_ticket_model.py` | validation rules (email, lengths, enums) |
| `test_import_csv/json/xml.py` | parsing, per-record errors, malformed files |
| `test_categorization.py` | categories, priority rules, confidence, override, logging |
| `test_integration.py` | lifecycle, import+classify, 20+ concurrent requests, combined filters |
| `test_performance.py` | timing benchmarks |

## Sample test data

- `src/backend/tests/fixtures/`: `sample_tickets.{csv,json,xml}` (50/20/30) and invalid files: `invalid_records.{csv,json,xml}` (bad email, short description, bad enum), `invalid_malformed.{json,xml}`, `invalid_empty.csv`, `invalid_format.txt`.
- Copies of the valid samples: `demo/sample-data/`. Regenerate: `python scripts/generate_samples.py <dir>`.

## Manual testing checklist

- [ ] List shows imported tickets; each filter (category, priority, status, search) narrows results; Clear resets
- [ ] New ticket: submitting empty/invalid fields shows inline errors and no request is sent
- [ ] New ticket with valid data (with and without auto-classify) → detail page opens
- [ ] Edit changes status/priority and persists after reload
- [ ] Detail: Auto-classify shows category, priority, confidence, reasoning, keywords
- [ ] Import each of CSV/JSON/XML → summary counts correct; invalid files show per-record errors; `.txt` is rejected
- [ ] Delete asks for confirmation and removes the ticket
- [ ] Stop the backend → UI shows "Cannot reach the API"
- [ ] Mobile width (≈390px): list becomes cards, forms single-column

## Performance benchmarks (thresholds asserted in tests)

| Scenario | Threshold | Measured (cloud container) |
|---|---|---|
| Import 50 CSV tickets | < 3 s | ~0.01 s |
| Import 30 XML tickets with classification | < 5 s | ~0.01 s |
| Classify 1000 tickets | < 2 s | ~0.04 s |
| Create 200 tickets via API | < 10 s | ~0.9 s |
| 5 filtered list calls with 500 tickets | < 2 s | ~0.07 s |

The whole suite runs in about 3 seconds.
