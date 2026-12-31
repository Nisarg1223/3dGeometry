const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const User = require('../src/model/User');
const credentials = { name: '  Lee Park  ', email: 'LEE@example.org', password: 'test-only-pass' };
async function setup(t) {
  const { sql } = await require('../fixtures/d1')(t);
  const inbox = require('../fixtures/inbox')(t);
  // Give each fixture its own Express rate-limit store.
  delete require.cache[require.resolve('../src/app')];
  const app = require('../src/app');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  async function post(path, body) {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/auth/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: res.status, ...(await res.json()) };
  }
  return { post, inbox, sql };
}

test('registration waits for a delivered one-use link and handles concurrent clicks', async (t) => {
  const { post, inbox, sql } = await setup(t);
  const result = await post('register', credentials);
  assert.equal(result.status, 202);
  assert.equal(result.token, undefined);
  assert.equal(inbox.length, 1);
  assert.deepEqual(inbox[0].to, ['lee@example.org']);
  assert.equal(await User.findByEmail(credentials.email), null);
  assert.equal((await post('login', credentials)).status, 401);
  const row = sql.prepare('SELECT * FROM tilzo_pending_accounts').get();
  assert.notEqual(row.passwordHash, credentials.password);
  const ticket = inbox[0].ticket;
  assert.notEqual(row.digest, ticket);
  assert.notEqual(row.browserDigest, result.browser);
  const verify = () => post('verify-email', { browser: result.browser, ticket });
  const pair = await Promise.all([verify(), verify()]);
  assert.deepEqual(pair.map((r) => r.status).sort(), [200, 410]);
  assert.equal(pair.find((r) => r.token).user.name, 'Lee Park');
  assert.equal((await verify()).status, 410);
  assert.ok((await post('login', credentials)).token);
  assert.equal((await post('register', credentials)).status, 409);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM tilzo_pending_accounts').get().n, 0);
});

test('resending rotates the link, limits mail and requires a password in another browser', async (t) => {
  const { post, inbox, sql } = await setup(t);
  const { browser } = await post('register', credentials);
  assert.equal((await post('resend', { browser })).status, 429);
  sql.exec('UPDATE tilzo_pending_accounts SET sentAt=sentAt-61000');
  assert.equal((await post('resend', { browser })).status, 202);
  assert.equal((await post('verify-email', { browser, ticket: inbox[0].ticket })).status, 410);
  const ticket = inbox[1].ticket;
  assert.equal((await post('verify-email', { ticket })).code, 'PASSWORD_REQUIRED');
  assert.equal((await post('verify-email', { ticket, password: 'wrong' })).status, 401);
  assert.ok((await post('verify-email', { ticket, password: credentials.password })).token);
});

test('failed delivery, expired links, invalid input and Google-only password attempts fail safely', async (t) => {
  const { post, inbox, sql } = await setup(t);
  assert.equal((await post('register', { ...credentials, email: 'bad' })).status, 400);
  inbox.offline = true;
  assert.equal((await post('register', credentials)).status, 503);
  inbox.offline = false;
  const { browser } = await post('register', credentials);
  sql.exec('UPDATE tilzo_pending_accounts SET expiresAt=0');
  assert.equal((await post('verify-email', { browser, ticket: inbox[0].ticket })).status, 410);
  assert.equal(await User.findByEmail(credentials.email), null);
  await User.google('google-user', 'Lee', credentials.email, '');
  assert.equal((await post('login', credentials)).status, 401);
});

test('local Resend test sender explains recipient restrictions and redacts provider details', async (t) => {
  const { post, inbox } = await setup(t);
  process.env.EMAIL_FROM = 'onboarding@resend.dev';
  inbox.rejection = {
    name: 'validation_error',
    message: 'You can only send testing emails to your own email address (private@example.org).',
  };
  const denied = await post('register', credentials);
  assert.equal(denied.status, 503);
  assert.equal(denied.code, 'MAIL_TEST_RECIPIENT');
  assert.doesNotMatch(denied.error, /private@example/);
  inbox.rejection = null;
  assert.equal((await post('register', credentials)).status, 202);
  assert.equal(inbox[0].from, 'onboarding@resend.dev');
});

test('failed resend leaves the original verification link usable', async (t) => {
  const { post, inbox, sql } = await setup(t);
  const { browser } = await post('register', credentials);
  sql.exec('UPDATE tilzo_pending_accounts SET sentAt=sentAt-61000');
  inbox.offline = true;
  assert.equal((await post('resend', { browser })).status, 503);
  assert.ok((await post('verify-email', { browser, ticket: inbox[0].ticket })).token);
});

test('configuration and delivery errors expose only safe local hints', async (t) => {
  const { post, inbox } = await setup(t);
  delete process.env.RESEND_API_KEY;
  assert.equal((await post('register', credentials)).code, 'MAIL_KEY_MISSING');
  process.env.RESEND_API_KEY = 'fixture';
  inbox.rejection = { name: 'validation_error', message: 'The example.org domain is not verified.' };
  assert.equal((await post('register', credentials)).code, 'MAIL_DOMAIN');
  inbox.rejection = { name: 'restricted_api_key' };
  assert.equal((await post('register', credentials)).code, 'MAIL_KEY_INVALID');
});
