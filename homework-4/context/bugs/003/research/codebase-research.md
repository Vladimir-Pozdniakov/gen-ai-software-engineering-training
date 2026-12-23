# Codebase Research: Bug 003

## Summary

The API key is a string literal in `src/auth.js`. The key check uses `===`, which stops at the first different character and leaks timing.

## Root Cause

The code stores the credential in source code and compares it with `===`: `src/auth.js:3`.

## Affected Files

- `src/auth.js`
- `src/server.js`

## Findings

### Finding 1: Hardcoded credential
- Reference: `src/auth.js:3`
- Snippet:
```js
const API_KEY = 'sk-orders-7f3a91c2d4e8';
```
- Claim: The key is a literal in the repository. A secret scan finds it. Every installation uses the same key. An operator cannot change it without a code change. Nothing reads the environment.

### Finding 2: Non-constant-time comparison
- Reference: `src/auth.js:7`
- Snippet:
```js
  return providedKey === API_KEY;
```
- Claim: The `===` operator stops at the first different character. A wrong key with more correct leading characters takes more time. An attacker can guess the key from this timing.

### Finding 3: Server uses the check for every request
- Reference: `src/server.js:26`
- Snippet:
```js
    if (!isAuthorized(req.headers['x-api-key'])) {
```
- Claim: The server passes the header to `isAuthorized` for each request. A defect in `isAuthorized` affects all routes. The server already returns 401 for a false result, so the 401 behavior is correct.

## References

- `context/bugs/003/bug-context.md`
- `src/auth.js`
- `src/server.js`
