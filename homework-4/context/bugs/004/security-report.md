# Security Report: Bug 004

## Summary

| Severity | Findings |
|----------|----------|
| CRITICAL | 0 |
| HIGH     | 0 |
| MEDIUM   | 2 |
| LOW      | 4 |
| INFO     | 2 |

Files reviewed:

- `src/export.js`
- `src/server.js`

The fix closes the path traversal of bug 004. `src/export.js:9-13` resolves the name against the absolute export folder. The code rejects each target that is not the folder or a path below it. The check uses `root + path.sep`, so a sibling folder such as `exports-evil` does not pass. The check also rejects an absolute name such as `/etc/x`, because `path.resolve` returns that absolute path. `src/server.js:56-59` changes the `invalid export name` error into a `400` response.

The findings below are residual risks in the two changed files. The two MEDIUM findings let an authenticated client stop the server with one request.

## Findings

### [MEDIUM] A file system error in POST /export stops the server
- Location: `src/server.js:60`
- Description: The route catches only the `invalid export name` error. It throws all other errors again (`throw err;`). The request handler is an `async` function, so the error becomes an unhandled promise rejection. `package.json` requires Node.js 22. In Node.js 15 and later, an unhandled rejection stops the process. An authenticated client can cause a file system error with one request:
  - `{"name":"."}`: the check at `src/export.js:11` accepts `target === root`. Then `fs.writeFileSync` at `src/export.js:15` tries to write to the export folder and fails with `EISDIR`.
  - `{"name":"a\u0000b"}`: `fs.mkdirSync` and `fs.writeFileSync` fail with `ERR_INVALID_ARG_VALUE` for a null byte.
  - A name longer than the file system limit: the write fails with `ENAMETOOLONG`.
  - `{"name":"sub/a.json"}`, then `{"name":"sub"}`: the second write fails with `EISDIR`.
  - `{"name":"a.json"}`, then `{"name":"a.json/b.json"}`: `fs.mkdirSync` fails with `EEXIST` or `ENOTDIR`.

  The server then stops for all clients. This is a denial of service.
- Remediation:
  - Reject `target === root` in `src/export.js:11`. A file name must never resolve to the folder itself.
  - Reject a name that contains a null byte or a control character before the path operations.
  - In `src/server.js`, catch all other errors of `exportOrders`. Answer `500` with a generic message, for example `{"error":"export failed"}`. Do not send the error text to the client.
  - Add one `try/catch` around the full request handler in `createServer`. Answer `500` there, so that no route error can stop the process.

### [MEDIUM] A JSON body of `null` stops the server
- Location: `src/server.js:50`
- Description: `JSON.parse` at `src/server.js:46` accepts the body `null` and returns `null`. The parse does not fail, so the `invalid json` branch does not run. The expression `payload.name` at line 50 then throws a `TypeError`. The error is outside each `try` block. It becomes an unhandled promise rejection and stops the process on Node.js 22. An authenticated client can stop the server with this one request: `curl -X POST localhost:3000/export -H 'x-api-key: <key>' -d 'null'`.
- Remediation:
  - After the parse, check that `payload` is a plain object: `payload !== null && typeof payload === 'object' && !Array.isArray(payload)`.
  - Answer `400` with `{"error":"invalid json"}` when the check fails.
  - Add the top-level `try/catch` of the previous finding as a second safety layer.

### [LOW] The response shows the absolute server path of the export file
- Location: `src/server.js:62`
- Description: The route sends `{ file }`. `exportOrders` returns the absolute path at `src/export.js:16`, for example `/Users/<user>/.../exports/ok.json`. The value shows the user name of the server account and the folder layout. An attacker can use this data to plan other attacks.
- Remediation: Return only the file name relative to the export folder, for example `path.relative(root, target)`. Alternatively, return an export identifier.

### [LOW] The export name has no allowlist, and an export can overwrite another export
- Location: `src/export.js:14`
- Description: The containment check limits the target to the export folder. Inside that folder, the code accepts each name:
  - A name can contain subfolders. `fs.mkdirSync(..., { recursive: true })` at line 14 creates each level, so a client can create a deep folder tree.
  - A name can have each extension, or none, for example `.htaccess` or `run.sh`.
  - `fs.writeFileSync` at line 15 replaces an existing file. One client can overwrite the export of another client.

  The risk is low because the folder is not served and the content is always order JSON. But the folder can contain unexpected files, and a client can lose data.
- Remediation:
  - Accept only a plain file name with an allowlist, for example `/^[A-Za-z0-9_-]{1,64}\.json$/`. Reject each name that does not match with `400`.
  - With this allowlist, the code does not need the `fs.mkdirSync(path.dirname(target))` call at line 14.
  - Use the flag `{ flag: 'wx' }` in `fs.writeFileSync` to refuse an overwrite. Answer `409` when the file exists.

### [LOW] The request body has no size limit
- Location: `src/server.js:16`
- Description: `readBody` adds each chunk to the string `data`. It has no maximum size. An authenticated client can send a very large body to `POST /export`. The process then keeps the full body in memory and can stop with an out-of-memory error.
- Remediation: Set a maximum body size, for example 16 KB. Count the bytes in the `data` handler. When the count is more than the limit, stop reading, destroy the request and answer `413`.

### [LOW] GET /orders does not validate `page` and `pageSize`
- Location: `src/server.js:31`
- Description: Lines 31 and 32 change the query values with `Number(...)` and send them to `listOrders` with no check. A value such as `abc`, `-1`, `1.5`, `0` or `1e9` goes to `listOrders`. The route also sends these values back in the response. The `context/bugs/001/security-report.md` report has the same finding. The fix of bug 004 did not change these lines, but the file is in the `Changed Files` list.
- Remediation: Accept only integers with `Number.isInteger`. Require `page >= 1` and `1 <= pageSize <= 100`. Answer `400` for all other values.

### [INFO] The containment check compares strings and does not resolve symbolic links
- Location: `src/export.js:11`
- Description: The check compares resolved path strings. It does not follow a symbolic link. If a link inside the export folder points to a folder outside, a name through that link passes the check. The write then goes outside the folder. No API route can create a link, so a client cannot use this now. An operator or another process can create such a link.
- Remediation: Get the real path of the export folder with `fs.realpathSync(root)`. Make sure that the export folder contains no symbolic links. With the allowlist of the LOW finding above, a name cannot contain a folder, so this risk goes away.

### [INFO] The route finds the validation error by its message text
- Location: `src/server.js:57`
- Description: The route compares `err.message === 'invalid export name'`. The two files must keep the same text. If a developer changes the text in `src/export.js:12`, the comparison fails. The route then throws the validation error again, and the first MEDIUM finding applies. A traversal name then stops the server and does not get a `400` response.
- Remediation: Throw a specific error type from `src/export.js`, for example a class `InvalidExportNameError`, or set `err.code = 'EINVALIDNAME'`. Check the type or the code in `src/server.js`.

## Categories Checked

| Category | Result |
|----------|--------|
| Injection | Path traversal fixed. `src/export.js:9-13` keeps the target inside the export folder. The check rejects `../outside.json`, `a/../../x`, absolute names and sibling folders such as `exports-evil`. No SQL, shell command, `eval` or dynamic `import` in the two files. 1 finding (INFO): the check does not resolve symbolic links. |
| Hardcoded secrets | No finding. The two files contain no key, token or password. `src/server.js:26` gets the key from the `x-api-key` header and sends it to `isAuthorized`. |
| Insecure comparisons | No security comparison problem. The containment check uses `root + path.sep`, so a shared prefix does not pass. 1 finding (INFO): the route matches the error by its message text. |
| Missing input validation | 5 findings. MEDIUM: a file system error stops the server. MEDIUM: a `null` JSON body stops the server. LOW: no allowlist for the export name, and no overwrite protection. LOW: no size limit for the request body. LOW: no validation of `page` and `pageSize`. |
| Unsafe dependencies | No finding. The two files import only the built-in modules `node:fs`, `node:path`, `node:http` and `node:url`, and local modules. `package.json` declares no dependencies. |
| XSS or CSRF | Not applicable. All responses use `content-type: application/json` and contain no HTML. The client sends the key in the `x-api-key` header, not in a cookie. A browser does not send this header automatically, and a cross-origin request with this header needs a CORS preflight. The server sends no CORS headers. |
| Information disclosure (extra check) | 1 finding (LOW): the response shows the absolute server path of the export file. |

## References

- `context/bugs/004/fix-summary.md`
- `context/bugs/004/implementation-plan.md`
- `context/bugs/001/security-report.md` (same finding for `page` and `pageSize`)
- `src/export.js`
- `src/server.js`
- `package.json` (`engines.node >= 22`, no dependencies)
- Node.js documentation: `path.resolve`, `fs.writeFileSync` (flag `wx`), `fs.realpathSync`, and the `--unhandled-rejections` default (`throw` since Node.js 15)
- OWASP Top 10 2021, A01 Broken Access Control and A04 Insecure Design
- OWASP Path Traversal and OWASP File Upload Cheat Sheet (file name allowlist)
- CWE-22: Improper Limitation of a Pathname to a Restricted Directory
- CWE-59: Improper Link Resolution Before File Access
- CWE-248: Uncaught Exception
- CWE-400: Uncontrolled Resource Consumption
- CWE-209: Generation of Error Message Containing Sensitive Information
- CWE-200: Exposure of Sensitive Information to an Unauthorized Actor
