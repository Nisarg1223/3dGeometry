const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createHash, randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const { OAuth2 } = require('oauth');
const { OAuth2Client } = require('google-auth-library');
const db = require('../src/bd_config/db');
const User = require('../src/model/User');
const app = require('../src/app');
const Ticket = mongoose.model('GoogleTicket');

test('Passport Google sign-in uses online access, browser state, PKCE, nonce and verified email', async (t) => {
  Object.assign(process.env, {
    CLIENT_ID: 'test-client',
    CLIENT_SECRET: 'test-secret',
    GOOGLE_CALLBACK_URL: 'http://localhost:3000/auth/google/callback',
    APP_URL: 'http://localhost:5173',
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const verifier = createHash('sha256').update(randomUUID()).digest('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const start = () => fetch(base + '/auth/google?challenge=' + challenge, { redirect: 'manual' });
  function result(response) {
    assert.equal(response.status, 303);
    const url = new URL(response.headers.get('location'));
    assert.equal(url.origin, process.env.APP_URL);
    return url.hash.slice(8);
  }
  assert.equal(result(await start()), 'database');
  const real = Boolean(process.env.TEST_MONGO_URI);
  const sub = randomUUID();
  const email = sub + '@example.com';
  if (real) {
    process.env.MONGO_URI = process.env.TEST_MONGO_URI;
    assert.ok(await db.connectDB());
    t.after(async () => {
      await Ticket.deleteMany({ challenge });
      await User.deleteMany({ googleId: sub });
      await mongoose.disconnect();
    });
    await User.init();
  } else {
    let saved;
    t.mock.method(Ticket, 'create', async (data) => {
      saved = data;
    });
    t.mock.method(Ticket, 'findOneAndDelete', async (filter) => {
      if (!saved || saved._id !== filter._id || saved.challenge !== filter.challenge) return null;
      const record = saved;
      saved = null;
      return record;
    });
    t.mock.method(db, 'isDBConnected', () => true);
    t.mock.method(User, 'init', async () => User);
    t.mock.method(User, 'findOneAndUpdate', async (filter, update) => {
      assert.deepEqual(filter, { googleId: sub });
      assert.equal(update.$set.email, email);
      return new User({ ...filter, ...update.$set });
    });
  }

  let query;
  const profile = { sub, email, name: 'Test account', email_verified: true };
  const exchange = t.mock.method(OAuth2.prototype, 'getOAuthAccessToken', (code, params, done) => {
    assert.equal(code, 'test');
    assert.equal(params.grant_type, 'authorization_code');
    assert.equal(params.redirect_uri, process.env.GOOGLE_CALLBACK_URL);
    assert.equal(
      createHash('sha256').update(params.code_verifier).digest('base64url'),
      query.get('code_challenge'),
    );
    done(null, 'test-access-token', undefined, { id_token: 'test-id-token' });
  });
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async (options) => {
    assert.deepEqual(options, { audience: 'test-client', idToken: 'test-id-token' });
    return { getPayload: () => ({ nonce: query.get('nonce'), ...profile }) };
  });
  async function attempt(state, code = 'code=test') {
    const response = await start();
    const location = new URL(response.headers.get('location'));
    assert.equal(location.hostname, 'accounts.google.com');
    query = location.searchParams;
    assert.equal(query.get('redirect_uri'), process.env.GOOGLE_CALLBACK_URL);
    assert.equal(query.get('client_id'), 'test-client');
    assert.equal(query.get('access_type'), 'online');
    assert.equal(query.get('scope'), 'openid email profile');
    assert.equal(query.get('code_challenge_method'), 'S256');
    assert.ok(query.get('nonce') && query.get('state'));
    const cookie = response.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/);
    const responseBack = await fetch(
      base + '/auth/google/callback?' + code + '&state=' + (state || query.get('state')),
      {
        headers: { cookie: cookie.split(';')[0] },
        redirect: 'manual',
      },
    );
    assert.equal(responseBack.headers.get('cache-control'), 'no-store');
    return result(responseBack);
  }
  const missingCookie = await fetch(base + '/auth/google/callback?code=test&state=missing', {
    redirect: 'manual',
  });
  assert.match(result(missingCookie), /expired/);
  assert.match(await attempt('invalid'), /expired/);
  assert.match(await attempt(null, 'error=access_denied'), /canceled/);
  assert.equal(exchange.mock.callCount(), 0);
  profile.nonce = 'invalid';
  assert.match(await attempt(), /unverified/);
  delete profile.nonce;
  profile.email_verified = false;
  assert.match(await attempt(), /unverified/);
  profile.email_verified = true;
  const ticket = await attempt();
  assert.match(ticket, /^[A-Za-z0-9_-]{43}$/);
  const redeem = (proof, code = ticket) =>
    fetch(base + '/api/auth/google/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket: code, verifier: proof }),
    });
  assert.equal((await redeem('x'.repeat(43))).status, 401);
  const responses = await Promise.all([redeem(verifier), redeem(verifier)]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 401]);
  const { token } = await responses.find((r) => r.ok).json();
  assert.ok(token);
  const { iat, exp } = require('jsonwebtoken').decode(token);
  assert.equal(exp - iat, 7 * 24 * 60 * 60);
  if (real) {
    const me = async () =>
      (await (await fetch(base + '/api/auth/me', { headers: { Authorization: 'Bearer ' + token } })).json())
        .user;
    assert.equal((await me()).email, email);
    const stored = await User.collection.findOne({ googleId: sub });
    assert.doesNotMatch(
      JSON.stringify(stored),
      /test-access-token|test-id-token|test-secret|refresh[_]?token/i,
    );
    await User.updateOne({ googleId: sub }, { $set: { favorites: ['can'] } });
    profile.name = 'New name';
    const expired = await attempt();
    await Ticket.updateOne({ challenge }, { $set: { expiresAt: new Date(0) } });
    assert.equal((await redeem(verifier, expired)).status, 401);
    assert.equal(await User.countDocuments({ googleId: sub }), 1);
    assert.equal((await me()).name, profile.name);
    assert.deepEqual((await me()).favorites, ['can']);
    profile.sub = randomUUID();
    assert.match(await attempt(), /conflict/);
  }
});
