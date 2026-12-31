const { rateLimit } = require('express-rate-limit');

function limit(max, windowMs) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait before trying again.' },
  });
}

module.exports = function security(app) {
  app.disable('x-powered-by');
  // Only enable behind a trusted ingress that overwrites forwarding headers.
  if (process.env.TRUSTED_PROXY_IPS) app.set('trust proxy', process.env.TRUSTED_PROXY_IPS);
  app.use((req, res, next) => {
    res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });
  app.use(
    ['/api/auth/login', '/api/auth/register', '/api/auth/resend', '/api/auth/verify-email'],
    limit(20, 15 * 60000),
  );
  app.use(['/auth/google', '/api/auth/google/exchange'], limit(60, 5 * 60000));
  app.use(['/api/store', '/api/events', '/api/review'], limit(90, 60000));
  app.use('/api/exports', limit(30, 60000));
  app.use('/api/billing/checkout', limit(10, 60000));
};
