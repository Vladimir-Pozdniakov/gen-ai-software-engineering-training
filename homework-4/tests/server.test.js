import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';

function start() {
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(0, () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

test('request without an API key gets 401', async () => {
  const { server, base } = await start();
  try {
    const res = await fetch(`${base}/orders`);
    assert.equal(res.status, 401);
  } finally {
    server.close();
  }
});

test('request with a wrong API key gets 401', async () => {
  const { server, base } = await start();
  try {
    const res = await fetch(`${base}/orders`, { headers: { 'x-api-key': 'wrong-key' } });
    assert.equal(res.status, 401);
  } finally {
    server.close();
  }
});
