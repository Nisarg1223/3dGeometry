const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const jwt = require('jsonwebtoken');
const sessionSecret = require('../src/sessionSecret');
const { signToken } = require('../src/controller/authController');
const app = require('../src/app');

test('local restarts reuse the signing key and production requires a configured key', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tilzo-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const signed = jwt.sign({ sub: 'test' }, sessionSecret({}, dir));
  assert.equal(jwt.verify(signed, sessionSecret({}, dir)).sub, 'test');
  assert.throws(() => sessionSecret({ NODE_ENV: 'production' }, dir), /JWT_SECRET/);
  assert.equal(sessionSecret({ JWT_SECRET: 'configured' }, dir), 'configured');
});

test('email sessions survive 24 hours and end at seven days without extending on use', async (t) => {
  const state = await require('../fixtures/d1')(t);
  const inbox = require('../fixtures/inbox')(t);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/auth/';
  const credentials = { name: 'Test', email: 'session@example.org', password: 'test-only' };
  const me = (token) => fetch(url + 'me', { headers: { Authorization: 'Bearer ' + token } });
  const hour = 3600000;
  const start = Math.floor(Date.now() / 1000) * 1000;
  let now = start;
  t.mock.method(Date, 'now', () => now);
  for (const route of ['register', 'login']) {
    now = start;
    const res = await fetch(url + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    let result = await res.json();
    if (route === 'register') {
      assert.equal(res.status, 202);
      assert.equal(result.token, undefined);
      result = await (
        await fetch(url + 'verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ browser: result.browser, ticket: inbox.at(-1).ticket }),
        })
      ).json();
    }
    const { token } = result;
    assert.ok(token);
    now += 25 * hour;
    const restored = await me(token);
    assert.equal(restored.status, 200);
    assert.equal((await restored.json()).sessionMsRemaining, 143 * hour);
    now = start + 168 * hour - 1000;
    assert.equal((await me(token)).status, 200);
    now += 1000;
    assert.equal((await me(token)).status, 401);
  }
  // A valid database session must survive a temporary D1 outage.
  state.offline = true;
  assert.equal((await me(signToken('507f1f77bcf86cd799439011'))).status, 503);
});
