import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Bug 004: POST /export joined the client name to EXPORT_DIR without a containment check.
// The fix resolves the target path and rejects a path outside EXPORT_DIR.
// The route answers 400 with 'invalid export name' for that error.
// EXPORT_DIR is read when src/export.js loads, so the env values are set before the dynamic imports.
// Each test uses its own names inside a temporary directory, which is removed at the end.

const ENV_KEYS = ['EXPORT_DIR', 'ORDERS_API_KEY'];
const API_KEY = 'bug-004-test-key';
const savedEnv = {};
for (const key of ENV_KEYS) {
  savedEnv[key] = process.env[key];
}

const tempBase = fs.mkdtempSync(path.join(os.tmpdir(), 'bug-004-'));
const exportDir = path.join(tempBase, 'exports');
process.env.EXPORT_DIR = exportDir;
process.env.ORDERS_API_KEY = API_KEY;

const { exportOrders } = await import('../src/export.js');
const { createServer } = await import('../src/server.js');

after(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = savedEnv[key];
    }
  }
  fs.rmSync(tempBase, { recursive: true, force: true });
});

function start() {
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(0, () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

test('bug 004: exportOrders writes a valid name inside the export folder', () => {
  const file = exportOrders('valid-a.json', [{ id: 1 }]);
  assert.equal(file, path.join(path.resolve(exportDir), 'valid-a.json'));
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), [{ id: 1 }]);
});

test('bug 004: exportOrders accepts a nested name inside the export folder', () => {
  const file = exportOrders('nested/ok-c.json', []);
  assert.equal(fs.existsSync(file), true);
  assert.equal(file.startsWith(path.resolve(exportDir) + path.sep), true);
});

test('bug 004: exportOrders rejects a relative traversal name', () => {
  assert.throws(() => exportOrders('../outside-a.json', []), { message: 'invalid export name' });
  assert.equal(fs.existsSync(path.join(tempBase, 'outside-a.json')), false);
});

test('bug 004: exportOrders rejects an absolute path outside the export folder', () => {
  const outside = path.join(tempBase, 'outside-b.json');
  assert.throws(() => exportOrders(outside, []), { message: 'invalid export name' });
  assert.equal(fs.existsSync(outside), false);
});

test('bug 004: exportOrders rejects a sibling folder that shares the export prefix', () => {
  assert.throws(() => exportOrders('../exports-evil/x.json', []), { message: 'invalid export name' });
  assert.equal(fs.existsSync(path.join(tempBase, 'exports-evil', 'x.json')), false);
});

test('bug 004: POST /export answers 400 for a traversal name and writes nothing', async () => {
  const { server, url } = await start();
  try {
    const res = await fetch(`${url}/export`, {
      method: 'POST',
      headers: { 'x-api-key': API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ name: '../outside-d.json' }),
    });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'invalid export name' });
    assert.equal(fs.existsSync(path.join(tempBase, 'outside-d.json')), false);
  } finally {
    server.close();
  }
});

test('bug 004: POST /export answers 200 and writes a valid name', async () => {
  const { server, url } = await start();
  try {
    const res = await fetch(`${url}/export`, {
      method: 'POST',
      headers: { 'x-api-key': API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'orders-server-e.json' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.file, path.join(path.resolve(exportDir), 'orders-server-e.json'));
    assert.equal(fs.existsSync(body.file), true);
  } finally {
    server.close();
  }
});
