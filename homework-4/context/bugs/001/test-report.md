# Test Report: Bug 001

## Test Command

`npm test`

## Results

- Pass: 28
- Fail: 2
- Total: 30

The 6 tests for bug 001 pass.
The 2 failing tests are in `tests/orders.test.js`. They test the discount logic in `orderTotal`. That defect is not part of bug 001.

## Test Files

- `tests/bug-001.test.js` (new file, 6 tests)

## FIRST Check

F: PASS - Each bug 001 test runs in under 1 ms. No test uses a delay or a network call.
I: PASS - Each test builds its own array with `makeOrders`. No test reads data from another test.
R: PASS - The tests use no time, no random values, no files and no working directory.
S: PASS - Each test uses `assert.deepEqual` or `assert.equal` from `node:assert/strict`.
T: PASS - The tests target `listOrders` in `src/orders.js`, the function that the fix changed. The tests check page 1, page 2, the last partial page, a page size of 1, full coverage across pages, and an empty list. The fail-before-fix result is not run. It is expected from the code: the old `+1` offset returns `[2, 3]` for page 1 of five items with page size 2.

## Failures

```
not ok 13 - orderTotal applies one 10 percent discount to 100.00
  location: tests/orders.test.js:34:1
  error: Expected values to be strictly equal: 81 !== 90

not ok 14 - orderTotal applies one 25 percent discount to several lines
  location: tests/orders.test.js:39:1
  error: Expected values to be strictly equal: 67.5 !== 90
```

These failures are not caused by bug 001. They belong to the discount defect in `orderTotal`. The test files for them were not changed.
