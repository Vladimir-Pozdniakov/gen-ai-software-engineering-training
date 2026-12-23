# Fix Summary: Bug 004

## Changes Made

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
- Test result: `npm test` passes, 46 of 46.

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
- Test result: `npm test` passes, 46 of 46.

## Changed Files

src/export.js
src/server.js

## Overall Status

Result: PASS
Both changes match the plan, and all 46 tests pass. No test for bug 004 exists in `tests/` yet.

## Manual Verification

1. Start the server with the API key set: `ORDERS_API_KEY=test-key node src/server.js`.
2. Send a traversal name:
   `curl -i -X POST localhost:3000/export -H 'x-api-key: test-key' -d '{"name":"../outside.json"}'`
3. Check that the response is `400` with `{"error":"invalid export name"}`.
4. Check that no `outside.json` file exists next to the export folder.
5. Send a valid name: `{"name":"ok.json"}`. Check that the response is `200` and the file is in the export folder.

## References

- `context/bugs/004/implementation-plan.md`
- `src/export.js`
- `src/server.js`
