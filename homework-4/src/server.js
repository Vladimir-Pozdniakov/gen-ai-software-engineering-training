// HTTP server for the orders API. No dependencies.
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { getOrder, getOrders, listOrders, orderTotal } from './orders.js';
import { isAuthorized } from './auth.js';
import { exportOrders } from './export.js';

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (!isAuthorized(req.headers['x-api-key'])) {
      return send(res, 401, { error: 'unauthorized' });
    }

    if (req.method === 'GET' && url.pathname === '/orders') {
      const page = Number(url.searchParams.get('page') || 1);
      const pageSize = Number(url.searchParams.get('pageSize') || 2);
      return send(res, 200, { page, pageSize, orders: listOrders(getOrders(), page, pageSize) });
    }

    const match = url.pathname.match(/^\/orders\/(\d+)$/);
    if (req.method === 'GET' && match) {
      const order = getOrder(Number(match[1]));
      if (!order) return send(res, 404, { error: 'order not found' });
      return send(res, 200, { ...order, total: orderTotal(order) });
    }

    if (req.method === 'POST' && url.pathname === '/export') {
      let payload;
      try {
        payload = JSON.parse((await readBody(req)) || '{}');
      } catch {
        return send(res, 400, { error: 'invalid json' });
      }
      if (typeof payload.name !== 'string' || payload.name === '') {
        return send(res, 400, { error: 'name is required' });
      }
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
    }

    return send(res, 404, { error: 'not found' });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, () => console.log(`orders api listening on ${port}`));
}
