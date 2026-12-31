const { randomUUID } = require('node:crypto');
const { query } = require('../bd_config/db');

async function first(sql, params) {
  const [row] = await query(sql, params);
  if (!row) return null;
  return {
    ...row,
    favorites: JSON.parse(row.favorites),
    subscription: row.lifetime
      ? { tier: 'pro', status: 'active', provider: 'stripe-lifetime' }
      : JSON.parse(row.subscription),
  };
}

exports.findById = (id) =>
  first(
    'SELECT *, EXISTS(SELECT 1 FROM tilzo_orders WHERE userId=tilzo_users._id AND active=1 AND payment NOT IN (SELECT payment FROM tilzo_reversals)) AS lifetime FROM tilzo_users WHERE _id=?',
    [id],
  );
exports.findByEmail = (email) =>
  first(
    'SELECT *, EXISTS(SELECT 1 FROM tilzo_orders WHERE userId=tilzo_users._id AND active=1 AND payment NOT IN (SELECT payment FROM tilzo_reversals)) AS lifetime FROM tilzo_users WHERE email=?',
    [email],
  );
exports.create = (name, email, hash) =>
  first('INSERT INTO tilzo_users (_id,name,email,passwordHash,createdAt) VALUES (?,?,?,?,?) RETURNING *', [
    randomUUID(),
    name,
    email,
    hash,
    new Date().toISOString(),
  ]);

// Only the verified Google subject can update an existing account.
exports.google = (sub, name, email, picture) => {
  const now = new Date().toISOString();
  return first(
    `INSERT INTO tilzo_users (_id,googleId,name,email,picture,lastGoogleLoginAt,createdAt)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(googleId) DO UPDATE SET
    name=excluded.name,email=excluded.email,picture=excluded.picture,lastGoogleLoginAt=excluded.lastGoogleLoginAt
    RETURNING *`,
    [randomUUID(), sub, name, email, picture, now, now],
  );
};

exports.toggle = (id, slug) =>
  first(
    `UPDATE tilzo_users SET favorites=CASE
  WHEN EXISTS (SELECT 1 FROM json_each(favorites) WHERE value=?)
  THEN json_remove(favorites,(SELECT fullkey FROM json_each(favorites) WHERE value=? LIMIT 1))
  ELSE json_insert(favorites,'$[#]',?) END WHERE _id=? RETURNING *`,
    [slug, slug, slug, id],
  );

exports.claimCustomer = (id, customer) =>
  first('UPDATE tilzo_users SET stripeCustomer=coalesce(stripeCustomer,?) WHERE _id=? RETURNING *', [
    customer,
    id,
  ]);

exports.setSubscription = (customer, subscriptionId, subscription) =>
  query("UPDATE tilzo_users SET stripeSubscription=nullif(?,''),subscription=? WHERE stripeCustomer=?", [
    subscriptionId || '',
    JSON.stringify(subscription),
    customer,
  ]);

exports.recordOrder = async (payment, id, customer, active) => {
  await query(
    `INSERT INTO tilzo_orders(payment,userId,active,purchased)
 SELECT ?, _id, ?, datetime('now') FROM tilzo_users WHERE _id=? AND stripeCustomer=?
 ON CONFLICT(payment) DO UPDATE SET active=min(tilzo_orders.active,excluded.active)`,
    [payment, Number(active), id, customer],
  );
};
exports.revoke = (payment) => query('INSERT OR IGNORE INTO tilzo_reversals(payment) VALUES(?)', [payment]);
