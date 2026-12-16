# Virtual Card Lifecycle Specification

> Ingest the information from this file, implement the Low-Level Tasks, and generate the code that satisfies the High-Level and Mid-Level Objectives.

**How to read this document**

| Prefix | Meaning | Section |
|---|---|---|
| `MO-n` | Mid-level objective | 2 |
| `NFR-n` | Non-functional or policy requirement | 3 |
| `IN-n` | Implementation note (guardrail) | 5 |
| `T-nn` | Low-level task | 7 |
| `EC-nn` | Edge case or failure mode | 8 |
| `A-n` | Assumption | 11 |

All numbers in this document are **assumed targets**. All legal statements are assumptions, not legal advice.

---

## 1. High-Level Objective

An EU consumer can create and control virtual payment cards safely, and the bank can supervise and audit each action.

**Scope boundary:** The system manages card state, limits and transaction views on an external issuer processor, and never authorizes payments or receives PAN or CVV.

### In scope

- Multi-use and single-use virtual cards in EUR.
- Create, freeze, unfreeze, set limits, close.
- Read-only transaction list.
- Secure display of card details through the processor component.
- Ops actions, audit export, fraud alerts, reconciliation.

### Out of scope

- Business and team cards.
- Disputes and chargebacks.
- Merchant category and country controls.
- Physical cards and card replacement.
- Payment authorization logic.
- Identity verification (KYC) and login. The identity service supplies them.
- Automatic fraud decisions and fraud models.

### Stakeholders and roles

| Role | Can do | Cannot do |
|---|---|---|
| `CARDHOLDER` | Manage and view their own cards; request erasure of their data | See other users' cards; remove a bank or fraud freeze |
| `OPS_AGENT` | View cards, add or remove bank and fraud freezes, close cards, handle alerts | See PAN or CVV; change limits; act without a reason code; approve their own request |
| `COMPLIANCE_OFFICER` | Read and export audit records | Change cards, limits or alerts |
| `SYSTEM` | Process processor events, retry commands, reconcile | Make a card less restrictive without a human request |

---

## 2. Mid-Level Objectives

| ID | Objective (observable result) | Success signal |
|---|---|---|
| **MO-1** | A cardholder gets a usable multi-use or single-use virtual card. | The card is `ACTIVE` at the processor and in our database. A single-use card is `CLOSED` after its first approved payment. |
| **MO-2** | A cardholder can stop and restart a card, and the shown state is always true. | The system shows `FROZEN` or `CLOSED` only after the processor confirms it. |
| **MO-3** | A cardholder controls how much a card can spend. | The processor holds the same limits as our database, and no limit is above the bank maximum. |
| **MO-4** | A cardholder can see card activity and card details without exposing card data to our service. | New transactions appear in the list. No PAN or CVV exists in our storage, logs or traffic. |
| **MO-5** | Ops and compliance staff can intervene and prove what happened. | Each staff action has an actor, a reason code and an audit record. Fraud freeze removal needs two people. |
| **MO-6** | The system detects its own errors and risky behavior. | Drift from the processor is found and corrected. Fraud rules create alerts. The audit chain verifies. |

---

## 3. Non-Functional and Policy Requirements

### 3.1 Security

- **NFR-1** Each request needs a valid access token from the identity service. The service denies access by default.
- **NFR-2** A cardholder request for another user's resource returns `404`. This does not reveal that the resource exists.
- **NFR-3** Strong customer authentication (SCA) protects each action that increases risk:
  - Create a card.
  - Show card details.
  - Remove the user's own freeze.
  - Increase any limit.
- **NFR-4** Freeze, close and limit decrease need only a normal session. A user must be able to stop a card quickly.
- **NFR-5** An SCA proof is bound to one user, one action and one card. It is valid for 5 minutes and one use.
- **NFR-6** The service uses TLS 1.2 or higher. It encrypts data at rest. Secrets come from a secret manager.
- **NFR-7** The processor signs each webhook. The service rejects an invalid signature or a delivery timestamp older than 5 minutes.

### 3.2 Privacy and data classification

| Class | Examples | Rule |
|---|---|---|
| Prohibited | PAN, CVV, PIN, expiry date with PAN | Never receive, store or log |
| Sensitive | Processor card token, SCA proof, access token | Store only if necessary; never log |
| Personal | User ID, merchant name, amounts, IP address | Access by role; pseudonymize in logs |
| Internal | Card ID, state, error codes | Can appear in logs |

- **NFR-8** The service stores only the processor card token, the last 4 digits and the card network.
- **NFR-9** Retention: financial and audit records 7 years; operational logs 90 days; idempotency records 24 hours.
- **NFR-10** GDPR erasure removes or pseudonymizes personal data that no legal duty requires. Audit records contain pseudonymous IDs, so they stay valid.
- **NFR-11** Product data stays in EU regions.

### 3.3 Audit and logging

- **NFR-12** Each state change writes its audit record in the **same database transaction**. If the audit write fails, the change fails.
- **NFR-13** The audit log is append-only. The application database role has no `UPDATE` or `DELETE` permission on it.
- **NFR-14** Each audit record contains:
  - `audit_id`, `occurred_at` (UTC), `chain_id`, `sequence` (per chain)
  - `actor_id`, `actor_role`, `action`, `card_id`
  - `reason_code`, `before`, `after`, `outcome`
  - `correlation_id`, `idempotency_key`
  - `previous_hash`, `record_hash`
- **NFR-15** The service also audits denied actions, card detail displays and staff reads of customer data.
- **NFR-16** Operational logs are structured JSON with a `correlation_id`. They contain no prohibited or sensitive data.

### 3.4 Reliability

| ID | Requirement | Target | Reason |
|---|---|---|---|
| **NFR-17** | Monthly availability, all endpoints | 99.9 % | About 43 minutes of downtime; usual for a consumer account feature |
| **NFR-18** | Monthly availability, freeze and close | 99.95 % | A user needs these when money is at risk |
| **NFR-19** | Recovery point objective | ≤ 1 minute | Reconciliation can restore a short gap from the processor |
| **NFR-20** | Recovery time objective | Freeze and close ≤ 15 minutes; other endpoints ≤ 30 minutes | One recovery must fit in the monthly downtime of NFR-17 and NFR-18 |

### 3.5 Performance budgets

Load assumption: 100 000 cardholders, 50 requests per second sustained, 200 at peak.

| ID | Operation | Target | Reason |
|---|---|---|---|
| **NFR-21** | Card and transaction reads | p95 < 300 ms, p99 < 800 ms | The screen feels immediate on a mobile network |
| **NFR-22** | Card actions (response to the user) | p95 < 1 s | The user waits for this; a slower processor gives a `202` pending response |
| **NFR-23** | Freeze confirmed by the processor | p99 < 10 s | Limits the time in which a stolen card can pay |
| **NFR-24** | Processor event visible in the list | p95 < 5 s, p99 < 30 s | The user expects the payment soon after the terminal beeps |
| **NFR-25** | Read after write for the same user | Immediate | A user must not see an old state after their own action |
| **NFR-26** | Audit export, up to 100 000 records | ≤ 5 minutes, asynchronous | Compliance work is not interactive |
| **NFR-27** | Reconciliation of 500 000 cards | ≤ 45 minutes | Must finish before the next hourly run |

### 3.6 Limits on use

| ID | Item | Value |
|---|---|---|
| **NFR-28** | Reads per user | 60 per minute |
| **NFR-29** | Writes per user, except freeze and close | 10 per minute |
| **NFR-30** | Freeze and close per user | 30 per minute (separate bucket, so other traffic cannot block them) |
| **NFR-31** | Card detail displays per card | 10 per hour |
| **NFR-32** | Cards that are not `CLOSED`, per user | 5 |
| **NFR-33** | Card creations per user | 10 per 24 hours |
| **NFR-34** | Transaction page size | 50 default, 100 maximum |

---

## 4. Domain Model

### 4.1 Card states

| State | Meaning |
|---|---|
| `PENDING` | We requested the card. The processor has not confirmed it. |
| `ACTIVE` | The card can pay. |
| `FROZEN` | At least one freeze hold exists and the processor confirmed the block. |
| `CLOSED` | Final. The card cannot pay again. |

```mermaid
stateDiagram-v2
    [*] --> PENDING: create
    PENDING --> ACTIVE: processor confirms
    PENDING --> CLOSED: issuance fails or user closes
    ACTIVE --> FROZEN: first hold confirmed
    FROZEN --> ACTIVE: last hold removed and confirmed
    ACTIVE --> CLOSED: close or single-use consumed
    FROZEN --> CLOSED: close
    CLOSED --> [*]
```

`state` always shows the **processor-confirmed** state. A separate `pending_change` field shows a requested change that is not confirmed.

### 4.2 Freeze holds

A card can have more than one hold at the same time.

| Hold | Who adds it | Who removes it |
|---|---|---|
| `USER` | Cardholder | Cardholder with SCA |
| `BANK` | Ops agent | Ops agent |
| `FRAUD` | Ops agent | Ops agent, with approval from a second ops agent |

The card becomes `ACTIVE` only when no hold remains. A cardholder who removes the `USER` hold does not remove other holds.

Hold removal:

- If other holds remain, remove the hold at once. No processor command is necessary.
- If it is the last hold, keep it and set `removal_requested_at`. Remove it only after the processor confirms.
- If the command expires or fails, keep the hold and clear `removal_requested_at`.

### 4.3 Limits

| Limit | Default | Bank maximum |
|---|---|---|
| Per transaction | EUR 500.00 (`50000`) | EUR 2 000.00 (`200000`) |
| Per day | EUR 1 000.00 (`100000`) | EUR 5 000.00 (`500000`) |
| Per month | EUR 5 000.00 (`500000`) | EUR 20 000.00 (`2000000`) |

Rules:

- `1 ≤ per_transaction ≤ daily ≤ monthly`, and each value is at or below its bank maximum.
- A value of `0` is invalid. To stop spending, freeze the card.
- A day and a month are UTC calendar periods.
- The processor enforces limits at authorization time.

### 4.4 Entities

| Entity | Main fields |
|---|---|
| `Card` | `card_id`, `owner_id`, `type` (`MULTI_USE`, `SINGLE_USE`), `state`, `pending_change`, `processor_token`, `last4`, `network`, `nickname`, `limits`, `close_reason`, `version`, timestamps |
| `FreezeHold` | `card_id`, `hold_type`, `reason_code`, `added_by`, `added_at`, `removal_requested_at`, `removed_by`, `removed_at` |
| `ProcessorCommand` | `command_id`, `card_id`, `sequence`, `kind`, `payload`, `status`, `attempts`, `next_attempt_at` |
| `Transaction` | `transaction_id`, `card_id`, `processor_ref`, `kind` (`PURCHASE`, `REFUND`), `status`, `amount_minor`, `currency`, `original_amount_minor`, `original_currency`, `merchant_name`, `occurred_at` |
| `AuditRecord` | See NFR-14 |
| `Alert` | `alert_id`, `rule`, `card_id`, `priority` (`NORMAL`, `HIGH`), `status`, `assignee`, `resolution`, `version` |
| `ApprovalRequest` | `request_id`, `action`, `card_id`, `reason_code`, `requested_by`, `approved_by`, `status`, `expires_at` |
| `IdempotencyRecord` | `actor_id`, `route`, `key`, `request_hash`, `response`, `expires_at` |
| `WebhookEvent` | `event_id`, `received_at`, `payload`, `status` (`RECEIVED`, `APPLIED`, `QUARANTINED`) |
| `ScaProofUse` | `proof_hash`, `user_id`, `used_at`, `expires_at` |
| `ExportJob` | `export_id`, `requested_by`, `reason_code`, `filters`, `status`, `record_count`, `file_ref`, `expires_at` |
| `ErasureRequest` | `erasure_id`, `user_id`, `status` (`COMPLETED`, `REJECTED`), `reason_code`, `kept_categories`, `requested_at` |
| `Notification` | `notification_id`, `user_id`, `card_id`, `kind`, `status` (`PENDING`, `SENT`, `FAILED`), `attempts`, `next_attempt_at` |
| `StaffNote` | `note_id`, `audit_id`, `author_id`, `text`, `created_at` |

Purchase status: `AUTHORIZED` → `SETTLED` or `REVERSED`. `DECLINED` is final.

Refund status: `AUTHORIZED` → `SETTLED` or `REVERSED`. A refund is never `DECLINED` in our data.

### 4.5 Endpoints

| Method and path | Role | SCA | Idempotency key | Task |
|---|---|---|---|---|
| `POST /v1/cards` | Cardholder | Yes | Yes | T-07 |
| `GET /v1/cards`, `GET /v1/cards/{id}` | Cardholder | No | No | T-08 |
| `POST /v1/cards/{id}/freeze` | Cardholder | No | Yes | T-09 |
| `POST /v1/cards/{id}/unfreeze` | Cardholder | Yes | Yes | T-10 |
| `POST /v1/cards/{id}/close` | Cardholder | No | Yes | T-11 |
| `PUT /v1/cards/{id}/limits` | Cardholder | Increase only | Yes | T-12 |
| `GET /v1/cards/{id}/transactions` | Cardholder | No | No | T-15 |
| `POST /v1/cards/{id}/details-session` | Cardholder | Yes | Yes | T-16 |
| `POST /v1/webhooks/processor` | Processor | Signature | Event ID | T-14 |
| `POST /v1/ops/card-searches` | Ops agent | Staff multi-factor login | No (read) | T-17 |
| `GET /v1/ops/cards/{id}` | Ops agent | Staff multi-factor login | No | T-17 |
| `POST /v1/ops/cards/{id}/holds` | Ops agent | Staff multi-factor login | Yes | T-17 |
| `POST /v1/ops/cards/{id}/holds/bank/removal` | Ops agent | Staff multi-factor login | Yes | T-17 |
| `POST /v1/ops/cards/{id}/close` | Ops agent | Staff multi-factor login | Yes | T-17 |
| `POST /v1/ops/cards/{id}/holds/fraud/removal-requests` | Ops agent | Staff multi-factor login | Yes | T-18 |
| `POST /v1/ops/approvals/{id}/approve` | Second ops agent | Staff multi-factor login | Yes | T-18 |
| `GET /v1/ops/alerts` | Ops agent | Staff multi-factor login | No | T-25 |
| `POST /v1/ops/alerts/{id}/assign` | Ops agent | Staff multi-factor login | Yes | T-25 |
| `POST /v1/ops/alerts/{id}/resolve` | Ops agent | Staff multi-factor login | Yes | T-25 |
| `POST /v1/compliance/audit-exports` | Compliance officer | Staff multi-factor login | Yes | T-19 |
| `GET /v1/compliance/audit-exports/{id}` | Compliance officer | Staff multi-factor login | No | T-19 |
| `POST /v1/erasure-requests` | Cardholder | No | Yes | T-23 |

The card search is a `POST`, so that no owner ID appears in a URL. It accepts `card_id`, or `owner_id`, or `owner_id` with `last4`.

### 4.6 Reason codes and free text

Each staff write has one `reason_code` from this table. An unknown or missing code returns `400`.

| Action | Permitted codes |
|---|---|
| Add `BANK` hold | `CUSTOMER_REQUEST`, `ACCOUNT_REVIEW`, `LEGAL_ORDER` |
| Add `FRAUD` hold | `SUSPECTED_FRAUD`, `CONFIRMED_FRAUD` |
| Remove `BANK` hold | `REVIEW_COMPLETED`, `ADDED_IN_ERROR`, `LEGAL_ORDER_LIFTED` |
| Request or approve `FRAUD` hold removal | `REVIEW_COMPLETED`, `ADDED_IN_ERROR` |
| Ops close | `CUSTOMER_REQUEST`, `CONFIRMED_FRAUD`, `LEGAL_ORDER` |
| Assign alert | `ALERT_TRIAGE` |
| Resolve alert | `CONFIRMED_FRAUD`, `FALSE_POSITIVE`, `NO_ACTION` |
| Create audit export | `REGULATORY_REQUEST`, `INTERNAL_AUDIT`, `INCIDENT_REVIEW` |

The system sets these codes itself:

- `FreezeHold.reason_code` for a `USER` hold: `USER_REQUEST`.
- `Card.close_reason`: `USER_REQUEST`, `SINGLE_USE_CONSUMED`, `ISSUANCE_FAILED`, or the ops close code.
- `ErasureRequest.reason_code` for a rejection: `OPEN_CARD`.

`FreezeHold.reason_code` records why the hold was added. The audit record keeps the removal code.

Free text:

| Field | Set by | Rule |
|---|---|---|
| `Card.nickname` | Cardholder, only at card creation | Optional, 1 to 40 characters |
| `StaffNote.text` | Ops agent, optional with a card or hold write | Optional, 1 to 500 characters |

- Reject a value with a PAN pattern: 12 to 19 digits, also with spaces or punctuation between them. Return `400 card_number_in_text`.
- Do not save, log or return the rejected value.
- Both fields are personal data. Never log them.
- A `StaffNote` is outside the audit record and its hash chain. Erasure can remove its text and keep the chain valid.
- Keep a `StaffNote` for 7 years, unless erasure removes it earlier.

---

## 5. Implementation Notes

### Money, identifiers and time

- **IN-1** Store money as a signed 64-bit integer in minor units, with an ISO 4217 code. Never use floating point.
- **IN-2** In JSON, send `{"amount_minor": 1250, "currency": "EUR"}`.
- **IN-3** Cards use `EUR` only. For a foreign payment, the processor supplies the EUR amount. Store the original amount only for display.
- **IN-4** IDs are opaque UUIDv7 values with a prefix: `card_`, `txn_`, `aud_`, `alr_`, `apr_`, `exp_`, `era_`, `ntf_`, `not_`.
- **IN-5** Store timestamps as UTC. Send them as RFC 3339 with `Z`.

### Writes and concurrency

- **IN-6** Each user or staff write needs an `Idempotency-Key` header. The scope is actor plus route. Webhooks use the event ID.
  - No key: return `400`.
  - Same key and same body: return the stored response.
  - Same key and different body: return `422 idempotency_key_reused`.
  - Same key while the first request runs: return `409 request_in_progress`.
- **IN-7** A replayed request with a stored response needs no new SCA proof and causes no new effect.
- **IN-8** `Card.version` increases with each change. Unfreeze and limit changes need `expected_version`. A stale value returns `409 version_conflict`.
- **IN-9** Freeze and close do **not** need `expected_version`. A stale screen must never block a safety action.
- **IN-10** Lock the card row for each state change. Give each processor command a per-card `sequence`.
- **IN-11** Restrictive actions win. A new freeze or close cancels each unsent unfreeze or limit increase for that card.

### Processor integration

- **IN-12** Never call the processor inside a database transaction. Write a `ProcessorCommand` to an outbox, commit, then send it.
- **IN-13** Send our `command_id` as the processor idempotency key.
- **IN-14** Processor call timeout is 5 s. Retry with exponential backoff and jitter.
- **IN-15** A timeout means "result unknown". It does not mean "failed". Query the processor before you decide.
- **IN-16** Restrictive commands (freeze, close, limit decrease) never expire. Retry until confirmed. Alert ops after 60 s without confirmation.
- **IN-17** Permissive commands (unfreeze, limit increase) expire after 15 minutes. Before expiry, query the processor. If it applied the change, record it. If it did not, discard the command. If the result is unknown, send the restrictive values again.
- **IN-18** While a change is pending, show the pending state. Never show a restrictive state that the processor did not confirm.

### Errors

- **IN-19** Return errors as RFC 9457 problem details with a stable `code` and a `correlation_id`.
- **IN-20** Never put internal details, stack traces or processor messages in a response.

| Status | Use |
|---|---|
| `400` | Malformed request, unknown reason code, or `card_number_in_text` |
| `401` | No valid token |
| `403` | `sca_required`, `sca_invalid`, or staff role does not permit the action |
| `404` | Not found, or not owned by the caller |
| `409` | `version_conflict`, `request_in_progress`, `invalid_state`, `card_limit_reached` |
| `422` | `limit_invalid`, `limit_above_maximum`, `idempotency_key_reused` |
| `429` | Rate limit, with `Retry-After` |
| `503` | A necessary dependency is not available; nothing changed |

### Notifications

- **IN-21** Notify the cardholder after a confirmed create, freeze, unfreeze, close or limit increase.
- **IN-22** A `FRAUD` hold message tells the user to contact support. It never names a rule or reason.

---

## 6. Context

### Beginning context

- An empty `service/` directory with `pyproject.toml` (Python 3.12, FastAPI, SQLAlchemy 2, Alembic, pytest).
- This specification, `AGENTS.md` and `.claude/rules/`.
- External systems that exist and that we do not build:

| System | Gives us | Failure assumption |
|---|---|---|
| Identity service | Access tokens, roles, SCA proof verification | Can be unavailable; then deny the action |
| Card issuer processor (sandbox) | Card creation, state and limit commands, signed webhooks, secure display component, query API | Can be slow, unavailable, or deliver events twice and out of order |
| Notification service | Push and email delivery | Delivery failure never blocks a card action |
| PostgreSQL 16 | Data store | Single primary with a synchronous standby |
| Secret manager | Keys and credentials | Read at start and on rotation |

- No card data, tables or endpoints exist.

### Ending context

```text
service/
  app/
    main.py
    config.py
    domain/        money.py, ids.py, card.py, limits.py, errors.py, pan_guard.py
    db/            models.py, migrations/
    audit/         writer.py, chain.py, export.py
    security/      authz.py, sca.py, webhook_signature.py, rate_limit.py
    api/           problems.py, idempotency.py, cards.py, transactions.py, ops.py, compliance.py, webhooks.py, privacy.py
    processor/     client.py, outbox.py
    jobs/          reconcile.py, retention.py, verify_audit.py, event_watchdog.py
    risk/          rules.py, alerts.py
    notifications/ notifier.py
    privacy/       logging.py, erasure.py
  tests/           unit/, integration/, contract/, e2e/, performance/, fixtures/
  docs/            runbook.md, data-inventory.md, compliance-checklist.md, operations.md
```

State at the end:

- The database schema exists through migrations.
- The endpoints in section 4.5 work against the processor sandbox.
- All acceptance criteria in section 7 are checked.

---

## 7. Low-Level Tasks

Do the tasks in this order. A task is complete only when each acceptance criterion passes.

| Group | Tasks |
|---|---|
| Foundations | T-01 to T-06 |
| Card lifecycle | T-07 to T-13 |
| Events and visibility | T-14 to T-16 |
| Ops and compliance | T-17 to T-19 |
| Safety, privacy, notifications, verification, operations | T-20 to T-27 |

### T-01 — Money, ID and time types

- **Serves:** MO-3, MO-4
- **Prompt:** "Create value types for money, prefixed IDs and UTC timestamps. Follow IN-1 to IN-5."
- **File:** CREATE `app/domain/money.py`, `app/domain/ids.py`
- **Function:** `Money`, `new_id(prefix)`
- **Details:** `Money` is immutable. It rejects floats and mixed currencies.
- **Edge cases:** EC-10
- **Acceptance criteria:**
  - [ ] A float input raises an error.
  - [ ] Addition of two currencies raises an error.
  - [ ] JSON output matches IN-2.

### T-02 — Database schema and migrations

- **Serves:** MO-1, MO-5
- **Prompt:** "Create the entities from section 4.4 with SQLAlchemy and an Alembic migration."
- **File:** CREATE `app/db/models.py`, `app/db/migrations/`
- **Function:** ORM classes for each entity
- **Details:** Add check constraints for the limit order and bank maximums. Add unique keys on `processor_ref`, processor event ID and the idempotency scope. Revoke `UPDATE` and `DELETE` on the audit table (NFR-13).
- **Edge cases:** EC-08, EC-23
- **Acceptance criteria:**
  - [ ] Upgrade and downgrade run on an empty database.
  - [ ] The application role cannot update or delete an audit row.
  - [ ] No column is for a PAN or CVV. Section 4.6 protects each free-text column.

### T-03 — Audit writer and hash chain

- **Serves:** MO-5, MO-6
- **Prompt:** "Create an audit writer that runs in the caller's transaction and chains record hashes."
- **File:** CREATE `app/audit/writer.py`, `app/audit/chain.py`, `app/jobs/verify_audit.py`
- **Function:** `write_audit(session, event)`, `verify_chain(chain_id, from_seq, to_seq)`, `verify_all_chains()`
- **Details:** Follow NFR-12 to NFR-15. Chain records per card, so cards do not wait for each other. `chain_id` is the card ID, or the actor ID for events without a card. `verify_all_chains()` runs each day at 02:00 UTC. It writes a report for CR-4. A failure raises a critical operational alert.
- **Edge cases:** EC-24, EC-35
- **Acceptance criteria:**
  - [ ] If the audit insert fails, the card change rolls back.
  - [ ] `verify_chain` reports the first record that changed.
  - [ ] Each record has all NFR-14 fields.
  - [ ] The daily job checks each chain and writes a report, also when all chains are valid.
  - [ ] A changed record in a fixture raises a critical operational alert.

### T-04 — Authorization and SCA verification

- **Serves:** MO-1, MO-2, MO-5
- **Prompt:** "Create deny-by-default authorization and SCA proof verification."
- **File:** CREATE `app/security/authz.py`, `app/security/sca.py`
- **Function:** `require_role()`, `load_owned_card()`, `require_sca(action, card_id)`
- **Details:** Follow NFR-1 to NFR-5. Consume each SCA proof one time.
- **Edge cases:** EC-17, EC-18, EC-19
- **Acceptance criteria:**
  - [ ] Each route without an explicit role rule is denied.
  - [ ] Another user's card returns `404`.
  - [ ] An expired, used or wrong-action proof returns `403 sca_invalid`.
  - [ ] Each denial writes an audit record.

### T-05 — Problem details and idempotency

- **Serves:** MO-1, MO-2, MO-3
- **Prompt:** "Add RFC 9457 error responses and idempotency handling for all writes."
- **File:** CREATE `app/api/problems.py`, `app/api/idempotency.py`
- **Function:** `problem_handler()`, `idempotent()`
- **Details:** Follow IN-6, IN-7, IN-19 and IN-20.
- **Edge cases:** EC-04, EC-05
- **Acceptance criteria:**
  - [ ] Two parallel requests with one key cause one effect.
  - [ ] A replay returns the same status and body.
  - [ ] No response contains a stack trace.

### T-06 — Processor client and command outbox

- **Serves:** MO-1, MO-2, MO-3
- **Prompt:** "Create a processor client and a transactional outbox with retry rules."
- **File:** CREATE `app/processor/client.py`, `app/processor/outbox.py`
- **Function:** `ProcessorClient`, `enqueue()`, `dispatch()`
- **Details:** Follow IN-10 to IN-18. Dispatch commands of one card in `sequence` order. A close or freeze can overtake an unsent permissive command.
- **Edge cases:** EC-01, EC-02, EC-03, EC-06
- **Acceptance criteria:**
  - [ ] A process crash after commit does not lose a command.
  - [ ] A repeated dispatch does not repeat the effect.
  - [ ] An unconfirmed freeze creates an ops alert after 60 s.
  - [ ] An expired unfreeze follows IN-17.

### T-07 — Create card

- **Serves:** MO-1, MO-4
- **Prompt:** "Add `POST /v1/cards` for multi-use and single-use cards."
- **File:** CREATE `app/api/cards.py`, `app/domain/pan_guard.py`
- **Function:** `create_card()`, `reject_pan_pattern()`
- **Details:** Require SCA. Apply default limits, or valid limits from the request. Enforce NFR-32 and NFR-33 with a lock on the owner. Return `201` for `ACTIVE`, or `202` for `PENDING`. Configure single-use at the processor. Accept an optional `nickname` as section 4.6 specifies.
- **Edge cases:** EC-06, EC-07, EC-08, EC-44
- **Acceptance criteria:**
  - [ ] The response contains no PAN or CVV.
  - [ ] Parallel requests cannot create a sixth open card.
  - [ ] A nickname with a PAN pattern returns `400 card_number_in_text` and creates no card.
  - [ ] If issuance has no confirmation after 15 minutes, the system queries the processor. It closes the card with `close_reason` `ISSUANCE_FAILED` only if no card exists there.

### T-08 — List and show cards

- **Serves:** MO-2, MO-4
- **Prompt:** "Add card list and card detail reads."
- **File:** UPDATE `app/api/cards.py`
- **Function:** `list_cards()`, `get_card()`
- **Details:** Return `state`, `pending_change`, holds, limits, `last4` and `version`. Show only the hold type for `BANK` and `FRAUD`, with a support message. Read from the primary database (NFR-25).
- **Edge cases:** EC-09, EC-18
- **Acceptance criteria:**
  - [ ] A new user gets `200` with an empty list.
  - [ ] p95 is below 300 ms at the assumed load.
  - [ ] The response contains no `processor_token` and no fraud reason.

### T-09 — Freeze card

- **Serves:** MO-2
- **Prompt:** "Add the cardholder freeze action."
- **File:** UPDATE `app/api/cards.py`, `app/domain/card.py`
- **Function:** `freeze_card()`, `Card.add_hold()`
- **Details:** No SCA and no `expected_version` (IN-9). Add the `USER` hold and cancel unsent permissive commands. If a hold has a pending removal, clear `removal_requested_at` and send the freeze command again. Return `200` if the processor confirms in the request, else `202` with `pending_change: FREEZE`.
- **Edge cases:** EC-01, EC-11, EC-12, EC-13
- **Acceptance criteria:**
  - [ ] The state is not `FROZEN` before confirmation.
  - [ ] A second freeze returns success and adds no second hold.
  - [ ] A freeze of a `PENDING` or `CLOSED` card returns `409 invalid_state`.
  - [ ] Other write traffic cannot exhaust the freeze rate limit.

### T-10 — Unfreeze card

- **Serves:** MO-2
- **Prompt:** "Add the cardholder unfreeze action."
- **File:** UPDATE `app/api/cards.py`, `app/domain/card.py`
- **Function:** `unfreeze_card()`, `Card.remove_hold()`
- **Details:** Require SCA and `expected_version` (IN-8). Remove only the `USER` hold, as section 4.2 specifies. Send an unfreeze command only when it is the last hold.
- **Edge cases:** EC-02, EC-13, EC-14
- **Acceptance criteria:**
  - [ ] A card with a `BANK` or `FRAUD` hold stays `FROZEN`, and the response says so.
  - [ ] A freeze that arrives during a pending unfreeze leaves the card frozen.
  - [ ] The audit record shows which holds remain.
  - [ ] An expired unfreeze leaves the card `FROZEN` with the `USER` hold.

### T-11 — Close card

- **Serves:** MO-2
- **Prompt:** "Add the close card action."
- **File:** UPDATE `app/api/cards.py`
- **Function:** `close_card()`
- **Details:** No SCA and no `expected_version` (IN-9). Close is final. Keep all records. Later settlements and refunds for old authorizations are still valid.
- **Edge cases:** EC-03, EC-07, EC-15
- **Acceptance criteria:**
  - [ ] No operation can change a `CLOSED` card to a different state.
  - [ ] The state is `CLOSED` only after confirmation, except for `PENDING` cards that do not exist at the processor.
  - [ ] A repeated close returns success.

### T-12 — Change limits

- **Serves:** MO-3
- **Prompt:** "Add limit changes with validation and SCA for increases."
- **File:** CREATE `app/domain/limits.py`; UPDATE `app/api/cards.py`
- **Function:** `validate_limits()`, `classify_change()`, `set_limits()`
- **Details:** Follow section 4.3. Require `expected_version` (IN-8). The request contains all three values. If any value increases, treat the whole request as an increase. Apply all values or none. A wrong JSON type or a decimal returns `400`. A value above a bank maximum returns `422 limit_above_maximum`. Each other rule failure returns `422 limit_invalid`.
- **Edge cases:** EC-02, EC-04, EC-10, EC-16
- **Acceptance criteria:**
  - [ ] Each rule in section 4.3 has a boundary test: below, at and above.
  - [ ] An increase without SCA returns `403 sca_required`.
  - [ ] A decrease below the amount already spent is accepted.
  - [ ] A pending change shows the old and new values.

### T-13 — Close a consumed single-use card

- **Serves:** MO-1
- **Prompt:** "Close a single-use card after its first approved purchase."
- **File:** UPDATE `app/domain/card.py`
- **Function:** `on_authorization_approved()`
- **Details:** The processor enforces single use. We record the closure. A zero-amount card check does not consume the card. A declined payment does not consume it.
- **Edge cases:** EC-20, EC-21
- **Acceptance criteria:**
  - [ ] The card closes after one approved purchase.
  - [ ] A reversal of that purchase does not reopen the card.
  - [ ] A second approval creates an alert with `HIGH` priority.

### T-14 — Processor webhook ingestion

- **Serves:** MO-1, MO-2, MO-4
- **Prompt:** "Receive signed processor events and apply them one time, in a safe order."
- **File:** CREATE `app/api/webhooks.py`, `app/security/webhook_signature.py`
- **Function:** `receive_event()`, `verify_signature()`, `apply_event()`
- **Details:** Follow NFR-7. Verify the signature before you parse the body. Store the event, then return `2xx`. Deduplicate by event ID. A final transaction status never goes back to `AUTHORIZED`.
- **Edge cases:** EC-22, EC-23, EC-25, EC-26, EC-27
- **Acceptance criteria:**
  - [ ] An invalid signature returns `401` and changes nothing.
  - [ ] A delivery timestamp older than 5 minutes returns `401` and changes nothing.
  - [ ] The same event two times gives one transaction.
  - [ ] All orders of authorization and settlement give the same final record.
  - [ ] An event for an unknown card goes to quarantine and creates an alert.

### T-15 — Transaction list

- **Serves:** MO-4
- **Prompt:** "Add a read-only transaction list with filters and cursor pagination."
- **File:** CREATE `app/api/transactions.py`, `app/jobs/event_watchdog.py`
- **Function:** `list_transactions()`, `check_event_delivery()`
- **Details:** Filter by date range, status and kind. Sort by `occurred_at`, then `transaction_id`, newest first. Follow NFR-34. The cursor is opaque and signed. The response has `last_updated_at`: the receipt time of the newest applied processor event. `check_event_delivery()` runs each minute. It raises an operational alert after more than 5 minutes without events, between 06:00 and 24:00 UTC.
- **Edge cases:** EC-09, EC-28, EC-29
- **Acceptance criteria:**
  - [ ] New events between two pages cause no duplicate and no skipped older row.
  - [ ] A changed cursor returns `400`.
  - [ ] `limit=101` returns `400`.
  - [ ] Each response has `last_updated_at`, also an empty list.
  - [ ] With an injected clock, 5 minutes of silence raises no alert, and more raises one.
  - [ ] Silence between 00:00 and 06:00 UTC raises no alert.
  - [ ] p95 is below 300 ms for a card with 10 000 transactions.

### T-16 — Secure card detail session

- **Serves:** MO-4
- **Prompt:** "Create a short-lived processor session so the user can see card details."
- **File:** UPDATE `app/api/cards.py`
- **Function:** `create_details_session()`
- **Details:** Require SCA. Return only a processor session token that expires in 60 s. The processor component shows PAN and CVV directly to the user. Do not cache or log the token. Follow NFR-31.
- **Edge cases:** EC-19, EC-30
- **Acceptance criteria:**
  - [ ] A `FROZEN` card with only a `USER` hold can show details.
  - [ ] A `CLOSED`, `PENDING`, `BANK`-held or `FRAUD`-held card returns `409`.
  - [ ] Each display attempt writes an audit record.
  - [ ] A scan of logs and storage finds no PAN or CVV.

### T-17 — Ops card view and actions

- **Serves:** MO-5
- **Prompt:** "Add ops search, card view, bank and fraud freeze, and close."
- **File:** CREATE `app/api/ops.py`
- **Function:** `search_cards()`, `ops_get_card()`, `ops_freeze()`, `ops_remove_bank_hold()`, `ops_close()`
- **Details:** Use the routes in section 4.5. Search by card ID, owner ID or `last4` plus owner. Each write needs a reason code and accepts an optional note, as section 4.6 specifies. Save the note as a `StaffNote` in the same transaction as the audit record. Audit each read.
- **Edge cases:** EC-12, EC-31, EC-32
- **Acceptance criteria:**
  - [ ] An action without a permitted reason code returns `400`.
  - [ ] A saved note links to its audit record.
  - [ ] A note with a PAN pattern returns `400 card_number_in_text` and changes nothing.
  - [ ] An ops agent cannot change limits.
  - [ ] A staff read creates an audit record.
  - [ ] An ops agent cannot act on their own consumer card.

### T-18 — Four-eyes approval for fraud freeze removal

- **Serves:** MO-5
- **Prompt:** "Require a second ops agent to approve removal of a fraud hold."
- **File:** UPDATE `app/api/ops.py`
- **Function:** `request_fraud_hold_removal()`, `approve_request()`
- **Details:** A request expires after 24 hours. The approver must be a different agent. Check the card state again at approval time.
- **Edge cases:** EC-33, EC-34
- **Acceptance criteria:**
  - [ ] Self-approval returns `403` and writes an audit record.
  - [ ] Two parallel approvals cause one removal.
  - [ ] An approval for a closed card returns `409 invalid_state`.

### T-19 — Compliance audit export

- **Serves:** MO-5
- **Prompt:** "Add an asynchronous, read-only audit export."
- **File:** CREATE `app/api/compliance.py`, `app/audit/export.py`
- **Function:** `create_export()`, `get_export()`, `build_export()`
- **Details:** Require a reason code (section 4.6). Filter by card, actor and date range. Include chain hashes and a manifest with the record count. `create_export()` returns `202`. `get_export()` returns the status and, when ready, a download link. The link expires in 15 minutes. Audit the export itself.
- **Edge cases:** EC-35, EC-36
- **Acceptance criteria:**
  - [ ] 100 000 records export in 5 minutes or less.
  - [ ] A failed export gives no partial file.
  - [ ] An export with zero records succeeds and says so.
  - [ ] No other role can create an export.

### T-20 — Reconciliation job

- **Serves:** MO-2, MO-3, MO-6
- **Prompt:** "Compare our cards, limits and transactions with the processor and handle differences."
- **File:** CREATE `app/jobs/reconcile.py`
- **Function:** `reconcile_cards()`, `reconcile_transactions()`
- **Details:** Cards and limits: each hour. Transaction counts and totals: each day. If the processor is less restrictive, send the restrictive command again. If the processor is more restrictive, record its value. Always create an alert. Skip cards with a command younger than 60 s.
- **Edge cases:** EC-37, EC-38
- **Acceptance criteria:**
  - [ ] Each seeded difference in the fixtures is found.
  - [ ] The job never makes a card less restrictive.
  - [ ] A partial processor outage marks the run incomplete, not successful.

### T-21 — Fraud rules and alerts

- **Serves:** MO-6
- **Prompt:** "Create fixed risk rules that open alerts for ops."
- **File:** CREATE `app/risk/rules.py`, `app/risk/alerts.py`
- **Function:** `evaluate()`, `open_alert()`
- **Details:** Rules only alert. They never freeze a card.

| Rule | Condition |
|---|---|
| `DECLINE_BURST` | 5 declines on one card in 10 minutes |
| `CREATE_BURST` | 5 card creations by one user in 24 hours |
| `REVEAL_BURST` | 5 detail displays for one card in 1 hour |
| `LIMIT_UP_AFTER_REVEAL` | Limit increase to the bank maximum within 10 minutes after a display |

- **Edge cases:** EC-39
- **Acceptance criteria:**
  - [ ] Each rule has a test just below and at its threshold.
  - [ ] Repeated matches update one open alert.
  - [ ] No alert text reaches the cardholder.

### T-22 — Rate limits

- **Serves:** MO-6
- **Prompt:** "Add per-user rate limits with a separate bucket for safety actions."
- **File:** CREATE `app/security/rate_limit.py`
- **Function:** `limit(bucket)`
- **Details:** Follow NFR-28 to NFR-31. If the limit store fails, allow freeze and close, and deny other writes.
- **Edge cases:** EC-40
- **Acceptance criteria:**
  - [ ] An exceeded limit returns `429` with `Retry-After`.
  - [ ] Freeze works while the write bucket is empty.

### T-23 — Log redaction, retention and erasure

- **Serves:** MO-4, MO-6
- **Prompt:** "Add log redaction, retention jobs and GDPR erasure."
- **File:** CREATE `app/privacy/logging.py`, `app/privacy/erasure.py`, `app/api/privacy.py`, `app/jobs/retention.py`, `docs/data-inventory.md`
- **Function:** `redact()`, `request_erasure()`, `erase_subject()`, `purge_expired()`
- **Details:** Use an allow list of log fields. Follow NFR-8 to NFR-11 and NFR-16. Erasure removes `nickname` and the text of each `StaffNote` about the user, unless a legal duty requires it. Return `201` with the `ErasureRequest` decision. If the user has an open card, set `REJECTED` with reason `OPEN_CARD`. Else erase, set `COMPLETED` and list the kept categories.
- **Edge cases:** EC-41
- **Acceptance criteria:**
  - [ ] A test PAN in each input never appears in logs.
  - [ ] Erasure keeps the audit chain valid.
  - [ ] Records inside the legal retention period stay.
  - [ ] The data inventory lists each personal field, its purpose and its retention.

### T-24 — Cardholder notifications

- **Serves:** MO-1, MO-2, MO-3
- **Prompt:** "Notify the cardholder after confirmed card changes."
- **File:** CREATE `app/notifications/notifier.py`
- **Function:** `enqueue_notification()`, `deliver()`
- **Details:** Follow IN-21 and IN-22. Write the `Notification` in the same transaction as the confirmation. Send it after the commit. Retry with backoff for 24 hours, then mark it `FAILED`.
- **Edge cases:** EC-42
- **Acceptance criteria:**
  - [ ] Each event in IN-21 creates one notification.
  - [ ] An unconfirmed change creates no notification.
  - [ ] A notification service outage does not block or undo a card action.
  - [ ] A `FRAUD` hold message contains no rule or reason.

### T-25 — Ops alert handling

- **Serves:** MO-5, MO-6
- **Prompt:** "Add alert list, assignment and resolution for ops agents."
- **File:** UPDATE `app/api/ops.py`, `app/risk/alerts.py`
- **Function:** `list_alerts()`, `assign_alert()`, `resolve_alert()`
- **Details:** Status goes `OPEN` → `ASSIGNED` → `RESOLVED`. Show `HIGH` priority first. Assignment and resolution need `expected_version`. Assignment and resolution need a reason code from section 4.6. The resolution code is the reason code. Resolution does not change a card.
- **Edge cases:** EC-43
- **Acceptance criteria:**
  - [ ] Two parallel assignments give one assignee and one `409 version_conflict`.
  - [ ] Resolution without a code returns `400`.
  - [ ] Each assignment and resolution writes an audit record.
  - [ ] Only an ops agent can use these routes.

### T-26 — Verification suite, runbook and compliance checklist

- **Serves:** MO-1 to MO-6
- **Prompt:** "Create the test suites, fixtures, runbook and compliance checklist from section 9."
- **File:** CREATE `tests/`, `docs/runbook.md`, `docs/compliance-checklist.md`
- **Function:** Processor fake, fixtures, load scripts
- **Details:** The processor fake can delay, drop, duplicate and reorder. Each `EC` ID appears in at least one test name or marker. Load tests measure NFR-21 to NFR-27.
- **Edge cases:** all
- **Acceptance criteria:**
  - [ ] Line coverage is 90 % or more; `domain/`, `security/` and `audit/` are 100 % branch coverage.
  - [ ] Each `EC` ID maps to a test.
  - [ ] Load tests report each budget in section 3.5.
  - [ ] The runbook covers processor outage, stuck command, reconciliation difference and audit chain failure.

### T-27 — Platform security, availability and recovery

- **Serves:** MO-2, MO-6
- **Prompt:** "Configure transport security, encryption, secrets, availability measurement and recovery."
- **File:** CREATE `app/config.py`, `docs/operations.md`
- **Function:** `load_settings()`
- **Details:** Follow NFR-6 and NFR-17 to NFR-20. Read secrets from the secret manager. Do not start without them. A probe calls a read and a test card freeze each minute. `docs/operations.md` gives the TLS and encryption settings, the availability formula, and the backup and failover steps.
- **Edge cases:** EC-45
- **Acceptance criteria:**
  - [ ] A TLS 1.1 connection fails.
  - [ ] The database and backup configuration shows encryption at rest.
  - [ ] A secret scan of the repository and images finds no secret.
  - [ ] The monthly report shows availability for all endpoints, and for freeze and close.
  - [ ] A recovery drill meets the targets of NFR-19 and NFR-20.

---

## 8. Edge Cases and Failure Modes

### Processor and network failures

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-01 | Freeze is not confirmed | "Freeze pending. The card can still pay." Support contact shown. | Request, each attempt and alert recorded | T-06, T-09 |
| EC-02 | Unfreeze or limit increase times out | Pending, then the confirmed result or "not changed"; the hold or old limits stay | Query result and expiry recorded | T-06, T-10, T-12 |
| EC-03 | Close is not confirmed | "Close pending" | Retries and alert recorded | T-06, T-11 |
| EC-06 | Processor creates the card but the response is lost | Card stays `PENDING`, then `ACTIVE` | One card only; query result recorded | T-06, T-07 |

### Repeated and concurrent requests

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-04 | Double tap on a write button | One change | One audit record for the change | T-05, T-12 |
| EC-05 | Idempotency key used with a different body | `422 idempotency_key_reused` | Denial recorded | T-05 |
| EC-07 | User closes a card while it is `PENDING` | "Close pending" | If the processor confirms creation later, send close at once | T-07, T-11 |
| EC-08 | Parallel creations at the card limit | One succeeds; others get `409 card_limit_reached` | Denials recorded | T-02, T-07 |
| EC-11 | Freeze on an already frozen card | Success, no change | Recorded as no-op | T-09 |
| EC-12 | User and ops freeze at the same time | Both holds exist | Two records with different actors | T-09, T-17 |
| EC-13 | Freeze arrives during a pending unfreeze | Card stays frozen | Cancelled command recorded | T-09, T-10 |

### Invalid input and state

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-09 | No cards or no transactions | Empty list, not an error | Read of own data is not audited | T-08, T-15 |
| EC-10 | Limit is negative, zero, a decimal, too large or not EUR | Decimal: `400`. Too large: `422 limit_above_maximum`. Others: `422 limit_invalid`. All name the field | No change | T-01, T-12 |
| EC-14 | User unfreezes while a bank or fraud hold exists | "Card stays frozen. Contact support." | Remaining holds recorded; no fraud detail disclosed | T-10 |
| EC-15 | Settlement or refund arrives for a closed card | Transaction appears in the history | Recorded; card stays `CLOSED` | T-11 |
| EC-16 | Stale limit screen | `409 version_conflict`; reload | No change | T-12 |

### Permission boundaries

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-17 | SCA proof expired, reused or for another action | `403 sca_invalid` | Denial recorded | T-04 |
| EC-18 | User requests another user's card | `404` | Denial recorded; repeated attempts visible to security | T-04, T-08 |
| EC-19 | Identity service is unavailable | `503`; nothing changes | Failure recorded; never skip the check | T-04, T-16 |
| EC-31 | Ops note contains a card number | `400`; note not saved | Attempt recorded without the number | T-17 |
| EC-32 | Staff member acts on their own card through ops tools | `403` | Denial recorded for compliance review | T-17 |
| EC-33 | Agent approves their own fraud removal request | `403` | Denial recorded | T-18 |
| EC-34 | Approval expires, or the card closes first | `409`; new request necessary | Expiry recorded | T-18 |
| EC-36 | Cardholder or ops agent requests an audit export | `403` | Denial recorded | T-19 |

### Single-use cards

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-20 | Zero-amount check, decline or reversal | Check and decline keep the card; reversal does not reopen it | Events recorded | T-13 |
| EC-21 | Two approvals on a single-use card | Both payments shown | High-priority alert; processor incident review | T-13 |

### Events and data freshness

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-22 | Invalid or old webhook signature | None | Security event; no data change | T-14 |
| EC-23 | Duplicate event | One transaction | Duplicate counted in metrics | T-02, T-14 |
| EC-25 | Settlement arrives before authorization | Shows `SETTLED` | Late authorization recorded, status unchanged | T-14 |
| EC-26 | Settled amount differs from authorized amount | Shows the settled amount | Both amounts kept | T-14 |
| EC-27 | Event for an unknown card | None | Quarantine and alert | T-14 |
| EC-28 | Events arrive during pagination | Stable pages; new items on refresh | None | T-15 |
| EC-29 | Event delivery stops | List shows "last updated" time | Alert after 5 minutes without events between 06:00 and 24:00 UTC | T-15 |
| EC-30 | Detail session token expires | User starts again with SCA | New display recorded | T-16 |

### Integrity, abuse and privacy

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-24 | Audit insert fails | `503`; nothing changes | Critical alert | T-03 |
| EC-35 | Audit chain does not verify | None for users | Critical alert; incident process; export marked | T-03, T-19 |
| EC-37 | Card state differs from the processor | Shows the corrected state | Difference and correction recorded | T-20 |
| EC-38 | Transaction totals differ | None until correction | Alert with both totals; ops review | T-20 |
| EC-39 | Fraud-like pattern | None | Alert only; no automatic freeze | T-21 |
| EC-40 | Rate limit store fails | Freeze and close work; other writes get `503` | Degraded mode recorded | T-22 |
| EC-41 | Erasure request with an open card or retention duty | Told what stays and why | Request and decision recorded | T-23 |

### Notifications and alert handling

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-42 | Notification service fails | Card action succeeds; the message arrives late or not at all | Failure recorded; ops metric | T-24 |
| EC-43 | Two agents handle one alert at the same time | One succeeds; the other gets `409 version_conflict` | Both attempts recorded | T-25 |

### Free text and platform failures

| ID | Case | User-visible result | Audit and compliance effect | Task |
|---|---|---|---|---|
| EC-44 | Card nickname contains a card number | `400 card_number_in_text`; no card created | Attempt recorded without the number | T-07 |
| EC-45 | Primary database fails | `503` until the standby takes over; data loss stays within NFR-19 | Incident recorded with the measured recovery time | T-27 |

---

## 9. Verification

### Test categories

| Category | Covers | Runs |
|---|---|---|
| Unit | Money, state machine, limit rules, hash chain, redaction | Each commit |
| Integration (real PostgreSQL) | Transactions, locks, idempotency, outbox, audit rollback | Each commit |
| Contract | Processor requests, responses and webhook signatures against the sandbox | Daily and before release |
| End-to-end | Main user and ops journeys with the processor fake | Before release |
| Concurrency | EC-04, EC-08, EC-12, EC-13, EC-43 with parallel requests, 100 repetitions | Each commit |
| Security | Authorization matrix for each role and route; PAN scan of logs and database | Each commit |
| Performance | Budgets in section 3.5 at peak load for 30 minutes | Before release |
| Configuration | TLS version, encryption at rest, secret scan (NFR-6) | Before release |
| Recovery | Database failover and restore (NFR-19, NFR-20, EC-45) | Twice a year and before first release |

### Fixtures

- Users: no cards, 1 card, 5 open cards.
- Cards: each state, each hold combination, each type.
- Transactions: empty, 10 000 rows, duplicates, reversed order, foreign currency.
- Processor fake modes: success, delay, timeout after success, timeout before success, outage.
- Use synthetic data only. Never use real card numbers or real personal data.

### Manual and compliance review

| ID | Checkpoint | Reviewer | When |
|---|---|---|---|
| CR-1 | Data inventory matches the schema | Privacy officer | Before release, then yearly |
| CR-2 | Authorization matrix matches section 1 | Security | Before release |
| CR-3 | Sample of 25 staff actions has valid reason codes and approvals | Compliance | Monthly |
| CR-4 | Audit chain verification report | Compliance | Daily automatic, monthly review |
| CR-5 | Reconciliation differences are closed | Ops lead | Weekly |
| CR-6 | Evidence that card data stays out of scope of our service | Security | Yearly |
| CR-7 | Availability report and recovery drill result (NFR-17 to NFR-20) | Ops lead | Monthly report, drill twice a year |

---

## 10. Traceability Matrix

| Objective | Tasks | Edge cases | Verification | Review |
|---|---|---|---|---|
| MO-1 | T-02, T-04 to T-07, T-13, T-14, T-24, T-26 | EC-06 to EC-08, EC-20, EC-21, EC-42, EC-44 | Unit, integration, contract, concurrency | CR-2 |
| MO-2 | T-04 to T-06, T-08 to T-11, T-14, T-20, T-24, T-26, T-27 | EC-01 to EC-03, EC-11 to EC-15, EC-37, EC-42, EC-45 | Concurrency, end-to-end, performance (NFR-23), recovery | CR-5, CR-7 |
| MO-3 | T-01, T-05, T-06, T-12, T-20, T-24, T-26 | EC-02, EC-04, EC-10, EC-16, EC-42 | Unit boundaries, contract | CR-5 |
| MO-4 | T-01, T-07, T-08, T-14 to T-16, T-23, T-26 | EC-09, EC-22 to EC-23, EC-25 to EC-30, EC-44 | Security scan, performance (NFR-21, NFR-24) | CR-1, CR-6 |
| MO-5 | T-02 to T-04, T-17 to T-19, T-25, T-26 | EC-24, EC-31 to EC-36, EC-43 | Authorization matrix, integration | CR-2, CR-3 |
| MO-6 | T-03, T-20 to T-23, T-25 to T-27 | EC-35, EC-37 to EC-41, EC-43, EC-45 | Seeded differences, threshold tests, chain test, configuration, recovery | CR-1, CR-4, CR-5, CR-7 |

---

## 11. Assumptions and Open Questions

### Assumptions

- **A-1** The processor supports idempotent commands, state queries, signed webhooks, single-use cards and a secure display component.
- **A-2** The product operates in the EU under GDPR, PSD2 SCA rules and PCI DSS. Legal staff must confirm each interpretation.
- **A-3** The retention period of 7 years is a placeholder. National law decides the real value.
- **A-4** The identity service performs SCA and issues the proof.
- **A-5** The bank maximum limits are equal for all users.
