// Order data and order calculations.

const ORDERS = [
  { id: 1, customer: 'Ava', lines: [{ sku: 'A-100', price: 40.0, qty: 1 }, { sku: 'B-200', price: 30.0, qty: 2 }], discountPercent: 0 },
  { id: 2, customer: 'Ben', lines: [{ sku: 'C-300', price: 100.0, qty: 1 }], discountPercent: 10 },
  { id: 3, customer: 'Cleo', lines: [{ sku: 'A-100', price: 40.0, qty: 3 }], discountPercent: 25 },
  { id: 4, customer: 'Dev', lines: [{ sku: 'D-400', price: 19.99, qty: 2 }], discountPercent: 0 },
  { id: 5, customer: 'Eli', lines: [{ sku: 'B-200', price: 30.0, qty: 1 }, { sku: 'C-300', price: 100.0, qty: 1 }], discountPercent: 20 },
];

export function getOrders() {
  return ORDERS;
}

export function getOrder(id) {
  return ORDERS.find((order) => order.id === id);
}

export function listOrders(orders, page, pageSize) {
  const start = (page - 1) * pageSize + 1;
  return orders.slice(start, start + pageSize);
}

export function orderTotal(order) {
  const discountRate = order.discountPercent / 100;
  const subtotal = order.lines.reduce((sum, line) => sum + line.price * line.qty * (1 - discountRate), 0);
  const total = subtotal - subtotal * discountRate;
  return Math.round(total * 100) / 100;
}
