# Verified Research: Bug 001

## Verification Summary

Result: PASS
Research Quality: VERIFIED

- Bug: the order list skips the first order.
- Research file: `context/bugs/001/research/codebase-research.md`.
- References checked: 3 of 3.
- Correct references: 3.
- Root cause reference: `src/orders.js:20`. This reference is correct and its snippet shows the defect.

## Verified Claims

### Reference list

| # | Reference | Snippet in research | Source text on the line | Status |
|---|---|---|---|---|
| 1 | `src/orders.js:20` | `const start = (page - 1) * pageSize + 1;` | `const start = (page - 1) * pageSize + 1;` | Correct |
| 2 | `src/orders.js:21` | `return orders.slice(start, start + pageSize);` | `return orders.slice(start, start + pageSize);` | Correct |
| 3 | `src/server.js:33` | `return send(res, 200, { page, pageSize, orders: listOrders(getOrders(), page, pageSize) });` | `return send(res, 200, { page, pageSize, orders: listOrders(getOrders(), page, pageSize) });` | Correct |

The Root Cause section names `src/orders.js:20` without a snippet. Finding 1 gives the snippet for the same line. This document counts it as reference 1.

The References section of the research lists files without line numbers. These items are not `file:line` references, so this document does not count them.

### Claim checks

1. **Root cause (Finding 1).** The start index is `(page - 1) * pageSize + 1`. Array indexes start at 0, so the `+ 1` skips index 0. Status: confirmed in `src/orders.js:20`.
2. **Symptom match (Finding 2).** For `page = 1` and `pageSize = 2`, `start` is 1. The call is `orders.slice(1, 3)`. It returns the elements at index 1 and 2, which are orders 2 and 3 (`src/orders.js:5-6`). Status: confirmed. This agrees with the observed behavior in `context/bugs/001/bug-context.md:4`.
3. **Later pages start one element late (Finding 1).** For `page = 2`, `start` is 3 and the call is `orders.slice(3, 5)`. It returns orders 4 and 5. The expected result is orders 3 and 4 (`bug-context.md:8`). Status: confirmed.
4. **Order 1 never appears (Summary).** The smallest start index is 1 for page 1. No page can include index 0. Status: confirmed.
5. **Line 21 is correct when `start` is correct (Finding 2).** With `start = (page - 1) * pageSize`, `slice(start, start + pageSize)` returns one full page. Status: confirmed.
6. **The route does not cause the defect (Finding 3).** `src/server.js:31-32` convert the query values with `Number(...)` and set the defaults 1 and 2. `src/server.js:33` passes `page` and `pageSize` to `listOrders` with no other change. Status: confirmed.

## Discrepancies Found

None found.

## Research Quality Assessment

- Level: 4, `VERIFIED`.
- Correct references: 3. All references: 3.
- Reference share: 100 percent.
- Root cause check: correct. The snippet at `src/orders.js:20` equals the source and shows the extra `+ 1`.
- Reason: all references match the source, and the root cause reference shows the defect.

Notes (these do not change the level):

- The research lists `src/server.js` as an affected file. Finding 3 states that the route does not cause the defect. A fix in `src/orders.js:20` alone corrects the bug.
- The route does not validate `page` or `pageSize`. Values such as `0`, negative numbers or non-numeric text go to `listOrders`. This is a separate issue and is not part of bug 001.

## References

- `context/bugs/001/research/codebase-research.md`
- `context/bugs/001/bug-context.md:4`
- `context/bugs/001/bug-context.md:8`
- `src/orders.js:5-6`
- `src/orders.js:20`
- `src/orders.js:21`
- `src/server.js:31-33`
