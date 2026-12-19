# Test Report: Bug 002

## Test Command

`npm test`

## Results

- Whole suite: 36 tests pass. 0 tests fail.
- Bug 002 test file: 6 tests pass. 0 tests fail.

## Test Files

- `tests/bug-002.test.js`

## FIRST Check

F: PASS - The tests call one pure function with small inputs. The whole suite ran in about 3.7 seconds.
I: PASS - Each test builds its own order data. No test changes shared state.
R: PASS - The tests use no time, random values, files, or environment variables.
S: PASS - Each test checks its result with `assert.equal` from `node:assert/strict`.
T: PASS - The tests target `orderTotal` in `src/orders.js`, the function that the fix changed. Before the fix, the 10 percent case gave 81.00 instead of 90.00. The tests check that value, so they fail on the old code. This was checked by calculation, not by running the old code.

## Failures

None.
