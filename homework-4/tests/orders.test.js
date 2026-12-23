import test from 'node:test';
import assert from 'node:assert/strict';
import { getOrders, listOrders, orderTotal } from '../src/orders.js';

test('listOrders returns an empty page past the end', () => {
  assert.deepEqual(listOrders(getOrders(), 10, 2), []);
});

test('listOrders keeps the order of ids', () => {
  const ids = listOrders(getOrders(), 1, 5).map((order) => order.id);
  assert.deepEqual([...ids].sort((a, b) => a - b), ids);
});

test('listOrders page 1 starts with the first order', () => {
  const ids = listOrders(getOrders(), 1, 2).map((order) => order.id);
  assert.deepEqual(ids, [1, 2]);
});

test('listOrders page 2 follows page 1', () => {
  const ids = listOrders(getOrders(), 2, 2).map((order) => order.id);
  assert.deepEqual(ids, [3, 4]);
});

test('orderTotal sums line prices without a discount', () => {
  const order = { lines: [{ price: 40, qty: 1 }, { price: 30, qty: 2 }], discountPercent: 0 };
  assert.equal(orderTotal(order), 100);
});

test('orderTotal rounds to the cent', () => {
  const order = { lines: [{ price: 19.99, qty: 2 }], discountPercent: 0 };
  assert.equal(orderTotal(order), 39.98);
});

test('orderTotal applies one 10 percent discount to 100.00', () => {
  const order = { lines: [{ price: 100, qty: 1 }], discountPercent: 10 };
  assert.equal(orderTotal(order), 90);
});

test('orderTotal applies one 25 percent discount to several lines', () => {
  const order = { lines: [{ price: 40, qty: 3 }], discountPercent: 25 };
  assert.equal(orderTotal(order), 90);
});
