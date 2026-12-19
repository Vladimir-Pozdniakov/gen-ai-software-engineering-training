// API key check for protected routes.
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value) => createHash('sha256').update(value).digest();

export function isAuthorized(providedKey) {
  const expectedKey = process.env.ORDERS_API_KEY;
  if (!expectedKey) return false;
  if (typeof providedKey !== 'string') return false;
  return timingSafeEqual(digest(providedKey), digest(expectedKey));
}
