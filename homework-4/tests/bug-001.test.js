import test from 'node:test';
import assert from 'node:assert/strict';
import { listOrders } from '../src/orders.js';

// Bug 001: listOrders skipped the first order because the start index had an extra +1.
// Each test builds its own data, so the tests do not depend on shared state.

function makeOrders(count) {
  return Array.from({ length: count }, (_, index) => ({ id: index + 1 }));
}

test('bug 001: page 1 starts with the first element', () => {
  const ids = listOrders(makeOrders(5), 1, 2).map((order) => order.id);
  assert.deepEqual(ids, [1, 2]);
});

test('bug 001: page 2 starts right after the last element of page 1', () => {
  const orders = makeOrders(6);
  const page1 = listOrders(orders, 1, 2).map((order) => order.id);
  const page2 = listOrders(orders, 2, 2).map((order) => order.id);
  assert.deepEqual(page1, [1, 2]);
  assert.deepEqual(page2, [3, 4]);
});

test('bug 001: the last partial page keeps the final element', () => {
  const ids = listOrders(makeOrders(5), 3, 2).map((order) => order.id);
  assert.deepEqual(ids, [5]);
});

test('bug 001: a page size of 1 returns the first element on page 1', () => {
  const ids = listOrders(makeOrders(3), 1, 1).map((order) => order.id);
  assert.deepEqual(ids, [1]);
});

test('bug 001: every element appears exactly once across all pages', () => {
  const orders = makeOrders(7);
  const pageSize = 3;
  const seen = [];
  for (let page = 1; page <= 3; page += 1) {
    seen.push(...listOrders(orders, page, pageSize).map((order) => order.id));
  }
  assert.deepEqual(seen, [1, 2, 3, 4, 5, 6, 7]);
});

test('bug 001: an empty list returns an empty page', () => {
  assert.deepEqual(listOrders([], 1, 2), []);
});
