const { query } = require('../bd_config/db');
const path = require('node:path');
let catalog;
exports.count = async (req, res) => {
  const { id, action } = req.body || {};
  catalog ||= require(path.resolve(__dirname, '../../private-exports/manifest.json'));
  if (
    typeof id !== 'string' ||
    !Object.hasOwn(catalog, id) ||
    !['view', 'html', 'next', 'react', 'json'].includes(action)
  )
    return res.sendStatus(400);
  await query(
    "INSERT INTO tilzo_events(day,template,action) VALUES(date('now'),?,?) ON CONFLICT(day,template,action) DO UPDATE SET total=total+1",
    [id, action],
  );
  res.sendStatus(204);
};
exports.store = async (_, res) => {
  const [popular, reviews] = await Promise.all([
    query(
      "SELECT template FROM tilzo_events WHERE day>=date('now','-29 days') AND action='view' GROUP BY template ORDER BY SUM(total) DESC LIMIT 10",
    ),
    query(
      'SELECT alias,stars,body FROM tilzo_reviews r WHERE EXISTS (SELECT 1 FROM tilzo_orders o WHERE o.userId=r.userId AND o.active=1 AND o.payment NOT IN (SELECT payment FROM tilzo_reversals)) ORDER BY posted DESC LIMIT 12',
    ),
  ]);
  res.json({ popular: popular.map((r) => r.template), reviews });
};
exports.review = async (req, res) => {
  if (req.user.subscription.provider !== 'stripe-lifetime') return res.sendStatus(403);
  const { alias, stars, body } = req.body || {};
  if (
    typeof alias !== 'string' ||
    !alias.trim() ||
    alias.length > 30 ||
    typeof body !== 'string' ||
    body.trim().length < 10 ||
    body.length > 350 ||
    !Number.isInteger(stars) ||
    stars < 1 ||
    stars > 5
  )
    return res.status(400).json({ error: 'Use a display name, 1–5 stars and 10–350 characters.' });
  await query(
    "INSERT INTO tilzo_reviews(userId,alias,stars,body,posted) VALUES(?,?,?,?,datetime('now')) ON CONFLICT(userId) DO UPDATE SET alias=excluded.alias,stars=excluded.stars,body=excluded.body,posted=excluded.posted",
    [req.user.id, alias.trim(), stars, body.trim()],
  );
  res.json({ ok: true });
};
exports.remove = async (req, res) => {
  await query('DELETE FROM tilzo_reviews WHERE userId=?', [req.user.id]);
  res.json({ ok: true });
};
