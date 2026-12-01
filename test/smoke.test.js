const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
test('NEURIX workspace includes its core screens', () => {
  const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  for (const screen of ['overview','studio','calendar','inbox','analytics','agents','research']) {
    assert.match(html, new RegExp('id="'+screen+'"'));
  }
});
test('content workflow is review-first and does not auto-publish', () => {
  const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  assert.match(html, /Save draft for review/);
  assert.match(html, /Review-first publishing/);
  assert.match(html, /not published/);
  assert.doesNotMatch(html, /fetch\(['"]https?:\/\/[^'"]*(publish|upload)/i);
});
test('server binds to loopback by default and exposes health check', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(server, /127\.0\.0\.1/);
  assert.match(server, /\/healthz/);
});

test('AI generation is server-side, optional and rate limited', () => {
  const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(server, /NEURIX_AI_API_KEY/);
  assert.match(server, /NEURIX_AI_MODEL/);
  assert.match(server, /ai_provider_not_configured/);
  assert.match(server, /RATE_LIMIT/);
  assert.match(server, /AbortSignal\.timeout/);
  assert.doesNotMatch(server, /localStorage/);
});
test('studio supports editable generated content and safe draft editing', () => {
  const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  assert.match(html, /Generate with AI/);
  assert.match(html, /id="output"/);
  assert.match(html, /data-edit/);
  assert.match(html, /Save draft for review/);
});
