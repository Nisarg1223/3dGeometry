const Stripe = require('stripe');
const { isDBConnected } = require('../bd_config/db');
const User = require('../model/User');
const { getEffectiveTier } = require('../middleware/authMiddleware');
const PLANS = {
  free: {
    id: 'free',
    name: 'Tilzo Labs Free',
    priceMonthly: 0,
    limits: { maxPresets: 5, allowedExports: ['Prompt', 'JSON', 'Sample HTML'] },
  },
  pro: {
    id: 'pro',
    name: 'Tilzo Labs Pro',
    priceMonthly: 19,
    limits: { maxPresets: 200, allowedExports: ['Prompt', 'JSON', 'HTML', 'React', 'Next.js'] },
  },
};
const ready = () =>
  Boolean(
    isDBConnected() &&
    process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_WEBHOOK_SECRET &&
    process.env.STRIPE_PRICE_ID &&
    process.env.APP_URL,
  );
const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY);
const base = () => new URL(process.env.APP_URL).origin;
function getBillingStatus(req, res) {
  const tier = req.effectiveTier || 'free';
  res.json({
    tier,
    plan: PLANS[tier],
    plans: PLANS,
    paymentGatewayConfigured: ready(),
    customer: !!req.user?.stripeCustomer,
  });
}
// Read current provider state on every delivery, including retries and out-of-order events.
async function reconcile(api, customer, users = User) {
  const { data } = await api.subscriptions.list({ customer, status: 'active', limit: 100 });
  const sub = data.find((s) => s.items.data.some((i) => i.price.id === process.env.STRIPE_PRICE_ID));
  const item = sub?.items.data.find((i) => i.price.id === process.env.STRIPE_PRICE_ID);
  const expires = item?.current_period_end || sub?.current_period_end;
  if (sub && !expires) throw new Error('Missing billing period');
  await users.updateOne(
    { stripeCustomer: customer },
    {
      $set: {
        stripeSubscription: sub?.id || null,
        subscription: {
          provider: 'stripe',
          tier: sub ? 'pro' : 'free',
          status: sub ? 'active' : 'canceled',
          expiresAt: sub ? new Date(expires * 1000) : null,
        },
      },
    },
  );
  return !!sub;
}
async function manage(api, customer) {
  return api.billingPortal.sessions.create({ customer, return_url: base() + '/?billing=return' });
}
async function createCheckoutSession(req, res) {
  if (!ready()) return res.status(503).json({ error: 'Checkout needs MongoDB and Stripe configuration.' });
  try {
    const api = stripe(),
      id = String(req.user._id);
    let customer = req.user.stripeCustomer;
    if (!customer) {
      const created = await api.customers.create(
        { email: req.user.email, metadata: { account: id } },
        { idempotencyKey: 'customer-' + id },
      );
      const owner = await User.findOneAndUpdate(
        { _id: id, stripeCustomer: null },
        { $set: { stripeCustomer: created.id } },
        { new: true },
      );
      customer = owner?.stripeCustomer || (await User.findById(id)).stripeCustomer;
    }
    const active = await api.subscriptions.list({ customer, status: 'all', limit: 100 });
    if (active.data.some((s) => !['canceled', 'incomplete_expired'].includes(s.status))) {
      return res.json({ url: (await manage(api, customer)).url });
    }
    const pending = await api.checkout.sessions.list({ customer, status: 'open', limit: 10 });
    const existing = pending.data.find(
      (s) =>
        s.mode === 'subscription' &&
        s.client_reference_id === id &&
        s.metadata?.plan === process.env.STRIPE_PRICE_ID,
    );
    if (existing?.url) return res.json({ url: existing.url });
    const price = await api.prices.retrieve(process.env.STRIPE_PRICE_ID);
    if (
      price.currency !== 'usd' ||
      price.unit_amount !== PLANS.pro.priceMonthly * 100 ||
      price.recurring?.interval !== 'month' ||
      price.recurring.interval_count !== 1 ||
      price.recurring.usage_type !== 'licensed'
    )
      return res.status(503).json({ error: 'Stripe price does not match the monthly plan.' });
    const session = await api.checkout.sessions.create(
      {
        mode: 'subscription',
        customer,
        client_reference_id: id,
        metadata: { plan: price.id },
        line_items: [{ price: price.id, quantity: 1 }],
        success_url: base() + '/?billing=success',
        cancel_url: base() + '/?billing=cancel',
      },
      { idempotencyKey: 'checkout-' + id + '-' + Math.floor(Date.now() / 60000) },
    );
    return res.json({ url: session.url });
  } catch {
    return res.status(502).json({ error: 'Could not open Stripe Checkout. Please try again.' });
  }
}
async function portal(req, res) {
  if (!ready() || !req.user.stripeCustomer)
    return res.status(409).json({ error: 'No connected billing account.' });
  try {
    res.json({ url: (await manage(stripe(), req.user.stripeCustomer)).url });
  } catch {
    res.status(502).json({ error: 'Billing portal unavailable.' });
  }
}
async function webhook(req, res) {
  if (!ready()) return res.sendStatus(503);
  let event;
  const api = stripe();
  try {
    event = api.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return res.sendStatus(400);
  }
  if (
    /^(customer\.subscription\.|invoice\.(paid|payment_failed)|checkout\.session\.completed)/.test(event.type)
  ) {
    try {
      await reconcile(api, event.data.object.customer);
    } catch {
      return res.sendStatus(503);
    }
  }
  return res.sendStatus(200);
}
module.exports = {
  PLANS,
  getBillingStatus,
  createCheckoutSession,
  portal,
  webhook,
  reconcile,
  getEffectiveTier,
};
