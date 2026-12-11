# Testing rules

- Write the test before the code for each acceptance criterion.
- Name edge case tests with the ID: `test_ec13_freeze_during_pending_unfreeze`.
- Use real PostgreSQL for transaction, lock and constraint tests.
- Use the processor fake for delay, timeout, duplicate and reorder cases.
- Test limits below, at and above each boundary.
- Assert the audit record in each state change test.
- Assert that nothing changed in each denial test.
- Use synthetic data only.
- Control time with an injected clock. Do not use `sleep`.
- Keep line coverage at 90 % or more.
- Keep branch coverage at 100 % for `domain/`, `security/` and `audit/`.
