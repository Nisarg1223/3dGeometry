const { randomBytes } = require('node:crypto');
const { Passport } = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { Router } = require('express');
const { OAuth2Client } = require('google-auth-library');
const { JWT_SECRET } = require('../middleware/authMiddleware');
const { signToken } = require('../controller/authController');
const db = require('../bd_config/db');
const User = require('../model/User');

const passport = new Passport();
const router = Router();
router.use(passport.initialize());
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

// Passport generates the PKCE verifier. Keep it in the signed callback cookie
// so no server-side Passport session is needed.
const stateStore = {
  store(req, codeVerifier, _state, _meta, done) {
    const state = random();
    req.res.cookie(
      cookie,
      { state, codeVerifier, nonce: req.googleNonce, expires: Date.now() + 600000 },
      {
        path,
        httpOnly: true,
        sameSite: 'lax',
        signed: true,
        maxAge: 600000,
        secure: process.env.NODE_ENV === 'production' || process.env.GOOGLE_CALLBACK_URL.startsWith('https:'),
      },
    );
    done(null, state);
  },
  verify(req, state, done) {
    const flow = req.signedCookies[cookie];
    if (!flow || !flow.state || flow.state !== state || !(flow.expires > Date.now()))
      return done(null, false);
    done(null, flow.codeVerifier);
  },
};

class GoogleSignIn extends GoogleStrategy {
  authorizationParams(options) {
    return { ...super.authorizationParams(options), nonce: options.nonce };
  }
}

// Passport supplies both token slots. Only the signed ID token is used.
const verifier = new OAuth2Client();
async function verifyGoogle(req, _access, _unused, params, _profile, done) {
  try {
    const ticket = await verifier.verifyIdToken({
      idToken: params.id_token,
      audience: process.env.CLIENT_ID,
    });
    const profile = ticket.getPayload();
    if (
      !profile.nonce ||
      profile.nonce !== req.signedCookies[cookie].nonce ||
      !profile.sub ||
      !profile.email ||
      profile.email_verified !== true
    )
      return done(null, false);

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
    done(null, user);
  } catch (error) {
    done(error);
  }
}

let configured = false;
router.use((req, res, next) => {
  res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  const { CLIENT_ID, CLIENT_SECRET, GOOGLE_CALLBACK_URL } = process.env;
  if (!CLIENT_ID || !CLIENT_SECRET || !GOOGLE_CALLBACK_URL)
    return finish(res, { error: 'Google sign-in is not configured.' });
  if (!db.isDBConnected())
    return finish(res, { error: 'The account database is unavailable. Try again later.' });
  if (!configured) {
    passport.use(
      new GoogleSignIn(
        {
          clientID: CLIENT_ID,
          clientSecret: CLIENT_SECRET,
          callbackURL: GOOGLE_CALLBACK_URL,
          passReqToCallback: true,
          skipUserProfile: true,
          pkce: 'S256',
          store: stateStore,
        },
        verifyGoogle,
      ),
    );
    configured = true;
  }
  next();
});

router.get('/', (req, res, next) => {
  if (req.query.code || req.query.error) return finish(res, { error: 'Invalid sign-in request.' });
  req.googleNonce = random();
  return passport.authenticate('google', {
    session: false,
    scope: ['openid', 'email', 'profile'],
    accessType: 'online',
    prompt: 'select_account',
    nonce: req.googleNonce,
  })(req, res, next);
});

router.get('/callback', (req, res, next) => {
  res.clearCookie(cookie, { path });
  if (req.query.error || typeof req.query.code !== 'string' || !req.query.code)
    return finish(res, { error: 'Google sign-in was canceled.' });

  return passport.authenticate('google', { session: false }, (err, user, _info, status) => {
    if (status === 403) return finish(res, { error: 'Sign-in expired. Please try again.' });
    if (err)
      return finish(res, {
        error:
          err.code === 11000
            ? 'This email already has an account. Use your original sign-in method.'
            : 'Google sign-in failed. Please try again.',
      });
    if (!user) return finish(res, { error: 'Google could not verify this account.' });
    return finish(res, { token: signToken(user._id) });
  })(req, res, next);
});

module.exports = router;
