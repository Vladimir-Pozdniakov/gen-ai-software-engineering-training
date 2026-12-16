# Naming and style rules

## Names

- Files and functions: `snake_case`. Classes: `PascalCase`. Constants: `UPPER_CASE`.
- Enum values: `UPPER_CASE`, equal to the specification.
- Money fields end in `_minor`. Time fields end in `_at`.
- Use these terms only: `card`, `hold`, `limit`, `command`, `transaction`, `alert`.
- Use `freeze`, not `block` or `lock`. Use `close`, not `delete` or `cancel`.

## Structure

- `domain/` has pure logic. It imports no framework and no database library.
- `api/` has routing and validation. It has no business rules.
- Keep functions short and typed.

## Avoid

- Boolean fields in place of state enums.
- `except Exception: pass`.
- Direct state assignment outside the `Card` methods.
- Generic helpers with one caller.
- Comments that repeat the code.
