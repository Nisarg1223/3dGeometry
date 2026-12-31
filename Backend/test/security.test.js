const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');

test('private API responses, bounded sign-in attempts and protected downloads', async t => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const health = await fetch(base + '/api/health', { headers: { Origin: 'https://example.org' } });
  assert.equal(health.headers.get('x-powered-by'), null);
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.get('x-frame-options'), 'DENY');
  assert.notEqual(health.headers.get('access-control-allow-origin'), 'https://example.org');
  assert.match(health.headers.get('cache-control'), /no-store/);
  const login = () => fetch(base + '/api/auth/login', { method: 'POST' });
  for (let i = 0; i < 20; i++) assert.equal((await login()).status, 503);
  const limited = await login();
  assert.equal(limited.status, 429);
  assert.ok(limited.headers.has('retry-after'));
  assert.equal((await fetch(base + '/api/health')).status, 200);
  assert.equal((await fetch(base + '/private-exports/manifest.json')).status, 404);
});
