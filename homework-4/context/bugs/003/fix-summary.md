## Changes Made

### Change 1: Read the key from the environment and compare in constant time
- File: `src/auth.js`
- Location: module top and `isAuthorized`, lines 1-8
- Code before:
```js
// API key check for protected routes.

const API_KEY = 'sk-orders-7f3a91c2d4e8';

export function isAuthorized(providedKey) {
  if (typeof providedKey !== 'string') return false;
  return providedKey === API_KEY;
}
```
- Code after:
```js
// API key check for protected routes.
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value) => createHash('sha256').update(value).digest();

export function isAuthorized(providedKey) {
  const expectedKey = process.env.ORDERS_API_KEY;
  if (!expectedKey) return false;
  if (typeof providedKey !== 'string') return false;
  return timingSafeEqual(digest(providedKey), digest(expectedKey));
}
```
- Test result: `npm test` ran 36 tests. 36 passed. 0 failed.

## Changed Files

- src/auth.js

## Overall Status

Result: PASS

The change matches the plan, and all 36 tests pass.

## Manual Verification

1. Run `grep -rn "sk-orders" src/`. Confirm that it finds no match.
2. Start the server without `ORDERS_API_KEY`. Send a request with any key. Confirm that the response is 401.
3. Start the server with `ORDERS_API_KEY=test-key`. Send a request with the header value `test-key`. Confirm that the request is authorized.
4. Send a request with a wrong key. Confirm that the response is 401.
5. Rotate the old key. It is still in git history.

## References

- context/bugs/003/implementation-plan.md
- src/auth.js
