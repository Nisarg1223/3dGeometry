const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../src/app');
const { getEffectiveTier } = require('../src/middleware/authMiddleware');
const { reconcile } = require('../src/controller/billingController');
let server, url, token, user;
async function call(path, payload, auth = token) {
  return fetch(url + path, {
    method: payload ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) },
    body: payload ? JSON.stringify(payload) : undefined,
  });
}
before(async (t) => {
  const { sql } = await require('../fixtures/d1')(t);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/api';
  const account = await (
    await call('/auth/register', { name: 'Test', email: 'test@example.org', password: 'local-test-123' })
  ).json();
  token = account.token;
  user = {
    set subscription(value) {
      sql
        .prepare('UPDATE tilzo_users SET subscription=? WHERE _id=?')
        .run(JSON.stringify(value), account.user.id);
    },
  };
});
after(() => server.close());
test('checkout does not charge without Stripe settings', async () => {
  assert.equal((await call('/billing/checkout', {}, null)).status, 401);
  assert.equal((await call('/billing/checkout', {})).status, 503);
  assert.equal((await call('/billing/webhook', {})).status, 503);
});
test('expired and canceled accounts lose access', () => {
  for (const subscription of [
    { tier: 'pro', status: 'canceled' },
    { tier: 'pro', status: 'active', expiresAt: new Date(0) },
  ])
    assert.equal(getEffectiveTier({ subscription }), 'free');
});
test('reconciliation follows current Stripe subscriptions for the configured price only', async () => {
  process.env.STRIPE_PRICE_ID = 'price_studio';
  let saved;
  const store = {
    setSubscription: (customer, id, subscription) => {
      assert.equal(customer, 'cus_1');
      saved = { subscription };
    },
  };
  const api = {
    subscriptions: {
      list: async ({ customer, status }) => {
        assert.equal(customer, 'cus_1');
        assert.equal(status, 'active');
        return {
          data: [
            {
              id: 'sub_1',
              items: {
                data: [
                  { price: { id: 'price_studio' }, current_period_end: Math.floor(Date.now() / 1000) + 500 },
                ],
              },
            },
          ],
        };
      },
    },
  };
  await reconcile(api, 'cus_1', store);
  assert.equal(getEffectiveTier(saved), 'pro');
  process.env.STRIPE_PRICE_ID = 'other';
  await reconcile(api, 'cus_1', store);
  assert.equal(getEffectiveTier(saved), 'free');
});
test(
  'free downloads and API-side source protection',
  { skip: !fs.existsSync(path.join(__dirname, '../private-exports/manifest.json')) },
  async () => {
    assert.equal((await call('/exports/can/html', null, null)).status, 200);
    assert.equal((await call('/exports/dune/html', null, null)).status, 401);
    assert.equal((await call('/exports/can/react')).status, 403);
    assert.equal((await call('/exports/can/next')).status, 403);
    assert.equal((await call('/exports/unknown/html')).status, 404);
    user.subscription = { tier: 'pro', status: 'active' };
    try {
      for (const f of ['html', 'react', 'next']) assert.equal((await call('/exports/dune/' + f)).status, 200);
    } finally {
      user.subscription = { tier: 'free', status: 'active' };
    }
  },
);
test('version ownership, limit and deletion', async () => {
  const data = { title: 'My design', componentSlug: 'can', config: { brand: 'Lime' }, prompt: 'Lime' };
  for (let i = 0; i < 5; i++) assert.equal((await call('/presets', data)).status, 201);
  assert.equal((await call('/presets', data)).status, 403);
  const { items } = await (await call('/presets?slug=can')).json();
  assert.equal(items.length, 5);
  assert.equal((await call('/presets/' + items[0]._id + '/duplicate', {})).status, 403);
  const other = await (
    await call('/auth/register', { name: 'Second', email: 'other@example.org', password: 'local-test-123' })
  ).json();
  assert.equal((await (await call('/presets', null, other.token)).json()).items.length, 0);
  const dropped = await fetch(url + '/presets/' + items[0]._id, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer ' + token },
  });
  assert.equal(dropped.status, 200);
});

test('verified customer feedback, counts and out-of-order payment reversal', async () => {
  const User = require('../src/model/User');
  const id = (await (await call('/auth/me')).json()).user.id;
  const review = () =>
    fetch(url + '/review', {
      method: 'PUT',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ alias: 'Fixture', stars: 3, body: 'Test review only.' }),
    });
  const store = async () => (await call('/store')).json();
  assert.equal((await review()).status, 403);
  await User.claimCustomer(id, 'cus_test');
  await User.recordOrder('pi_test', id, 'wrong', true);
  assert.equal((await review()).status, 403);
  await User.recordOrder('pi_test', id, 'cus_test', true);
  await User.recordOrder('pi_test', id, 'cus_test', true);
  assert.equal((await review()).status, 200);
  assert.deepEqual((await store()).reviews, [{ alias: 'Fixture', stars: 3, body: 'Test review only.' }]);
  if (fs.existsSync(path.join(__dirname, '../private-exports/manifest.json'))) {
    assert.equal((await call('/events', { id: 'phono', action: 'view' })).status, 204);
    assert.equal((await call('/events', { id: 'phono', action: 'purchase' })).status, 400);
    assert.deepEqual((await store()).popular, ['phono']);
  }
  await User.revoke('pi_test');
  await User.revoke('pi_second');
  await User.recordOrder('pi_second', id, 'cus_test', true);
  assert.equal((await review()).status, 403);
  assert.deepEqual((await store()).reviews, []);
});
