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
    priceLifetime: 5,
    limits: { maxPresets: 200, allowedExports: ['Prompt', 'JSON', 'HTML', 'React', 'Next.js'] },
  },
};
const ready = () =>
  Boolean(
    isDBConnected() &&
    process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_WEBHOOK_SECRET &&
    (process.env.STRIPE_LIFETIME_PRICE_ID || process.env.STRIPE_PRICE_ID) &&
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
    paymentGatewayConfigured: ready() && Boolean(process.env.STRIPE_LIFETIME_PRICE_ID),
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
  await users.setSubscription(customer, sub?.id, {
    provider: 'stripe',
    tier: sub ? 'pro' : 'free',
    status: sub ? 'active' : 'canceled',
    expiresAt: sub ? new Date(expires * 1000) : null,
  });
  return !!sub;
}
async function manage(api, customer) {
  return api.billingPortal.sessions.create({ customer, return_url: base() + '/?billing=return' });
}
async function createCheckoutSession(req, res) {
  if (!ready() || !process.env.STRIPE_LIFETIME_PRICE_ID)
    return res.status(503).json({ error: 'Checkout needs Cloudflare D1 and Stripe configuration.' });
  try {
    const api = stripe(),
      id = String(req.user._id);
    let customer = req.user.stripeCustomer;
    if (!customer) {
      const created = await api.customers.create(
        { email: req.user.email, metadata: { account: id } },
        { idempotencyKey: 'customer-' + id },
      );
      customer = (await User.claimCustomer(id, created.id)).stripeCustomer;
    }
    const active = await api.subscriptions.list({ customer, status: 'all', limit: 100 });
    if (active.data.some((s) => !['canceled', 'incomplete_expired'].includes(s.status))) {
      return res.json({ url: (await manage(api, customer)).url });
    }
    if (req.user.subscription?.provider === 'stripe-lifetime')
      return res.status(409).json({ error: 'Lifetime access is already active.' });
    const pending = await api.checkout.sessions.list({ customer, status: 'open', limit: 10 });
    const existing = pending.data.find(
      (s) =>
        s.mode === 'payment' &&
        s.client_reference_id === id &&
        s.metadata?.plan === process.env.STRIPE_LIFETIME_PRICE_ID,
    );
    if (existing?.url) return res.json({ url: existing.url });
    const price = await api.prices.retrieve(process.env.STRIPE_LIFETIME_PRICE_ID);
    if (!price.active || price.type !== 'one_time' || price.currency !== 'usd' || price.unit_amount !== 500)
      return res.status(503).json({ error: 'Set a one-time USD 5 Stripe price.' });
    const session = await api.checkout.sessions.create(
      {
        mode: 'payment',
        customer,
        client_reference_id: id,
        metadata: { plan: price.id },
        line_items: [{ price: price.id, quantity: 1 }],
        success_url: base() + '/?billing=success',
        cancel_url: base() + '/?billing=cancel',
      },
      { idempotencyKey: 'lifetime-' + id + '-' + Math.floor(Date.now() / 60000) },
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
  const obj = event.data.object;
  try {
    if (
      process.env.STRIPE_LIFETIME_PRICE_ID &&
      ['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type) &&
      obj.mode === 'payment' &&
      obj.metadata?.plan === process.env.STRIPE_LIFETIME_PRICE_ID
    ) {
      const session = await api.checkout.sessions.retrieve(obj.id, {
        expand: ['line_items', 'payment_intent.latest_charge'],
      });
      const item = session.line_items?.data?.[0],
        intent = session.payment_intent,
        charge = intent?.latest_charge;
      if (
        session.status === 'complete' &&
        session.mode === 'payment' &&
        session.payment_status === 'paid' &&
        session.amount_total === 500 &&
        session.currency === 'usd' &&
        session.client_reference_id &&
        session.customer &&
        session.line_items.data.length === 1 &&
        !session.line_items.has_more &&
        item?.quantity === 1 &&
        item.price?.id === (process.env.STRIPE_LIFETIME_PRICE_ID || process.env.STRIPE_PRICE_ID) &&
        intent?.status === 'succeeded' &&
        charge?.paid
      ) {
        await User.recordOrder(
          intent.id,
          session.client_reference_id,
          session.customer,
          !charge.refunded && !charge.disputed,
        );
      }
    } else if (
      (event.type === 'charge.refunded' && obj.refunded) ||
      event.type === 'charge.dispute.created'
    ) {
      if (obj.payment_intent) await User.revoke(obj.payment_intent);
    } else if (
      process.env.STRIPE_PRICE_ID &&
      event.type.startsWith('customer.subscription.') &&
      obj.customer
    ) {
      await reconcile(api, obj.customer);
    }
  } catch {
    return res.sendStatus(503);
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
