// Write an order export file into the export directory.
import fs from 'node:fs';
import path from 'node:path';

export const EXPORT_DIR = process.env.EXPORT_DIR || path.resolve('exports');

export function exportOrders(name, orders) {
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
  const root = path.resolve(EXPORT_DIR);
  const target = path.resolve(root, name);
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error('invalid export name');
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(orders, null, 2));
  return target;
}
