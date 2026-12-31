const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../model/User');
const { JWT_SECRET, getEffectiveTier } = require('../middleware/authMiddleware');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = (stored || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// Fixed lifetime from sign-in, independent of Google consent and subscription expiry.
const SESSION_SECONDS = 7 * 24 * 60 * 60;

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, JWT_SECRET, { expiresIn: SESSION_SECONDS });
}

function sanitizeUser(u) {
  return {
    id: String(u._id || u.id),
    name: u.name,
    email: u.email,
    picture: u.picture,
    subscription: {
      tier: getEffectiveTier(u),
      status: u.subscription?.status || 'active',
      expiresAt: u.subscription?.expiresAt || null,
      provider: u.subscription?.provider || 'geokit-billing',
    },
    favorites: u.favorites || [],
    createdAt: u.createdAt,
  };
}

const mail = require('../verificationMail');
const { query } = require('../bd_config/db');
const digest = (value) => crypto.createHash('sha256').update(value).digest('base64url');
const secret = () => crypto.randomBytes(32).toString('base64url');
const valid = (value) => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
const lifetime = 30 * 60000;
const wait = 60000;
const invalid = (res) =>
  res
    .status(410)
    .json({ error: 'This link has expired or was already used. Sign in or create your account again.' });
const limited = (res) =>
  res.status(429).json({ error: 'Please wait one minute before requesting another email.' });

async function deliver(res, email, ticket, browser, previous) {
  const code = await mail.send(email, ticket);
  if (code) {
    // Keep a previously delivered link usable if its replacement couldn't be sent.
    if (previous)
      await query('UPDATE tilzo_pending_accounts SET digest=?,sentAt=?,expiresAt=? WHERE digest=?', [
        previous.digest,
        previous.sentAt,
        previous.expiresAt,
        digest(ticket),
      ]);
    else await query('DELETE FROM tilzo_pending_accounts WHERE digest=?', [digest(ticket)]);
    return mail.report(res, code);
  }
  return res.status(202).json({ email, browser });
}

async function register(req, res) {
  const { name, email, password } = req.body || {};
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 100 ||
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^([^\s@]+)@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    /[<>,;"]/.test(email) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 256
  )
    return res
      .status(400)
      .json({ error: 'Enter your full name, a valid email and a password of 8–256 characters.' });
  const { code } = mail.settings();
  if (code) return mail.report(res, code);
  const clean = email.trim().toLowerCase();
  if (await User.findByEmail(clean))
    return res
      .status(409)
      .json({ error: 'This email already has an account. Use your original sign-in method.' });
  const now = Date.now(),
    ticket = secret(),
    browser = secret();
  await query('DELETE FROM tilzo_pending_accounts WHERE expiresAt<=?', [now]);
  const [created] = await query(
    `INSERT INTO tilzo_pending_accounts(email,name,passwordHash,digest,browserDigest,sentAt,expiresAt)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name,passwordHash=excluded.passwordHash,
    digest=excluded.digest,browserDigest=excluded.browserDigest,sentAt=excluded.sentAt,expiresAt=excluded.expiresAt
    WHERE sentAt<=? RETURNING email`,
    [
      clean,
      name.trim(),
      hashPassword(password),
      digest(ticket),
      digest(browser),
      now,
      now + lifetime,
      now - wait,
    ],
  );
  if (!created) return limited(res);
  return deliver(res, clean, ticket, browser);
}

async function resend(req, res) {
  const { code } = mail.settings();
  if (code) return mail.report(res, code);
  const browser = req.body?.browser;
  if (!valid(browser)) return invalid(res);
  const now = Date.now(),
    ticket = secret();
  const [pending] = await query(
    'SELECT email,sentAt,digest,expiresAt FROM tilzo_pending_accounts WHERE browserDigest=? AND expiresAt>?',
    [digest(browser), now],
  );
  if (!pending) return invalid(res);
  if (pending.sentAt > now - wait) return limited(res);
  const [updated] = await query(
    `UPDATE tilzo_pending_accounts SET digest=?,sentAt=?,expiresAt=?
    WHERE browserDigest=? AND sentAt<=? AND expiresAt>? RETURNING email`,
    [digest(ticket), now, now + lifetime, digest(browser), now - wait, now],
  );
  if (!updated) return limited(res);
  return deliver(res, updated.email, ticket, browser, pending);
}

async function verifyEmail(req, res) {
  const { ticket, browser, password } = req.body || {};
  if (!valid(ticket)) return invalid(res);
  const key = digest(ticket);
  const [pending] = await query(
    'SELECT browserDigest,passwordHash FROM tilzo_pending_accounts WHERE digest=? AND expiresAt>?',
    [key, Date.now()],
  );
  if (!pending) return invalid(res);
  // Email scanners and other browsers don't hold the signup browser's secret.
  if (!valid(browser) || digest(browser) !== pending.browserDigest) {
    if (
      typeof password !== 'string' ||
      password.length > 256 ||
      !verifyPassword(password, pending.passwordHash)
    )
      return res.status(401).json({
        code: 'PASSWORD_REQUIRED',
        error: password
          ? 'Incorrect password. Please try again.'
          : 'Confirm the password you chose when signing up.',
      });
  }
  const user = await User.activate(key);
  if (!user) return invalid(res);
  await query('DELETE FROM tilzo_pending_accounts WHERE digest=?', [key]);
  return res.json({ token: signToken(user._id), user: sanitizeUser(user) });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const cleanEmail = email.trim().toLowerCase();

  const user = await User.findByEmail(cleanEmail);
  if (!user?.passwordHash || password.length > 256 || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signToken(user._id || user.id);
  return res.json({ token, user: sanitizeUser(user) });
}

async function getMe(req, res) {
  res.set('Cache-Control', 'no-store');
  return res.json({
    user: sanitizeUser(req.user),
    sessionMsRemaining: Math.max(0, req.user.sessionExpiresAt - Date.now()),
  });
}

async function toggleFavoriteComponent(req, res) {
  const user = await User.toggle(req.user.id, req.params.slug);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ favorites: user.favorites });
}

module.exports = {
  register,
  resend,
  verifyEmail,
  login,
  getMe,
  toggleFavoriteComponent,
  sanitizeUser,
  signToken,
};
