# API and concurrency rules

## Writes

- Each user or staff write needs an `Idempotency-Key`. Without it, return `400`.
- Lock the card row (`SELECT ... FOR UPDATE`) before a state change.
- Check `expected_version` for unfreeze and limit changes.
- Do not check `expected_version` for freeze and close.
- Write the state change, the audit record and the outbox command in one transaction.

## Processor calls

- Never call the processor inside a database transaction.
- Send `command_id` as the processor idempotency key.
- Use a 5 s timeout.
- On timeout, query the processor. Do not assume failure.
- Retry restrictive commands until confirmed.
- Expire permissive commands after 15 minutes.

## Responses

- Use RFC 9457 problem details with a stable `code`.
- Use `202` with `pending_change` when the processor has not confirmed.
- Use cursor pagination. Never use offset pagination for transactions.
- Put the version in the path: `/v1/`.
- Never put personal data in a URL or query string.
