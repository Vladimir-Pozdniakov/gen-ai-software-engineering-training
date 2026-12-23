# Bug 001: Order list skips the first order

## Observed behavior
A client requests page 1 with page size 2. The response holds orders 2 and 3.
Order 1 never appears on any page.

## Expected behavior
Page 1 holds orders 1 and 2. Page 2 holds orders 3 and 4.

## Steps to reproduce
1. Run `PORT=3000 npm start`.
2. Send `GET /orders?page=1&pageSize=2` with the header `x-api-key`.
3. Read the `id` of each order in the response.
4. See that order 1 is missing.

## Impact
Customers cannot see their oldest order in the list.
