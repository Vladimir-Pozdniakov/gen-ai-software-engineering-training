# Architecture

## Overview

```mermaid
flowchart TB
  subgraph Browser
    V[Vue 3 SPA: views, Pinia toast store, api/client.js]
  end
  subgraph FastAPI
    R[main.py: routes + error mapping]
    M[models.py: Pydantic validation]
    I[importers.py: CSV/JSON/XML to dicts]
    C[classifier.py: keywords to category/priority/confidence]
    S[store.py: RLock-protected dict]
  end
  V -->|fetch /api in dev, same-origin in prod| R
  R --> M
  R --> I
  R --> C
  R --> S
```

## Components

- **main.py**: HTTP layer. Maps domain errors to status codes, applies auto-classification, serves the built UI as static files when `frontend/dist` exists, enables CORS.
- **models.py**: single source of truth for the ticket schema (enums, length limits, email format). Both API requests and imported records go through the same validation.
- **importers.py**: format-specific parsers that normalize to one record shape (flat CSV columns and nested JSON/XML metadata both end up as `metadata`). Parse failures raise `ImportFormatError` (→ 400); record failures are collected per record.
- **classifier.py**: pure function `classify(subject, description)`. Category = most keyword hits; priority = first matching rule in urgent > high > low order, else medium; confidence grows with number of hits. Decisions and manual overrides are logged with the ticket id.
- **store.py**: in-memory dict guarded by an `RLock`, so concurrent requests (FastAPI runs sync handlers in a thread pool) are safe.
- **Front-end**: views (list, form, detail, import), `api/client.js` (fetch wrapper that turns FastAPI errors into readable messages), `validation.js` (mirrors backend rules), Pinia toast store.

## Data flow: bulk import with auto-classification

```mermaid
sequenceDiagram
  participant UI
  participant API as FastAPI
  participant P as Importer
  participant V as Pydantic
  participant C as Classifier
  participant S as Store
  UI->>API: POST /tickets/import?auto_classify=true (file)
  API->>P: detect format + parse
  P-->>API: records[]
  loop each record
    API->>V: validate TicketCreate
    alt valid
      API->>C: classify(subject, description)
      API->>S: add(ticket)
    else invalid
      API-->>API: collect error (record n)
    end
  end
  API-->>UI: {total, successful, failed, errors[]}
```

## Design decisions and trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| In-memory store | Simple, no setup, fits the assignment | Data lost on restart; single process only |
| Keyword classifier | Deterministic, explainable (reasoning + keywords), easy to test | Less accurate than ML; English only |
| Partial success on import | One bad row should not block 49 good ones | Client must read the `errors` list |
| `PUT` is a partial update | Matches the UI's edit/override flow | Not strict REST replace semantics |
| Vite dev proxy + same-origin prod build | No CORS issues either way | Two run modes to document |
| Hand-written CSS, no UI library | Small bundle, no extra dependencies | More CSS to maintain |

## Security and performance

- Input validated server-side (types, lengths, enums, email); the UI validation is only a convenience. XML is parsed with the stdlib `ElementTree`; note it is not hardened against entity-expansion attacks, so untrusted XML in production should use `defusedxml`.
- No authentication (out of scope). CORS is open (`*`) for local development and should be restricted in production.
- Uploads are read fully into memory; add a size limit for production.
- Performance is covered by benchmark tests (e.g. 1000 classifications < 2 s). List filtering is O(n), fine for in-memory scale.
