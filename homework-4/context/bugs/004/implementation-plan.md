# Implementation Plan: Bug 004

## Goal

Make `exportOrders` reject any name that resolves outside `EXPORT_DIR`, and make the route answer 400 for such a name.

## Changes

The research quality is `VERIFIED` (level 4). Planning is allowed.

### Change 1: Reject a target outside the export folder

- File: `src/export.js`
- Location: `exportOrders`, line 9
- Before:
```js
  const target = path.join(EXPORT_DIR, name);
```
- After:
```js
  const root = path.resolve(EXPORT_DIR);
  const target = path.resolve(root, name);
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error('invalid export name');
  }
```

### Change 2: Answer 400 for an invalid export name

- File: `src/server.js`
- Location: `createServer`, route `POST /export`, line 53
- Before:
```js
      const file = exportOrders(payload.name, getOrders());
      return send(res, 200, { file });
```
- After:
```js
      let file;
      try {
        file = exportOrders(payload.name, getOrders());
      } catch (err) {
        if (err.message === 'invalid export name') {
          return send(res, 400, { error: 'invalid export name' });
        }
        throw err;
      }
      return send(res, 200, { file });
```

## Test Command

```
npm test
```

## Notes

- `path.resolve(root, name)` normalizes `..` segments. The `startsWith(root + path.sep)` check blocks a sibling folder such as `exports-evil`.
- An absolute name, such as `/etc/x`, resolves outside `root` with `path.resolve`. The new check rejects it. The old code wrote it inside `EXPORT_DIR`. This is a small behavior change and it is safe.
- A name that equals `root` is not a file name. The `fs.writeFileSync` call then fails. Change 2 does not catch this error. The route rethrows it. The case is out of scope for this bug.
- The check does not follow symbolic links inside `EXPORT_DIR`. This risk is out of scope.
- `src/export.js:8` stays unchanged. The line is not part of the defect.
