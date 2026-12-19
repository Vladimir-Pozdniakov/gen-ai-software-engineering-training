# Security Report: Bug 003

## Summary

| Severity | Findings |
|----------|----------|
| CRITICAL | 0 |
| HIGH     | 0 |
| MEDIUM   | 1 |
| LOW      | 1 |
| INFO     | 1 |

Files reviewed:

- `src/auth.js`

The fix removes the hardcoded key from `src/auth.js`. The code now reads the key from `ORDERS_API_KEY` at `src/auth.js:7`. The comparison at `src/auth.js:10` uses `timingSafeEqual` on two SHA-256 digests. The digests always have 32 bytes, so the comparison time does not show the key length or a matching prefix. The code fails closed when the variable is not set or is empty (`src/auth.js:8`). The code rejects a value that is not a string (`src/auth.js:9`).

The fix closes the two defects of bug 003. The findings below are residual risks.

## Findings

### [MEDIUM] The old API key is still in git history and is not rotated
- Location: `src/auth.js:7`
- Description: The old key (it starts with `sk-orders-`; this report does not repeat the full value) was at line 3 of `src/auth.js` in the committed version (`HEAD`, commit `73113d9`). The working tree change removes the key from the current file. The value stays in the git history and in all clones and forks of the repository. A person with read access to the repository can get the key. The key gives access to all protected routes of any deployment that still accepts it:
  - a deployment that still runs the old code;
  - a deployment where the operator sets `ORDERS_API_KEY` to the old value.
- Remediation:
  - Treat the old key as compromised.
  - Generate a new random key, for example `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
  - Set the new key in `ORDERS_API_KEY` for each deployment. Never use the old value again.
  - Deploy the fixed code to all environments.
  - If the repository is public, remove the value from history with `git filter-repo` and force-push. Rotation is still necessary, because existing clones keep the value.
  - Add a secret scanner, for example `gitleaks`, to a pre-commit hook or to CI.

### [LOW] The code accepts a weak value of ORDERS_API_KEY
- Location: `src/auth.js:8`
- Description: The check `if (!expectedKey) return false;` rejects only a missing or empty value. The code accepts a short or easy value, for example `a` or `test-key`. An attacker can guess a weak key with a small number of requests. `src/auth.js` does not limit the number of attempts. A strong random key makes a brute-force attack not practical.
- Remediation: Make the server check the key length at startup. Require a minimum length, for example 32 characters. Stop the server with a clear error when the key is too short. Tell operators in the documentation to generate the key with `crypto.randomBytes(32)`.

### [INFO] A missing ORDERS_API_KEY gives 401 for all requests and no log message
- Location: `src/auth.js:8`
- Description: When `ORDERS_API_KEY` is not set, `isAuthorized` returns `false` for each request. This fail-closed behavior is correct and safe. But the server writes no message about the cause. An operator sees only 401 responses. The operator can then try an unsafe workaround, for example a hardcoded key in the code again.
- Remediation: Check `ORDERS_API_KEY` one time when the server starts. Write a clear error message and stop the process when the value is missing. Do not write the key value to the log.

## Categories Checked

| Category | Result |
|----------|--------|
| Injection | No finding. `src/auth.js` has no query, shell command, `eval`, dynamic `import` or file path. The provided key goes only into `createHash().update()`. |
| Hardcoded secrets | Fixed in the current file. `src/auth.js` has no key, token or password now. 1 finding (MEDIUM): the old key is still in git history and is not rotated. |
| Insecure comparisons | No finding. `src/auth.js:10` uses `timingSafeEqual` on two 32-byte SHA-256 digests. The comparison does not show the key length or a matching prefix. The early returns at lines 8 and 9 depend only on the server configuration and the input type. They do not show data about the key. |
| Missing input validation | No finding for the provided key. Line 9 rejects `undefined`, `null`, numbers and arrays. The Node.js HTTP parser limits the header size (16 KB by default), so the hash work for each request has a limit. 1 finding (LOW): the code does not validate the strength of `ORDERS_API_KEY`. |
| Unsafe dependencies | No finding. `src/auth.js` imports only the built-in module `node:crypto`. `package.json` declares no dependencies. |
| XSS or CSRF | Not applicable. `src/auth.js` makes no HTML. The client sends the key in the `x-api-key` header, not in a cookie, so a browser does not send it automatically. |

Other note: `src/auth.js` has no limit on failed attempts. A rate limit belongs in the route layer (`src/server.js`). That file is not in the `Changed Files` list, so this report makes no finding for it.

## References

- `context/bugs/003/fix-summary.md`
- `context/bugs/003/implementation-plan.md`
- `src/auth.js`
- `src/server.js:26` (read for context only: the source of the `x-api-key` value)
- `package.json`
- Node.js documentation: `crypto.timingSafeEqual(a, b)` and `crypto.createHash(algorithm)`
- OWASP Top 10 2021, A02 Cryptographic Failures and A07 Identification and Authentication Failures
- OWASP Secrets Management Cheat Sheet
- CWE-798: Use of Hard-coded Credentials
- CWE-208: Observable Timing Discrepancy
- CWE-521: Weak Password Requirements
