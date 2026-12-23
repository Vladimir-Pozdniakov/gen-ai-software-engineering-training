# Test Report: Bug 003

## Test Command

```
npm test
```

## Results

- Bug 003 tests: 10 pass, 0 fail.
- Full suite: 46 pass, 0 fail.

## Test Files

- tests/bug-003.test.js

## FIRST Check

F: PASS - The full suite runs in about 3.8 seconds. The bug 003 tests use no delay and no network.
I: PASS - Each test sets its own `ORDERS_API_KEY` value. The helper restores the old value in a `finally` block.
R: PASS - The tests use fixed keys only. They do not use time, random values or the working directory.
S: PASS - Each test uses `assert.equal` from `node:assert/strict`. No test uses `console.log` as its check.
T: PASS - The tests target `isAuthorized` in `src/auth.js`, the only changed file. They check the new env-based and timing-safe behavior. Run against the pre-fix code was not done, so the fail-before check is not verified.

## Failures

None.
