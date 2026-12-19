// Write an order export file into the export directory.
import fs from 'node:fs';
import path from 'node:path';

export const EXPORT_DIR = process.env.EXPORT_DIR || path.resolve('exports');

export function exportOrders(name, orders) {
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
  const target = path.join(EXPORT_DIR, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(orders, null, 2));
  return target;
}
