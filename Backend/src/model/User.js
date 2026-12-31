const { randomUUID } = require('node:crypto');
const { query } = require('../bd_config/db');

async function first(sql, params) {
  const [row] = await query(sql, params);
  if (!row) return null;
  return {
    ...row,
    favorites: JSON.parse(row.favorites),
    subscription: row.lifetime
      ? { tier: 'pro', status: 'active', provider: 'lifetime' }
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

exports.saveCheckout = (session, user, product) =>
  query('INSERT INTO tilzo_dodo_checkouts(sessionId,userId,productId) VALUES (?,?,?)', [
    session,
    user,
    product,
  ]);

// Only a session created by this server can authorize a purchase. Retries cannot
// reassign an order or undo an earlier reversal.
exports.recordOrder = (payment, session, product) =>
  query(
    `INSERT INTO tilzo_orders(payment,userId,active,purchased)
     SELECT ?,userId,1,datetime('now') FROM tilzo_dodo_checkouts WHERE sessionId=? AND productId=?
     ON CONFLICT(payment) DO NOTHING`,
    [payment, session, product],
  );
exports.revoke = (payment) => query('INSERT OR IGNORE INTO tilzo_reversals(payment) VALUES(?)', [payment]);

// Only the insert that wins the unique email constraint may issue a session.
// The digest and expiry are checked again at insertion to cover concurrent resends.
exports.activate = (digest) =>
  first(
    `INSERT INTO tilzo_users (_id,name,email,passwordHash,createdAt)
     SELECT ?,name,email,passwordHash,? FROM tilzo_pending_accounts
     WHERE digest=? AND expiresAt>? ON CONFLICT(email) DO NOTHING RETURNING *`,
    [randomUUID(), new Date().toISOString(), digest, Date.now()],
  );
