const { randomBytes } = require('node:crypto');
const { Router } = require('express');
const { OAuth2Client } = require('google-auth-library');
const { JWT_SECRET } = require('../middleware/authMiddleware');
const { signToken } = require('../controller/authController');
const db = require('../bd_config/db');
const User = require('../model/User');

const router = Router();
router.use(require('cookie-parser')(JWT_SECRET));
const cookie = 'geomotion_google';
const path = '/auth/google/callback';
const random = () => randomBytes(32).toString('base64url');

// Only the editor origin receives the app session. Never put credentials in a URL.
function finish(res, result) {
  const origin = new URL(process.env.APP_URL || 'http://localhost:5173').origin;
  const nonce = random();
  res.set(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'; script-src 'nonce-" + nonce + "'",
  );
  const message = JSON.stringify({ type: 'geomotion-google', ...result }).replaceAll('<', '\\u003c');
  res.send(`<!doctype html><title>Tilzo Labs</title>
    <p>Return to Tilzo Labs. If sign-in did not finish, close this tab and try again.</p>
    <script nonce="${nonce}">
      if (window.opener) {
        window.opener.postMessage(${message}, ${JSON.stringify(origin)});
        window.close();
      }
    </script>`);
}

router.use((req, res, next) => {
  res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  const { CLIENT_ID, CLIENT_SECRET, GOOGLE_CALLBACK_URL } = process.env;
  if (!CLIENT_ID || !CLIENT_SECRET || !GOOGLE_CALLBACK_URL)
    return finish(res, { error: 'Google sign-in is not configured.' });
  if (!db.isDBConnected())
    return finish(res, { error: 'The account database is unavailable. Try again later.' });
  res.locals.client = new OAuth2Client(CLIENT_ID, CLIENT_SECRET, GOOGLE_CALLBACK_URL);
  next();
});

router.get('/', async (req, res) => {
  const { client } = res.locals;
  const state = random();
  const nonce = random();
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  res.cookie(
    cookie,
    { state, nonce, codeVerifier, expires: Date.now() + 600000 },
    {
      path,
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 600000,
      signed: true,
      secure: process.env.NODE_ENV === 'production' || process.env.GOOGLE_CALLBACK_URL.startsWith('https:'),
    },
  );
  res.redirect(
    client.generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      prompt: 'select_account',
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    }),
  );
});

router.get('/callback', async (req, res) => {
  const flow = req.signedCookies[cookie];
  res.clearCookie(cookie, { path });
  if (!flow || flow.expires <= Date.now() || !flow.state || flow.state !== req.query.state)
    return finish(res, { error: 'Sign-in expired. Please try again.' });
  if (req.query.error || typeof req.query.code !== 'string')
    return finish(res, { error: 'Google sign-in was canceled.' });

  try {
    const { client } = res.locals;
    const { tokens } = await client.getToken({ code: req.query.code, codeVerifier: flow.codeVerifier });
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: process.env.CLIENT_ID });
    const profile = ticket.getPayload();
    if (profile.nonce !== flow.nonce || !profile.sub || !profile.email || profile.email_verified !== true)
      return finish(res, { error: 'Google could not verify this account.' });

    // A matching email alone never authorizes access to an existing password account.
    await User.init();
    const user = await User.findOneAndUpdate(
      { googleId: profile.sub },
      {
        $set: {
          name: profile.name?.trim() || profile.email.split('@')[0],
          email: profile.email.trim().toLowerCase(),
          picture: profile.picture || '',
          lastGoogleLoginAt: new Date(),
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
    );
    return finish(res, { token: signToken(user._id) });
  } catch (err) {
    return finish(res, {
      error:
        err.code === 11000
          ? 'This email already has an account. Use your original sign-in method.'
          : 'Google sign-in failed. Please try again.',
    });
  }
});

module.exports = router;
