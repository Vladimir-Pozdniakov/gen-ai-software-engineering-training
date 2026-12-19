import test from 'node:test';
import assert from 'node:assert/strict';
import { getOrder, orderTotal } from '../src/orders.js';

// Bug 002: orderTotal applied the discount twice.
// The fix removes the per-line discount, so the discount applies once to the subtotal.
// Each test builds its own order data. No test changes shared state.

test('bug 002: one 10 percent discount on 100.00 gives 90.00, not 81.00', () => {
  const order = { lines: [{ price: 100, qty: 1 }], discountPercent: 10 };
  assert.equal(orderTotal(order), 90);
});

test('bug 002: one 25 percent discount on three lines gives 90.00', () => {
  const order = { lines: [{ price: 40, qty: 3 }], discountPercent: 25 };
  assert.equal(orderTotal(order), 90);
});

test('bug 002: a 20 percent discount on two lines gives 104.00', () => {
  const order = {
    lines: [{ price: 30, qty: 1 }, { price: 100, qty: 1 }],
    discountPercent: 20,
  };
  assert.equal(orderTotal(order), 104);
});

test('bug 002: a discount of 0 percent does not change the total', () => {
  const order = { lines: [{ price: 40, qty: 1 }, { price: 30, qty: 2 }], discountPercent: 0 };
  assert.equal(orderTotal(order), 100);
});

test('bug 002: the discount applies once before rounding to the cent', () => {
  // Subtotal 39.98, minus 10 percent is 35.982, which rounds to 35.98.
  const order = { lines: [{ price: 19.99, qty: 2 }], discountPercent: 10 };
  assert.equal(orderTotal(order), 35.98);
});

test('bug 002: catalog order 2 with a 10 percent discount totals 90.00', () => {
  assert.equal(orderTotal(getOrder(2)), 90);
});
