# Security Report: Bug 001

## Summary

| Severity | Findings |
|----------|----------|
| CRITICAL | 0 |
| HIGH     | 0 |
| MEDIUM   | 0 |
| LOW      | 1 |
| INFO     | 1 |

Files reviewed:

- `src/orders.js`

The fix changes one line: `src/orders.js:20`. The new start index does not add a security problem. The fix also does not remove the two problems below. These problems were in the file before the fix.

## Findings

### [LOW] listOrders does not validate page and pageSize
- Location: `src/orders.js:19`
- Description: `listOrders(orders, page, pageSize)` uses `page` and `pageSize` without a check. The values come from the query string of `GET /orders`. `Array.prototype.slice` counts negative indexes from the end of the array. These are the results:
  - `page=-1&pageSize=2` gives `start = -4` and returns orders 2 and 3, not an empty page.
  - `page=1.5&pageSize=2` gives `start = 1` and returns a page that does not align with the other pages.
  - A very large `pageSize`, for example `1000000000`, returns all orders in one response. The function has no upper limit.
  
  All requests must pass the API key check first. Thus, a caller gets no data that the caller cannot already get. The risk is incorrect results and large responses when the data set grows.
- Remediation: Validate the two values before you calculate `start` (`src/orders.js:20`). Accept only integers where `page >= 1` and `1 <= pageSize <= MAX_PAGE_SIZE` (for example, 100). Throw an error or return an empty page for other values. Make the route send HTTP 400 for invalid values.

### [INFO] getOrders and getOrder return the internal mutable data
- Location: `src/orders.js:12`
- Description: `getOrders()` returns the module-level `ORDERS` array. `getOrder(id)` (`src/orders.js:16`) returns an object from that array. A caller can change the array or an order object. The change then has an effect on all later requests. No current caller changes the data, so this is not a vulnerability now.
- Remediation: Return a copy, for example `structuredClone(ORDERS)`, or freeze the data with `Object.freeze` at load time.

## Categories Checked

| Category | Result |
|----------|--------|
| Injection | No finding. The file has no database query, shell command, `eval`, dynamic `import` or file path. |
| Hardcoded secrets | No finding. The file contains only sample order data. It has no key, token or password. |
| Insecure comparisons | No finding. `getOrder` uses strict equality (`===`) on a numeric id. The file compares no secret values. |
| Missing input validation | 1 finding (LOW): `listOrders` does not validate `page` and `pageSize`. |
| Unsafe dependencies | No finding. `src/orders.js` imports no module. `package.json` declares no dependencies. |
| XSS or CSRF | Not applicable. The module returns data and makes no HTML. The server sends `application/json`. |

Other note: `orderTotal` (`src/orders.js:24`) applies the discount two times. This is a calculation defect, not a security defect. A different bug tracks it. This report does not count it as a finding.

## References

- `context/bugs/001/fix-summary.md`
- `context/bugs/001/implementation-plan.md`
- `src/orders.js`
- `src/server.js:31` (read for context only: the source of `page` and `pageSize`)
- `package.json`
- MDN: `Array.prototype.slice()` with negative indexes
- OWASP Top 10 2021, A03 Injection and A04 Insecure Design (input validation)
- CWE-20: Improper Input Validation
