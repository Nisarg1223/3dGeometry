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

async function register(req, res) {
  try {
    const { name, email, password } = req.body;
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const passwordHash = hashPassword(password);

    const user = await User.create(name.trim(), cleanEmail, passwordHash);
    return res.status(201).json({ token: signToken(user._id), user: sanitizeUser(user) });
  } catch (err) {
    if (err.code === 'CONFLICT')
      return res.status(409).json({ error: 'An account with this email already exists.' });
    throw err;
  }
}

async function login(req, res) {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const cleanEmail = email.trim().toLowerCase();

  const user = await User.findByEmail(cleanEmail);
  if (!user || !verifyPassword(password, user.passwordHash)) {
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
  login,
  getMe,
  toggleFavoriteComponent,
  sanitizeUser,
  signToken,
};
