const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Webhook } = require('standardwebhooks');
const User = require('../src/model/User');
const billing = require('../src/controller/billingController');

test('Dodo checkout, signed delivery, replay and reversal with D1', async (t) => {
  const { sql } = await require('../fixtures/d1')(t);
  const user = await User.create('Test', 'user@example.org', 'hash');
  const key = 'whsec_' + Buffer.from('fixture-webhook-secret').toString('base64');
  Object.assign(process.env, {
    APP_URL: 'https://example.org',
    DODO_PAYMENTS_ENVIRONMENT: 'test_mode',
    DODO_PAYMENTS_API_KEY: 'fixture',
    DODO_PAYMENTS_WEBHOOK_KEY: key,
    DODO_LIFETIME_PRODUCT_ID: 'pdt_once',
  });
  const price = { type: 'one_time_price', currency: 'USD', price: 500 };
  const payment = {
    payment_id: 'pay_once',
    checkout_session_id: 'cks_once',
    status: 'succeeded',
    product_cart: [{ product_id: 'pdt_once', quantity: 1 }],
    total_amount: 530,
    tax: 30,
    currency: 'USD',
  };
  let checkout;
  const dbFetch = global.fetch;
  t.mock.method(global, 'fetch', async (url, options) => {
    if (String(url).startsWith('https://api.cloudflare.com/')) return dbFetch(url, options);
    assert.equal(new URL(url).origin, 'https://test.dodopayments.com');
    switch (new URL(url).pathname) {
      case '/products/pdt_once':
        return Response.json({ price });
      case '/checkouts':
        checkout = JSON.parse(options.body);
        return Response.json({ session_id: 'cks_once', checkout_url: 'https://checkout.example.org/' });
      case '/payments/pay_once':
        return Response.json(payment);
      default:
        throw new Error('Unexpected Dodo request');
    }
  });
  const res = { status: (s) => ({ json: () => s }), json: (data) => data, sendStatus: (s) => s };
  const buy = (effectiveTier = 'free') => billing.createCheckoutSession({ user, effectiveTier }, res);
  assert.equal(await buy('pro'), 409);
  price.price = 100;
  assert.equal(await buy(), 503);
  price.price = 500;
  assert.equal((await buy()).url, 'https://checkout.example.org/');
  assert.deepEqual(checkout.product_cart, payment.product_cart);
  assert.equal(checkout.customer.email, user.email);
  assert.equal(checkout.return_url, 'https://example.org/?billing=return');

  const send = (type, valid = true, data = {}) => {
    const body = JSON.stringify({ type, data: { payment_id: payment.payment_id, ...data } });
    const now = new Date();
    const headers = {
      'webhook-id': 'msg_fixture',
      'webhook-timestamp': String(Math.floor(now.getTime() / 1000)),
      'webhook-signature': valid ? new Webhook(key).sign('msg_fixture', now, body) : 'bad',
    };
    return billing.webhook({ headers, body: Buffer.from(body) }, res);
  };
  const tier = async () => (await User.findById(user._id)).subscription.tier;
  assert.equal(await send('payment.succeeded', false), 400);
  for (const change of [
    { total_amount: 1 },
    { currency: 'EUR' },
    { status: 'failed' },
    { checkout_session_id: 'unknown' },
    { product_cart: [{ product_id: 'pdt_other', quantity: 1 }] },
  ]) {
    const original = { ...payment };
    Object.assign(payment, change);
    assert.equal(await send('payment.succeeded'), 200);
    assert.equal(await tier(), 'free');
    Object.assign(payment, original);
  }
  assert.equal(await send('payment.succeeded'), 200);
  assert.equal(await send('payment.succeeded'), 200);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM tilzo_orders').get().n, 1);
  assert.equal(await tier(), 'pro');
  assert.equal(await send('refund.succeeded', true, { is_partial: true }), 200);
  assert.equal(await tier(), 'pro');
  assert.equal(await send('refund.succeeded', true, { is_partial: false }), 200);
  assert.equal(await send('payment.succeeded'), 200);
  assert.equal(await tier(), 'free');
  payment.payment_id = 'pay_dispute';
  assert.equal(await send('dispute.opened'), 200);
  assert.ok(sql.prepare("SELECT 1 FROM tilzo_reversals WHERE payment='pay_dispute'").get());
});
