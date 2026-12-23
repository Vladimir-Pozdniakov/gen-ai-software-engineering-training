# Test Report: Bug 004

## Test Command

`npm test`

## Results

- Full suite: 53 tests pass, 0 tests fail.
- Bug 004 tests (`tests/bug-004.test.js`): 7 tests pass, 0 tests fail.

## Test Files

- `tests/bug-004.test.js` (new file)

## FIRST Check

F: PASS - Bug 004 file runs in about 80 ms. The full suite runs in about 4 seconds.
I: PASS - Each test uses its own file name. The file passes when run alone with `node --test tests/bug-004.test.js`.
R: PASS - Files go to a temporary directory from `fs.mkdtempSync`. The directory is removed in `after`. `EXPORT_DIR` and `ORDERS_API_KEY` are restored when the file ends.
S: PASS - Each test uses `node:assert/strict` checks. Results are pass or fail only.
T: PASS - Tests cover `exportOrders` in `src/export.js` and the `POST /export` route in `src/server.js`. Both changed in the fix. The tests check the new containment check and the 400 response. The tests were not run against the code before the fix.

## Failures

None.
