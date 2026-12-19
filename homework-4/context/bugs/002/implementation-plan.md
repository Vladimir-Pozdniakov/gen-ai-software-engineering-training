# Implementation Plan: Bug 002

## Goal

Make `orderTotal` apply the discount one time, so a 100.00 order with 10 percent discount gives 90.00.

## Changes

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

Line 27 (`const total = subtotal - subtotal * discountRate;`) stays unchanged. It applies the discount one time.

## Test Command

```
npm test
```

## Notes

- Expected totals after the fix:
  - Order 2: 90.00 (before: 81.00)
  - Order 3: 90.00 (before: 67.50)
  - Order 5: 104.00 (before: 83.20)
- Orders with `discountPercent: 0` stay unchanged.
- The research quality is `VERIFIED`. The line numbers are correct with the uncommitted bug 001 change in `src/orders.js`.
- Change only `src/orders.js`. The route in `src/server.js:40` needs no change.
