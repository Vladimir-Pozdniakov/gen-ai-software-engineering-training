# Codebase Research: Bug 001

## Summary

The function `listOrders` adds 1 to the start index of the page slice. Array indexes start at 0, so the first order is always skipped.

## Root Cause

The start index is `(page - 1) * pageSize + 1`. It must be `(page - 1) * pageSize`. See `src/orders.js:20`.

## Affected Files

- `src/orders.js`
- `src/server.js`

## Findings

### Finding 1: Start index has an extra offset of 1
- Reference: `src/orders.js:20`
- Snippet:
```js
  const start = (page - 1) * pageSize + 1;
```
- Claim: Array indexes start at 0. For page 1, the start index is 1 instead of 0. The slice skips the element at index 0 (order 1). Each later page also starts one element late.

### Finding 2: The slice uses the shifted start index
- Reference: `src/orders.js:21`
- Snippet:
```js
  return orders.slice(start, start + pageSize);
```
- Claim: This line uses `start` from line 20 for both bounds. With page 1 and page size 2, it returns `slice(1, 3)`, which holds orders 2 and 3. This matches the symptom. This line is correct only when `start` is correct.

### Finding 3: The route passes page values to `listOrders` without change
- Reference: `src/server.js:33`
- Snippet:
```js
      return send(res, 200, { page, pageSize, orders: listOrders(getOrders(), page, pageSize) });
```
- Claim: The route sends the page and page size to `listOrders` unchanged. The route does not cause the defect. The defect is in `listOrders`.

## References

- `context/bugs/001/bug-context.md`
- `src/orders.js`
- `src/server.js`
