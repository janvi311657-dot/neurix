'use strict';

// NEURIX is a single-PC application until account authentication and tenant
// isolation are implemented. Enforce its local-only network boundary.
const ALLOWED_HOSTS = new Set(['127.0.0.1:8765', 'localhost:8765']);
function isAllowedHost(value) {
  return typeof value === 'string' && ALLOWED_HOSTS.has(value.toLowerCase());
}
function isLoopbackAddress(value) {
  if (typeof value !== 'string') return false;
  const address = value.toLowerCase().split('%')[0];
  return address === '127.0.0.1' ||
    address === '::1' ||
    address === '::ffff:127.0.0.1';
}
function assertLocalOnly({ host, publicMode } = {}) {
  if (host !== '127.0.0.1') throw new Error('NEURIX must bind to 127.0.0.1 until authenticated multi-user access is implemented.');
  if (['1', 'true', 'public'].includes(String(publicMode || '').trim().toLowerCase())) {
    throw new Error('Public deployment is blocked until secure sign-in, server-owned sessions and per-account data isolation are implemented.');
  }
  return true;
}
module.exports = { isAllowedHost, isLoopbackAddress, assertLocalOnly };

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]