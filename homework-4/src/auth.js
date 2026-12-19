// API key check for protected routes.

const API_KEY = 'sk-orders-7f3a91c2d4e8';

export function isAuthorized(providedKey) {
  if (typeof providedKey !== 'string') return false;
  return providedKey === API_KEY;
}
