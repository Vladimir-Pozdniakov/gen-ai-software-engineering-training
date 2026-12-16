# Money and data rules

## Money

- Use `Money(amount_minor: int, currency: str)`.
- Never use `float` for money, also not in tests.
- Reject operations between different currencies.
- Cards use `EUR`. Do not convert currencies in our code.

## Identifiers and time

- Use prefixed opaque IDs: `card_`, `txn_`, `aud_`, `alr_`, `apr_`, `exp_`, `era_`, `ntf_`, `not_`.
- Never use a sequential database ID in an API.
- Use timezone-aware UTC `datetime` values only. Never use `datetime.utcnow()`.

## Data storage

- Store only the processor token, `last4` and network for card data.
- Never add a field for a PAN or CVV.
- Check each free-text input with `reject_pan_pattern()` before you save it.
- Add each new personal field to `docs/data-inventory.md` with purpose and retention.
- Never update or delete an audit record.
- Change the schema only through an Alembic migration.
