'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isTikTokCallbackRequest } = require('./local_security');

test('allows only the exact GET TikTok callback path, with optional query', () => {
  assert.equal(isTikTokCallbackRequest('GET', '/tiktok/callback'), true);
  assert.equal(isTikTokCallbackRequest('GET', '/tiktok/callback?code=x&state=y'), true);
});
test('rejects callback path suffixes and non-canonical path variants', () => {
  for (const target of [
    '/tiktok/callback/extra',
    '/tiktok/callback.evil',
    '/tiktok/callbackx',
    '/tiktok/./callback',
    '/tiktok/%63allback',
    '/tiktok%2fcallback',
    '/tiktok\\callback',
    '/tiktok/callback/..',
    '//tiktok/callback'
  ]) assert.equal(isTikTokCallbackRequest('GET', target), false, target);
});
test('rejects non-GET methods and malformed request targets', () => {
  assert.equal(isTikTokCallbackRequest('POST', '/tiktok/callback'), false);
  assert.equal(isTikTokCallbackRequest('GET', undefined), false);
  assert.equal(isTikTokCallbackRequest('GET', ''), false);
});
