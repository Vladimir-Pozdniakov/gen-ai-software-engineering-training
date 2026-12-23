# Fix Summary: Bug 001

## Changes Made

### Change 1: Correct the start index in listOrders
- File: `src/orders.js`
- Location: `listOrders`, line 20
- Before:
```js
  const start = (page - 1) * pageSize + 1;
```
- After:
```js
  const start = (page - 1) * pageSize;
```
- Test command: `npm test`
- Test result: The tests of bug 001 pass.
  - `listOrders returns an empty page past the end`: ok
  - `listOrders keeps the order of ids`: ok
  - `listOrders page 1 starts with the first order`: ok
  - `listOrders page 2 follows page 1`: ok
- Other failing tests (24 tests, 22 pass, 2 fail). They belong to another bug (discount logic in `orderTotal`):
  - `orderTotal applies one 10 percent discount to 100.00` (expected 90, actual 81)
  - `orderTotal applies one 25 percent discount to several lines` (expected 90, actual 67.5)

## Changed Files

- `src/orders.js`

## Overall Status

Result: PASS

The change matches the plan, and all tests related to bug 001 pass. The two failing tests relate to the discount defect of a different bug.

## Manual Verification

1. Start the server with `npm start`.
2. Send `GET /orders?page=1&pageSize=2`.
3. Check that the response contains orders 1 and 2.
4. Send `GET /orders?page=2&pageSize=2`.
5. Check that the response contains orders 3 and 4.

## References

- `context/bugs/001/implementation-plan.md`
- `src/orders.js`
