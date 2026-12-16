# AGENTS.md — Virtual Card Lifecycle

Instructions for each AI coding agent that works in `homework-3/`.

## Source of truth

1. [specification.md](specification.md) defines the behavior.
2. This file defines how to work.
3. The files in [.claude/rules/](.claude/rules/) give detailed rules. Read all of them before you write code:
   - [money-and-data.md](.claude/rules/money-and-data.md)
   - [security-and-privacy.md](.claude/rules/security-and-privacy.md)
   - [api-and-concurrency.md](.claude/rules/api-and-concurrency.md)
   - [testing.md](.claude/rules/testing.md)
   - [style.md](.claude/rules/style.md)

If the specification and a rule disagree, stop and ask. Do not choose silently.

## Tech stack assumptions

| Area | Choice |
|---|---|
| Language | Python 3.12 with type hints |
| API | FastAPI, Pydantic v2 |
| Data | PostgreSQL 16, SQLAlchemy 2, Alembic |
| Tests | pytest, real PostgreSQL for integration tests |
| Quality | ruff, mypy in strict mode |
| Project root | `service/` |

Do not add a dependency without approval.

## Domain rules

- The external processor holds PAN and CVV. Our service never receives them.
- `state` shows only what the processor confirmed.
- A restrictive action (freeze, close, limit decrease) is easy and wins a conflict.
- A permissive action (create, unfreeze, limit increase, show details) needs SCA.
- Only the actor type that added a hold type can remove it.
- `CLOSED` is final.
- Money is integer minor units with a currency code.
- Each state change has an audit record in the same database transaction.

## How to work

1. Take one task (`T-nn`) from the specification.
2. Read its objective, edge cases and acceptance criteria.
3. Write the tests first for the acceptance criteria.
4. Write the smallest code that passes the tests.
5. Run `ruff check`, `mypy app` and `pytest`.
6. Report which acceptance criteria pass and which do not.
7. Put the task ID in the commit message.

## Code style

Follow [style.md](.claude/rules/style.md). In short:

- Keep domain logic free of framework and database imports.
- Use enums for states, hold types and reason codes.
- Use the same terms as the specification.

## Testing and verification

- Each acceptance criterion needs a test, or a named manual check.
- Each edge case (`EC-nn`) needs a test with that ID.
- Never delete or weaken a test to make it pass.
- Never state that a test passes if you did not run it.
- Follow [testing.md](.claude/rules/testing.md) for coverage and fixtures.

## Security and compliance constraints

- Never log PAN, CVV, tokens, SCA proofs or request bodies.
- Never use real personal data or real card numbers.
- Never disable authorization, SCA, signature or audit checks, also not in tests of the real code path.
- Never put a secret in code, fixtures or commits.
- Ask before you change a retention value, a bank maximum or a role permission.
- Treat legal statements in the specification as assumptions.

## How to treat edge cases

- Search section 8 of the specification before you handle an error.
- If a case is there, implement its user result **and** its audit effect.
- If a case is not there, choose the more restrictive behavior. Then report the gap.
- Always make writes idempotent.
- Treat a processor timeout as "result unknown", never as "failed".
- Treat each webhook as possibly duplicated, late or out of order.
- Never swallow an exception.

## Stop and ask

Stop and ask the user when:

- A task needs card data that the specification prohibits.
- A change makes a card less restrictive without a human request.
- A migration deletes data.
- Two requirements disagree.
