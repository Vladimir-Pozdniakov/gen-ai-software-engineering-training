# Verified Research: Bug 004

## Verification Summary

Result: PASS
Research Quality: VERIFIED

- Bug folder: `context/bugs/004`
- Research file: `context/bugs/004/research/codebase-research.md`
- References checked: 5
- Correct references: 5
- Reference share: 100 percent
- Root cause reference: `src/export.js:9`. It is correct and its snippet shows the defect.

The research is accurate. The research is ready for planning.

## Verified Claims

### Reference list

| # | Reference | Claimed snippet | Source line | Status |
|---|---|---|---|---|
| 1 | `src/export.js:9` | `const target = path.join(EXPORT_DIR, name);` | `const target = path.join(EXPORT_DIR, name);` | Correct |
| 2 | `src/export.js:10` | `fs.mkdirSync(path.dirname(target), { recursive: true });` | `fs.mkdirSync(path.dirname(target), { recursive: true });` | Correct |
| 3 | `src/export.js:11` | `fs.writeFileSync(target, JSON.stringify(orders, null, 2));` | `fs.writeFileSync(target, JSON.stringify(orders, null, 2));` | Correct |
| 4 | `src/server.js:50` | `if (typeof payload.name !== 'string' \|\| payload.name === '') {` | `if (typeof payload.name !== 'string' \|\| payload.name === '') {` | Correct |
| 5 | `src/server.js:53` | `const file = exportOrders(payload.name, getOrders());` | `const file = exportOrders(payload.name, getOrders());` | Correct |

### Root cause check

- Reference: `src/export.js:9` (reference 1).
- The snippet equals the source line.
- The snippet shows the defect. `path.join` normalizes `..` segments. For example, `path.join('/app/exports', '../outside.json')` gives `/app/outside.json`.
- Lines 10 to 13 of `src/export.js` contain no check that `target` stays inside `EXPORT_DIR`.

### Other claims

1. Summary: the export function joins the client name to the export folder without a check. Confirmed in `src/export.js:7-13`.
2. Finding 1: no check follows line 9. Confirmed. Line 10 creates folders, line 11 writes, line 12 returns `target`.
3. Finding 2: `fs.mkdirSync` with `{ recursive: true }` creates every missing parent folder of `target`. Confirmed. No limit to `EXPORT_DIR` exists.
4. Finding 3: `fs.writeFileSync` writes to `target` and replaces an existing file. Confirmed. This is the default Node.js behavior (flag `w`).
5. Finding 4: the route checks only that `name` is a non-empty string. Confirmed at `src/server.js:50`. No check for `/`, `\` or `..` exists.
6. Finding 5: the route sends `payload.name` to `exportOrders` and answers with status 200 and `{ file }`. Confirmed at `src/server.js:53-54`.
7. Observed behavior in `bug-context.md`: status 200 and a file in the parent folder. This agrees with the code path above.
8. Affected files: `src/export.js` and `src/server.js`. Confirmed. The import of `exportOrders` is at `src/server.js:6`.

## Discrepancies Found

None found.

## Research Quality Assessment

- Level: 4, `VERIFIED`
- Correct references: 5 of 5
- Reference share: 100 percent
- Root cause check: correct
- Reason: all references equal the source lines, and the root cause snippet shows the unchecked `path.join`.

Notes for the planner (no effect on the level):

- `src/export.js:8` also calls `fs.mkdirSync(EXPORT_DIR, { recursive: true })`. The research does not mention this line. It is not part of the defect.
- An absolute name, such as `/etc/x`, does not leave the folder with `path.join`. The result is `<EXPORT_DIR>/etc/x`. The research makes no claim about absolute names.

## References

- `context/bugs/004/bug-context.md`
- `context/bugs/004/research/codebase-research.md`
- `src/export.js` (lines 7-13)
- `src/server.js` (lines 6, 43-55)
