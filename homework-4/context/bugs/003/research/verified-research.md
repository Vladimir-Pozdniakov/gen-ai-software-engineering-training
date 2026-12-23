# Verified Research: Bug 003

## Verification Summary

Result: PASS
Research Quality: VERIFIED

The research file has 3 references. All 3 references are correct. The root cause reference `src/auth.js:3` is correct, and its snippet shows the hardcoded credential. The research also names the `===` comparison as part of the root cause. Finding 2 gives the correct line for that comparison (`src/auth.js:7`). Two small text discrepancies exist. They do not change any reference result.

## Verified Claims

### Reference list

| # | Reference | Research section | Snippet in research | Text in source | Result |
|---|---|---|---|---|---|
| 1 | `src/auth.js:3` | Finding 1 (also named in Root Cause) | `const API_KEY = 'sk-orders-7f3a91c2d4e8';` | `const API_KEY = 'sk-orders-7f3a91c2d4e8';` | Correct |
| 2 | `src/auth.js:7` | Finding 2 | `return providedKey === API_KEY;` | `return providedKey === API_KEY;` | Correct |
| 3 | `src/server.js:26` | Finding 3 | `if (!isAuthorized(req.headers['x-api-key'])) {` | `if (!isAuthorized(req.headers['x-api-key'])) {` | Correct |

The Root Cause section names `src/auth.js:3` without a snippet. It uses the same reference as Finding 1, so this report counts it one time. The References section of the research names files without line numbers. These entries are not `file:line` references.

### Root cause check

- Reference: `src/auth.js:3`.
- The file exists. Line 3 exists. The snippet is equal to the source text.
- The snippet shows the defect: the API key is a string literal in source code.
- Result: correct.

### Other claims

1. **Summary: the API key is a string literal in `src/auth.js`.** Verified. `src/auth.js:3` assigns the literal `'sk-orders-7f3a91c2d4e8'` to `API_KEY`.
2. **Finding 1: every installation uses the same key, and an operator cannot change it without a code change.** Verified. `API_KEY` is a module constant. No code in `src/auth.js` sets it from another source.
3. **Finding 1: nothing reads the environment.** Verified for the API key. `src/auth.js` does not read `process.env`. See Discrepancy 2 for the wording.
4. **Finding 1: a secret scan finds the key.** Consistent with `context/bugs/003/bug-context.md:4`. The value has an `sk-` prefix in a source file. This report did not run a secret scan.
5. **Finding 2: `===` stops at the first different character, and the time leaks how many leading characters are correct.** Consistent with the observed behavior in `context/bugs/003/bug-context.md:6`. The source uses a plain `===` and no constant-time compare (`src/auth.js:7`). The source cannot show runtime timing, so this report accepts the claim on the bug context.
6. **Finding 3: the server passes the header to `isAuthorized` for each request.** Verified. `src/server.js:26` runs before all route checks (`src/server.js:30`, `src/server.js:37`, `src/server.js:43`) and before the 404 fallback (`src/server.js:57`). So the check applies to every route.
7. **Finding 3: the server returns 401 for a false result.** Verified. `src/server.js:27` is `return send(res, 401, { error: 'unauthorized' });`. This agrees with the expected behavior in `context/bugs/003/bug-context.md:12`.
8. **Affected files: `src/auth.js` and `src/server.js`.** Verified. `isAuthorized` is defined in `src/auth.js:5`. Its only caller is `src/server.js:26`, with the import at `src/server.js:5`. No other file in `src/` or `tests/` uses `API_KEY` or the key value.
9. **References: `context/bugs/003/bug-context.md`.** Verified. The file exists.

## Discrepancies Found

1. **Root cause line for the comparison.**
   - Claimed: "The code stores the credential in source code and compares it with `===`: `src/auth.js:3`."
   - Real: line 3 holds only the credential. The `===` comparison is at `src/auth.js:7`.
   - Effect: none on the score. The line 3 reference is correct and shows the credential defect. Finding 2 gives the correct line for the comparison.
2. **Scope of "Nothing reads the environment".**
   - Claimed: "Nothing reads the environment." (Finding 1)
   - Real: no code reads the API key from the environment. Other code reads other environment values: `src/server.js:62` reads `process.env.PORT`, and `src/export.js:5` reads `process.env.EXPORT_DIR`.
   - Effect: none on the score. The claim is correct for the API key.

## Research Quality Assessment

- Level: 4, `VERIFIED`.
- Correct references: 3 of 3.
- Reference share: 100 percent.
- Root cause check: correct. `src/auth.js:3` matches the source, and its snippet shows the hardcoded credential.
- Reason: all references match the source, and the root cause reference shows the defect. The two discrepancies are wording issues only.

## References

- `context/bugs/003/research/codebase-research.md`
- `context/bugs/003/bug-context.md`
- `src/auth.js:3`
- `src/auth.js:5`
- `src/auth.js:7`
- `src/server.js:5`
- `src/server.js:26`
- `src/server.js:27`
- `src/server.js:62`
- `src/export.js:5`
- `skills/research-quality-measurement.md`
