## Summary

The function `orderTotal` applies the discount two times. It applies the discount to each line and then applies it again to the subtotal.

## Root Cause

The discount is applied in each line price at `src/orders.js:26`. Line 27 then applies the discount a second time.

## Affected Files

- `src/orders.js`
- `src/server.js` (calls `orderTotal`, no defect in this file)

## Findings

### Finding 1: Discount applied to each line
- Reference: `src/orders.js:26`
- Snippet:
```js
  const subtotal = order.lines.reduce((sum, line) => sum + line.price * line.qty * (1 - discountRate), 0);
```
- Claim: The reduce multiplies each line by `(1 - discountRate)`. The value named `subtotal` is already discounted.

### Finding 2: Discount applied again to the subtotal
- Reference: `src/orders.js:27`
- Snippet:
```js
  const total = subtotal - subtotal * discountRate;
```
- Claim: This line subtracts the discount from a value that already has the discount. For 100.00 with 10 percent, line 26 gives 90.00 and line 27 gives 81.00. For 120.00 with 25 percent, the result is 67.50. This matches the bug symptoms.

### Finding 3: The route returns the faulty total
- Reference: `src/server.js:40`
- Snippet:
```js
      return send(res, 200, { ...order, total: orderTotal(order) });
```
- Claim: The route `GET /orders/:id` puts the result of `orderTotal` in the `total` field. The route does not change the value. Orders with `discountPercent: 0` are not affected, because the discount rate is 0.

## References

- `context/bugs/002/bug-context.md`
- `src/orders.js`
- `src/server.js` (only the grep match at line 40 and line 4)
