const { createHash, randomBytes } = require('node:crypto');
const mongoose = require('mongoose');
const { signToken } = require('./authController');

const Ticket = mongoose.model(
  'GoogleTicket',
  new mongoose.Schema({
    _id: String,
    challenge: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  }),
);
const digest = (value) => createHash('sha256').update(value).digest('base64url');
const valid = (value) => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);

// The fragment holds a one-use ticket. Only the initiating tab has its verifier.
function finish(res, result) {
  const target = new URL(process.env.APP_URL || 'http://localhost:5173');
  target.hash = 'google=' + encodeURIComponent(result);
  return res.redirect(303, target.href);
}

async function issue(res, userId, challenge) {
  const ticket = randomBytes(32).toString('base64url');
  await Ticket.create({ _id: digest(ticket), challenge, userId, expiresAt: new Date(Date.now() + 90000) });
  return finish(res, ticket);
}

async function exchange(req, res) {
  res.set('Cache-Control', 'no-store');
  const { ticket, verifier } = req.body || {};
  if (!valid(ticket) || !valid(verifier)) return res.status(400).json({ error: 'Invalid Google sign-in.' });
  try {
    const match = await Ticket.findOneAndDelete({
      _id: digest(ticket),
      challenge: digest(verifier),
      expiresAt: { $gt: new Date() },
    });
    if (!match) return res.status(401).json({ error: 'Sign-in expired. Please try again.' });
    return res.json({ token: signToken(match.userId) });
  } catch {
    return res.status(503).json({ error: 'Could not complete Google sign-in. Please try again.' });
  }
}

module.exports = { valid, finish, issue, exchange };
