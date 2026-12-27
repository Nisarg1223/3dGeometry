const { test } = require('node:test');
const assert = require('node:assert/strict');
const Stripe = require('stripe');
const User = require('../src/model/User');
const storage = require('../src/bd_config/db');

// Substitute network and persistence only. Exercise the real Stripe event parser.
test('checkout, portal, verified webhooks and cancellation without network calls', async (t) => {
  Object.assign(process.env, {
    APP_URL: 'https://studio.example',
    STRIPE_SECRET_KEY: 'sk_test_fixture',
    STRIPE_WEBHOOK_SECRET: 'whsec_fixture',
    STRIPE_PRICE_ID: 'price_pro',
  });
  const api = new Stripe(process.env.STRIPE_SECRET_KEY);
  const { mock } = t;
  mock.method(storage, 'isDBConnected', () => true);
  let updates = [],
    active = false;
  mock.method(User, 'updateOne', async (query, change) => {
    updates.push({ query, change });
  });
  mock.method(api.subscriptions, 'list', async () => ({
    data: active
      ? [
          {
            id: 'sub_1',
            status: 'active',
            items: { data: [{ price: { id: 'price_pro' }, current_period_end: 2000000000 }] },
          },
        ]
      : [],
  }));
  mock.method(api.prices, 'retrieve', async (id) => ({
    id,
    currency: 'usd',
    unit_amount: 1900,
    recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' },
  }));
  mock.method(api.checkout.sessions, 'list', async () => ({ data: [] }));
  mock.method(api.checkout.sessions, 'create', async (data) => {
    assert.equal(data.mode, 'subscription');
    assert.equal(data.customer, 'cus_fixture');
    assert.deepEqual(data.line_items, [{ price: 'price_pro', quantity: 1 }]);
    return { url: 'checkout' };
  });
  mock.method(api.billingPortal.sessions, 'create', async () => ({ url: 'portal' }));
  const mod = require.cache[require.resolve('stripe')];
  const original = mod.exports;
  mod.exports = function () {
    return api;
  };
  const billing = require('../src/controller/billingController');
  mod.exports = original;
  const req = { user: { _id: 'member', stripeCustomer: 'cus_fixture' } };
  const res = {
    json: (x) => x,
    sendStatus: (code) => code,
    status: (code) => {
      throw Error(String(code));
    },
  };
  assert.equal((await billing.createCheckoutSession(req, res)).url, 'checkout');
  assert.equal(updates.length, 0);
  active = true;
  assert.equal((await billing.createCheckoutSession(req, res)).url, 'portal');
  const payload = JSON.stringify({
    type: 'customer.subscription.updated',
    data: { object: { customer: 'cus_fixture' } },
  });
  const headers = { 'stripe-signature': 'invalid' };
  const event = { headers, body: Buffer.from(payload) };
  assert.equal(await billing.webhook(event, res), 400);
  assert.equal(updates.length, 0);
  headers['stripe-signature'] = api.webhooks.generateTestHeaderString({
    payload,
    secret: process.env.STRIPE_WEBHOOK_SECRET,
  });
  assert.equal(await billing.webhook(event, res), 200);
  assert.equal(updates[0].change.$set.subscription.tier, 'pro');
  active = false;
  assert.equal(await billing.webhook(event, res), 200);
  assert.equal(updates[1].change.$set.subscription.tier, 'free');
});
