# Verified Research: Bug 002

## Verification Summary

Result: PASS
Research Quality: VERIFIED

- Research file: `context/bugs/002/research/codebase-research.md`
- Bug report: `context/bugs/002/bug-context.md`
- All 3 references are correct.
- The root cause reference `src/orders.js:26` is correct. Its snippet shows the first discount. Line 27 shows the second discount.
- All other claims agree with the source.

## Verified Claims

### References

| # | Reference | Claimed snippet | Source line | Status |
|---|---|---|---|---|
| 1 | `src/orders.js:26` | `const subtotal = order.lines.reduce((sum, line) => sum + line.price * line.qty * (1 - discountRate), 0);` | Same text | Correct |
| 2 | `src/orders.js:27` | `const total = subtotal - subtotal * discountRate;` | Same text | Correct |
| 3 | `src/server.js:40` | `return send(res, 200, { ...order, total: orderTotal(order) });` | Same text | Correct |

### Other claims

1. **Root cause: `orderTotal` applies the discount two times.** Correct.
   - Line 26 multiplies each line by `(1 - discountRate)`. The value `subtotal` already has the discount.
   - Line 27 subtracts `subtotal * discountRate` from that value. This is the second discount.
2. **Example 100.00 with 10 percent gives 81.00.** Correct.
   - Order 2 at `src/orders.js:5` has one line of 100.0 and `discountPercent: 10`.
   - Line 26 gives 90.00. Line 27 gives 90.00 - 9.00 = 81.00.
3. **Example 120.00 with 25 percent gives 67.50.** Correct.
   - Order 3 at `src/orders.js:6` has 40.0 x 3 = 120.00 and `discountPercent: 25`.
   - Line 26 gives 90.00. Line 27 gives 90.00 - 22.50 = 67.50.
4. **The examples match the bug symptoms.** Correct. `bug-context.md` lines 4-5 give 81.00 and 67.50.
5. **Orders with `discountPercent: 0` are not affected.** Correct. Line 25 gives `discountRate` 0, so lines 26 and 27 do not change the sum.
6. **Route `GET /orders/:id` puts the result of `orderTotal` in `total` and does not change it.** Correct.
   - `src/server.js:36` matches `/^\/orders\/(\d+)$/`.
   - `src/server.js:40` sends `orderTotal(order)` as `total` without other calculation.
7. **`src/server.js` calls `orderTotal` and has no defect for this bug.** Correct. A grep for `orderTotal` in `src/` finds only `src/orders.js:24`, `src/server.js:4` and `src/server.js:40`.
8. **`src/server.js` line 4 (References section).** Correct. Line 4 imports `orderTotal` from `./orders.js`. This mention has no snippet, so it is not counted as a reference.

### Note

`src/orders.js` has an uncommitted change (the bug 001 fix at line 20). The change does not move lines 24-29. The references to lines 26 and 27 stay correct.

## Discrepancies Found

None found.

## Research Quality Assessment

- Level: 4, `VERIFIED`
- Correct references: 3 of 3
- Reference share: 100 percent
- Root cause check: correct. `src/orders.js:26` matches the source, and its snippet shows the per-line discount that line 27 applies again.
- Reason: All references match the source, and the root cause is correct and shows the defect.

## References

- `context/bugs/002/research/codebase-research.md`
- `context/bugs/002/bug-context.md`
- `src/orders.js` (lines 5, 6, 24-29)
- `src/server.js` (lines 4, 36, 40)
