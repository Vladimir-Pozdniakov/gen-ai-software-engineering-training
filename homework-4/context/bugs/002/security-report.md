# Security Report: Bug 002

## Summary

| Severity | Findings |
|----------|----------|
| CRITICAL | 0 |
| HIGH     | 0 |
| MEDIUM   | 0 |
| LOW      | 2 |
| INFO     | 2 |

Files reviewed:

- `src/orders.js`

The fix changes one line: `src/orders.js:26`. The line sum no longer applies the discount. The fix adds no security problem. The fix also does not remove the four problems below. These problems were in the file before the fix.

## Findings

### [LOW] orderTotal does not validate discountPercent, price and qty
- Location: `src/orders.js:25`
- Description: `orderTotal(order)` uses `order.discountPercent`, `line.price` and `line.qty` without a check. These are the results for incorrect values:
  - `discountPercent: 150` gives a negative total. For example, a subtotal of 100 gives a total of -50.
  - `discountPercent: -20` adds a surcharge. A subtotal of 100 gives a total of 120.
  - A missing `discountPercent` gives `NaN`. `JSON.stringify` sends `NaN` as `null` in the `GET /orders/:id` response.
  - A negative `price` or `qty` decreases the subtotal.

  Now the values come only from the seeded `ORDERS` array (`src/orders.js:3`). No request can change them. Thus, an attacker cannot use this problem now. The risk increases if a later change lets clients send orders or discounts.
- Remediation: Validate the values at the start of `orderTotal`. Accept only a finite `discountPercent` where `0 <= discountPercent <= 100`. Accept only a finite `price >= 0` and an integer `qty >= 1`. Throw an error for other values. Make the route send HTTP 400 or HTTP 500 for the error.

### [LOW] listOrders does not validate page and pageSize
- Location: `src/orders.js:19`
- Description: `listOrders(orders, page, pageSize)` uses `page` and `pageSize` without a check. The values come from the query string of `GET /orders`. `Array.prototype.slice` counts negative indexes from the end of the array. These are the results:
  - `page=-1&pageSize=2` gives `start = -4` and returns orders 2 and 3, not an empty page.
  - `page=1.5&pageSize=2` gives `start = 1` and returns a page that does not align with the other pages.
  - A very large `pageSize` returns all orders in one response. The function has no upper limit.

  The security report for bug 001 also records this problem. The bug 002 fix does not change it.
- Remediation: Validate the two values before you calculate `start` (`src/orders.js:20`). Accept only integers where `page >= 1` and `1 <= pageSize <= MAX_PAGE_SIZE` (for example, 100). Throw an error for other values. Make the route send HTTP 400 for invalid values.

### [INFO] orderTotal uses floating-point numbers for money
- Location: `src/orders.js:26`
- Description: `orderTotal` calculates money with JavaScript floating-point numbers. Then it rounds with `Math.round(total * 100) / 100` (`src/orders.js:28`). Floating-point numbers cannot show all decimal values exactly. Thus, some half-cent values round down when they must round up. For example, `Math.round(1.005 * 100) / 100` gives `1`, not `1.01`. The seeded orders give correct totals. This is a correctness risk, not a vulnerability now.
- Remediation: Keep prices in integer cents. Calculate the subtotal and the discount in cents. Use one documented rounding rule. Convert to a decimal value only when you send the response.

### [INFO] getOrders and getOrder return the internal mutable data
- Location: `src/orders.js:12`
- Description: `getOrders()` returns the module-level `ORDERS` array. `getOrder(id)` (`src/orders.js:16`) returns an object from that array. A caller can change the array, an order or its `discountPercent`. The change then has an effect on all later requests and on `orderTotal`. No current caller changes the data, so this is not a vulnerability now.
- Remediation: Return a copy, for example `structuredClone(ORDERS)`. As an alternative, freeze the data with `Object.freeze` at load time.

## Categories Checked

| Category | Result |
|----------|--------|
| Injection | No finding. The file has no database query, shell command, `eval`, dynamic `import` or file path. |
| Hardcoded secrets | No finding. The file contains only sample order data. It has no key, token or password. |
| Insecure comparisons | No finding. `getOrder` uses strict equality (`===`) on a numeric id. The file compares no secret values. |
| Missing input validation | 2 findings (LOW): `orderTotal` does not validate its order values. `listOrders` does not validate `page` and `pageSize`. |
| Unsafe dependencies | No finding. `src/orders.js` imports no module. `package.json` declares no dependencies. |
| XSS or CSRF | Not applicable. The module returns data and makes no HTML. The server sends `application/json`. |

## References

- `context/bugs/002/fix-summary.md`
- `context/bugs/002/implementation-plan.md`
- `context/bugs/001/security-report.md` (the same `listOrders` and mutable data findings)
- `src/orders.js`
- `src/server.js:31` and `src/server.js:40` (read for context only: the callers of `listOrders` and `orderTotal`)
- `package.json`
- MDN: `Array.prototype.slice()` with negative indexes
- OWASP Top 10 2021, A04 Insecure Design (input validation)
- CWE-20: Improper Input Validation
- CWE-1339: Insufficient Precision or Accuracy of a Real Number
