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
    STRIPE_LIFETIME_PRICE_ID: 'price_once',
  });
  const api = new Stripe(process.env.STRIPE_SECRET_KEY);
  const { mock } = t;
  mock.method(storage, 'isDBConnected', () => true);
  let updates = [],
    active = false;
  mock.method(User, 'setSubscription', async (customer, id, subscription) => {
    updates.push(subscription);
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
    unit_amount: 500,
    active: true,
    type: 'one_time',
    recurring: null,
  }));
  mock.method(api.checkout.sessions, 'list', async () => ({ data: [] }));
  mock.method(api.checkout.sessions, 'create', async (data) => {
    assert.equal(data.mode, 'payment');
    assert.equal(data.customer, 'cus_fixture');
    assert.deepEqual(data.line_items, [{ price: 'price_once', quantity: 1 }]);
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
  assert.equal(updates[0].tier, 'pro');
  active = false;
  assert.equal(await billing.webhook(event, res), 200);
  assert.equal(updates[1].tier, 'free');

  const grants = mock.method(User, 'recordOrder', async () => {});
  const revoked = mock.method(User, 'revoke', async () => {});
  const session = {
    mode: 'payment',
    status: 'complete',
    payment_status: 'paid',
    currency: 'usd',
    amount_total: 500,
    client_reference_id: 'member',
    customer: 'cus_fixture',
    payment_intent: { id: 'pi_one', status: 'succeeded', latest_charge: { paid: true } },
    line_items: { data: [{ quantity: 1, price: { id: 'price_once' } }] },
  };
  mock.method(api.checkout.sessions, 'retrieve', async () => session);
  async function signed(type, object) {
    const payload = JSON.stringify({ type, data: { object } });
    const signature = api.webhooks.generateTestHeaderString({
      payload,
      secret: process.env.STRIPE_WEBHOOK_SECRET,
    });
    assert.equal(
      await billing.webhook({ headers: { 'stripe-signature': signature }, body: Buffer.from(payload) }, res),
      200,
    );
  }
  const checkout = { mode: 'payment', id: 'cs_1', metadata: { plan: 'price_once' } };
  session.amount_total = 400;
  await signed('checkout.session.completed', checkout);
  assert.equal(grants.mock.callCount(), 0);
  session.amount_total = 500;
  await signed('checkout.session.completed', checkout);
  assert.deepEqual(grants.mock.calls[0].arguments, ['pi_one', 'member', 'cus_fixture', true]);
  await signed('charge.refunded', { payment_intent: 'pi_one', refunded: true });
  assert.deepEqual(revoked.mock.calls[0].arguments, ['pi_one']);
});
