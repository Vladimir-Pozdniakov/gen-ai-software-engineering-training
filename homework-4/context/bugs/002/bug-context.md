# Bug 002: Order total is too low when a discount applies

## Observed behavior
An order of 100.00 with a 10 percent discount shows a total of 81.00.
An order of 120.00 with a 25 percent discount shows a total of 67.50.
Orders without a discount show the correct total.

## Expected behavior
The total is the sum of the line prices minus one discount.
The order of 100.00 with 10 percent discount shows 90.00. The order of 120.00 with 25 percent discount shows 90.00.

## Steps to reproduce
1. Run `PORT=3000 npm start`.
2. Send `GET /orders/2` with the header `x-api-key`.
3. Read the `total` field in the response.
4. Compare it with 100.00 minus 10 percent.

## Impact
The shop charges too little for every discounted order.
