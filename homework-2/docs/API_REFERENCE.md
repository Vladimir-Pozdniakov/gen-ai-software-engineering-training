# API Reference

Base URL: `http://localhost:8000`. Interactive OpenAPI docs: `/docs`. All bodies are JSON unless noted.

## Ticket model

| Field | Type | Rules |
|---|---|---|
| `id` | UUID string | server-generated |
| `customer_id`, `customer_name` | string | required, not blank |
| `customer_email` | email | required, valid format |
| `subject` | string | 1–200 chars |
| `description` | string | 10–2000 chars; the minimum ignores leading and trailing whitespace |
| `category` | enum | `account_access`, `technical_issue`, `billing_question`, `feature_request`, `bug_report`, `other` (default `other`) |
| `priority` | enum | `urgent`, `high`, `medium`, `low` (default `medium`) |
| `status` | enum | `new`, `in_progress`, `waiting_customer`, `resolved`, `closed` (default `new`) |
| `created_at`, `updated_at` | datetime (UTC) | server-managed |
| `resolved_at` | datetime \| null | set when a ticket is created, imported or updated with status `resolved`/`closed` (import records the import time), cleared otherwise |
| `assigned_to` | string \| null | |
| `tags` | string[] | |
| `metadata` | object | `source` (`web_form`,`email`,`api`,`chat`,`phone`), `browser`, `device_type` (`desktop`,`mobile`,`tablet`) |
| `classification_confidence` | number \| null | set by auto-classification |
| `classification` | object \| null | last classification result |

### Classification object

| Field | Type | Meaning |
|---|---|---|
| `category`, `priority` | enum | values chosen by the classifier |
| `confidence` | number 0–1 | heuristic score |
| `reasoning` | string | why these values were chosen |
| `keywords_found` | string[] | matched keywords |

## Endpoints

### POST /tickets — create (201)
Optional query `auto_classify=true` classifies on creation (overrides category and priority).

```bash
curl -X POST 'localhost:8000/tickets?auto_classify=true' -H 'Content-Type: application/json' -d '{
  "customer_id":"C1","customer_email":"jane@example.com","customer_name":"Jane",
  "subject":"Cannot log in","description":"I can'"'"'t access my account after the password reset.",
  "metadata":{"source":"web_form","browser":"Chrome","device_type":"desktop"}}'
```
Response `201`, the full ticket. The other endpoints that return a ticket use this same shape.
```json
{"id":"2f9da232-e5b6-4a1b-9b41-6cd9dc10cecc",
 "customer_id":"C1","customer_email":"jane@example.com","customer_name":"Jane",
 "subject":"Cannot log in","description":"I can't access my account after the password reset.",
 "category":"account_access","priority":"urgent","status":"new","assigned_to":null,"tags":[],
 "metadata":{"source":"web_form","browser":"Chrome","device_type":"desktop"},
 "created_at":"2026-11-29T13:34:27.544437Z","updated_at":"2026-11-29T13:34:27.546234Z","resolved_at":null,
 "classification_confidence":1.0,
 "classification":{"category":"account_access","priority":"urgent","confidence":1.0,
  "reasoning":"Category 'account_access' chosen from keywords: log in, password, can't access, reset. Priority 'urgent' from keywords: can't access.",
  "keywords_found":["log in","password","can't access","reset"]}}
```
Errors: `422` validation failure.

### POST /tickets/import — bulk import (200)
Multipart upload, field `file`; format detected from extension (`.csv`, `.json`, `.xml`) or content type. Optional `auto_classify=true`.

```bash
curl -F file=@demo/sample-data/sample_tickets.csv 'localhost:8000/tickets/import?auto_classify=true'
```
```json
{"format":"csv","total":3,"successful":2,"failed":1,
 "errors":[{"record":2,"errors":["customer_email: value is not a valid email address: ..."]}]}
```
Errors: `400` for unparseable files (invalid CSV/JSON/XML, XML without a `<tickets>` or `<ticket>` root, empty CSV, unsupported type or encoding). Invalid *records* (including a non-object `metadata`) never fail the request; they are reported in `errors` (1-based `record`).

Formats: CSV has one ticket per row (a row with more cells than the header is reported as failed, so quote values containing commas; `tags` comma-separated; `source`,`browser`,`device_type` as columns). JSON is an array or `{"tickets":[...]}`. XML is `<tickets><ticket>…</ticket></tickets>` with nested `<tags><tag/></tags>` (or comma-separated text) and `<metadata>` with child elements.

### GET /tickets — list (200)
Query filters: `category`, `priority`, `status`, `assigned_to`, `q` (substring of subject/description). Newest first. Invalid enum → `422`.

```bash
curl 'localhost:8000/tickets?category=account_access&priority=urgent'
```
Response `200`, an array of tickets (shortened here; `[]` when nothing matches):
```json
[{"id":"2f9da232-e5b6-4a1b-9b41-6cd9dc10cecc","subject":"Cannot log in",
  "category":"account_access","priority":"urgent","status":"new"}]
```

### GET /tickets/{id} — fetch (200 / 404)
```bash
curl localhost:8000/tickets/<id>
```
Response `200`: the full ticket, as shown for create. Response `404`:
```json
{"detail":"Ticket 2f9da232-e5b6-4a1b-9b41-6cd9dc10cecc not found"}
```

### PUT /tickets/{id} — update (200 / 404 / 422)
Partial update; only supplied fields change. Used for manual override of category/priority. Sending `null` is rejected (422) for every field except `assigned_to` (which unassigns), and `subject`, `customer_id` and `customer_name` must not be blank.
```bash
curl -X PUT localhost:8000/tickets/<id> -H 'Content-Type: application/json' -d '{"status":"resolved","priority":"low"}'
```
Response `200`: the updated ticket (shortened here). `classification` keeps the classifier's original result after a manual override.
```json
{"id":"2f9da232-e5b6-4a1b-9b41-6cd9dc10cecc","category":"account_access","priority":"low","status":"resolved",
 "updated_at":"2026-11-29T13:34:27.551544Z","resolved_at":"2026-11-29T13:34:27.551539Z"}
```

### DELETE /tickets/{id} — delete (204 / 404)
```bash
curl -X DELETE localhost:8000/tickets/<id>
```
Response `204` with an empty body; `404` with `{"detail":"Ticket <id> not found"}`.

### POST /tickets/{id}/auto-classify — classify (200 / 404)
```bash
curl -X POST localhost:8000/tickets/<id>/auto-classify
```
```json
{"category":"account_access","priority":"urgent","confidence":1.0,
 "reasoning":"Category 'account_access' chosen from keywords: ... Priority 'urgent' from keywords: can't access.",
 "keywords_found":["password","can't access"]}
```
Priority rules: urgent (`can't access`, `critical`, `production down`, `security`) > high (`important`, `blocking`, `asap`) > low (`minor`, `cosmetic`, `suggestion`) > medium (default). The result is stored on the ticket. Each decision is logged with the ticket id (logger `classification`), and so is each manual change of `category` or `priority`.

## Error format

```json
{"detail": "Ticket 123 not found"}
```
Validation errors (`422`) use FastAPI's `{"detail":[{"loc":[...],"msg":"...","type":"..."}]}`.

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | success / created / deleted |
| 400 | unparseable or unsupported import file |
| 404 | ticket not found |
| 422 | request validation failed |
