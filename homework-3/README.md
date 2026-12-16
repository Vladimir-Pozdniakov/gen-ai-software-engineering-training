# Homework 3: Specification-Driven Design

> **Author**: Volodymyr Pozdniakov
> **AI tools used**: Claude Code with Claude Sonnet 5.5

## Task summary

This package specifies a **virtual card lifecycle** product for EU consumers. A user can create, freeze, unfreeze, limit and close virtual cards, and can view transactions. Ops and compliance staff can intervene and audit. The package contains documents only, with no code.

| File | Content |
|---|---|
| [specification.md](specification.md) | Layered specification: objectives, policy, tasks, edge cases, verification |
| [AGENTS.md](AGENTS.md) | The `agents.md` deliverable. It has the standard capital name, so more tools find it. |
| [.claude/rules/](.claude/rules/) | The editor and AI rules deliverable |
| [CLAUDE.md](CLAUDE.md) | Imports `AGENTS.md` for Claude Code |

## How I made it

I did not ask the AI to write the specification at once. First, the AI interviewed me in rounds (a "grilling" session) with 25 design questions. Each question had a recommended answer, and I made the decision. Then the AI wrote the files from these decisions. The AI also chose some detail values, such as bank maximum limits and retry times. The specification marks all numbers as assumed targets. I also instructed AI to use the ASD-STE100 (Simplified Technical English) style guide to reduce ambiguity for people and agents. A later AI review against `TASKS.md` found gaps, and the AI filled them.

## Rationale

### Scope and boundary

- **Virtual cards** have a clear state machine, money limits, sensitive data and concurrent actions. These give real edge cases.
- **An external processor** holds PAN and CVV. This makes the compliance scope of our service much smaller. It also creates the most interesting problem: two systems that can disagree.
- **Business cards, disputes and merchant controls** are out of scope. Depth on a small scope is better than a shallow large scope.

### Main design decisions

| Decision | Reason |
|---|---|
| `state` shows only processor-confirmed facts | A false "frozen" status can cost the user money |
| Freeze holds instead of one frozen flag | A user must not remove a bank freeze, and several holds can exist together |
| Restrictive actions need no SCA and no version check | Nothing must delay a user who stops a card |
| Permissive commands expire, restrictive commands do not | A late freeze is safe; a late unfreeze can surprise the user |
| Fraud rules only alert | Simple rules give false positives; a human decides |

### Performance targets

I derived each target from a user or ops need, not from a technology. The reason is next to each number in sections 3.4 and 3.5.

- **Reads (p95 < 300 ms)**: a card screen must feel immediate.
- **Actions (p95 < 1 s)**: the user waits and watches. A slower processor gives an honest "pending" answer.
- **Freeze confirmation (p99 < 10 s)**: this is the risk window for a stolen card.
- **Event visibility (p95 < 5 s)**: users compare the app with the payment they made.
- **Higher availability for freeze and close**: these protect money.

The numbers are assumptions. A real project must confirm them with load data and with the processor contract.

### Verification depth

A regulated product needs evidence, not only tests. Therefore the specification has:

- Acceptance criteria on each of the 27 tasks.
- A test ID rule for each of the 45 edge cases.
- Nine test categories and a processor fake that can fail.
- Seven manual review checkpoints.
- A traceability matrix from objective to task, edge case, test and review.

I put more verification on concurrency, authorization and audit, because errors there are hard to see and costly.

### Format choices

- Each task keeps the four template questions (prompt, file, function, details). It adds the objective, the edge cases and the acceptance criteria.
- IDs (`MO`, `NFR`, `IN`, `T`, `EC`, `CR`, `A`) make references short and checkable.
- The rules are split by topic, so each file is small.

## Industry best practices

| Practice | Where it appears |
|---|---|
| Reduce PCI DSS scope: no PAN or CVV in our service | Spec §1, §3.2 (NFR-8), T-16, `security-and-privacy.md` |
| PSD2 strong customer authentication for risky actions | Spec §3.1 (NFR-3 to NFR-5), T-04 |
| GDPR data minimization, retention, erasure, EU data location | Spec §3.2 (NFR-9 to NFR-11), T-23 |
| Data classification | Spec §3.2 |
| Append-only, tamper-evident audit log in the same transaction | Spec §3.3 (NFR-12 to NFR-15), T-02, T-03 |
| Least privilege and separation of duties | Spec §1 roles, T-17, T-19 |
| Four-eyes (maker-checker) approval | Spec §4.2, T-18, EC-33 |
| Idempotent writes | Spec §5 (IN-6, IN-7), T-05 |
| Optimistic version checks and row locks | Spec §5 (IN-8 to IN-11) |
| Transactional outbox for external calls | Spec §5 (IN-12, IN-13), T-06 |
| Safe handling of unknown results | Spec §5 (IN-15 to IN-18), EC-01 to EC-03 |
| Signed webhooks with replay protection | Spec §3.1 (NFR-7), T-14 |
| Money as integer minor units, ISO 4217 | Spec §5 (IN-1 to IN-3), `money-and-data.md` |
| Standard error format (RFC 9457) | Spec §5 (IN-19, IN-20) |
| Cursor pagination and rate limits | Spec §3.6, T-15, T-22 |
| Daily and hourly reconciliation | T-20, EC-37, EC-38, CR-5 |
| Do not tell the user the fraud logic | Spec §5 (IN-22), T-21 |
| Measurable SLOs, RPO and RTO | Spec §3.4, §3.5 |
| Card number detection in free text | Spec §4.6, T-07, T-17, EC-31, EC-44 |
| Fixed reason codes for staff actions | Spec §4.6, T-17 |
| Recovery drills and availability reports | Spec §9, T-27, CR-7 |
| Synthetic test data only | Spec §9, `testing.md` |

The legal references are design assumptions. They are not legal advice and not a compliance claim.
