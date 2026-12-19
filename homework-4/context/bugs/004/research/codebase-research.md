## Summary

The export function joins the client file name to the export folder without a check. A name such as `../outside.json` leaves the export folder, and the server writes the file there.

## Root Cause

`src/export.js:9` builds the target path with `path.join(EXPORT_DIR, name)`. The code does not check that the result stays inside `EXPORT_DIR`. The `..` segments in `name` are resolved, so the path points outside the export folder.

## Affected Files

- `src/export.js`
- `src/server.js`

## Findings

### Finding 1: Target path is built from an unchecked name
- Reference: `src/export.js:9`
- Snippet:
```js
  const target = path.join(EXPORT_DIR, name);
```
- Claim: `path.join` resolves `..` segments in `name`. The target can be outside `EXPORT_DIR`. No check follows this line.

### Finding 2: Parent folders are created for the target
- Reference: `src/export.js:10`
- Snippet:
```js
  fs.mkdirSync(path.dirname(target), { recursive: true });
```
- Claim: This line creates every missing folder of the target path. It does not limit the folders to `EXPORT_DIR`. It makes an outside write possible, also for deep paths.

### Finding 3: File is written to the unchecked target
- Reference: `src/export.js:11`
- Snippet:
```js
  fs.writeFileSync(target, JSON.stringify(orders, null, 2));
```
- Claim: The function writes the file to `target`. It can overwrite an existing file outside the export folder.

### Finding 4: Route validates only the type of name
- Reference: `src/server.js:50`
- Snippet:
```js
      if (typeof payload.name !== 'string' || payload.name === '') {
```
- Claim: The route checks only that `name` is a non-empty string. It does not reject path separators or `..`. A name that leaves the export folder passes this check.

### Finding 5: Route passes the name to the export function
- Reference: `src/server.js:53`
- Snippet:
```js
      const file = exportOrders(payload.name, getOrders());
```
- Claim: The route sends the unchecked name to `exportOrders`. It then answers with status 200 and the file path. This matches the observed behavior.

## References

- `context/bugs/004/bug-context.md`
- `src/export.js`
- `src/server.js`
