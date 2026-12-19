# Fix Summary: Bug 002

## Changes Made

### Change 1: Remove the first discount from the line sum
- File: `src/orders.js`
- Location: `orderTotal`, line 26
- Before:
```js
  const subtotal = order.lines.reduce((sum, line) => sum + line.price * line.qty * (1 - discountRate), 0);
```
- After:
```js
  const subtotal = order.lines.reduce((sum, line) => sum + line.price * line.qty, 0);
```
- Test result: `npm test` ran 30 tests. 30 passed. 0 failed.

## Changed Files

src/orders.js

## Overall Status

Result: PASS

The change matches the plan, and all 30 tests pass, including the two `orderTotal` discount tests.

## Manual Verification

1. Run `npm test`. Check that all tests pass.
2. Start the server with `npm start`.
3. Request order 2 with `GET /orders/2`. Check that the total is 90.00 (before the fix: 81.00).
4. Request order 3. Check that the total is 90.00.
5. Request order 5. Check that the total is 104.00.
6. Request an order with `discountPercent: 0`. Check that its total did not change.

## References

- `context/bugs/002/implementation-plan.md`
- `src/orders.js`
