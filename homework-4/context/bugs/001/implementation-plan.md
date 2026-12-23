# Implementation Plan: Bug 001

## Goal

Remove the extra `+ 1` from the start index in `listOrders`, so the order list includes the first order.

## Changes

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

## Test Command

```
npm test
```

## Notes

- Research quality is `VERIFIED`. The root cause reference `src/orders.js:20` is correct.
- Change only `src/orders.js`. The route in `src/server.js` does not cause the defect.
- Result after the fix: page 1 with page size 2 returns orders 1 and 2. Page 2 returns orders 3 and 4.
- The route does not validate `page` or `pageSize`. This is a separate issue. Do not fix it in this change.
- Check that no existing test expects the old, wrong result. Update such a test only if it encodes the defect.
