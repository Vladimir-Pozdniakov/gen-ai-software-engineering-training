# Implementation Plan: Bug 003

## Goal

Remove the hardcoded API key from `src/auth.js`, read it from the environment variable `ORDERS_API_KEY`, and compare keys in constant time.

## Changes

### Change 1: Read the key from the environment and compare in constant time
- File: `src/auth.js`
- Location: module top and `isAuthorized`, lines 1-8
- Before:
```js
// API key check for protected routes.

const API_KEY = 'sk-orders-7f3a91c2d4e8';

export function isAuthorized(providedKey) {
  if (typeof providedKey !== 'string') return false;
  return providedKey === API_KEY;
}
```
- After:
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

## Test Command

```
npm test
```

## Notes

- The change is in `src/auth.js` only. `src/server.js:26` calls `isAuthorized` and needs no change.
- Behavior change: if `ORDERS_API_KEY` is not set, every request gets 401. The code fails closed. The operator must set the variable before the server starts.
- The code reads the variable at each call. This lets a test set the variable before the call.
- The SHA-256 digests have equal length. `timingSafeEqual` needs buffers of equal length, so the key length does not leak.
- The research found no other use of the old key in `src/` or `tests/`. No existing test needs an update.
- The old key value is in git history. The operator must rotate it. A code change cannot do this.
