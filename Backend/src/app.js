const express = require('express');
const cors = require('cors');
const componentRoutes = require('./router/componentRoutes');
const { isDBConnected, health, getDatabaseHint } = require('./bd_config/db');

const app = express();
app.use('/auth/google', require('./router/google'));

app.use(cors({ origin: process.env.APP_URL ? new URL(process.env.APP_URL).origin : true }));
app.post(
  '/api/billing/webhook',
  express.raw({ type: 'application/json' }),
  require('./controller/billingController').webhook,
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (req, res) => {
  const dbConnected = await health();
  res.set('Cache-Control', 'no-store').json({
    status: dbConnected ? 'ok' : 'degraded',
    database: 'D1',
    dbConnected,
    databaseHint: !dbConnected && process.env.NODE_ENV !== 'production' ? getDatabaseHint() : undefined,
  });
});

app.use(
  '/api',
  (req, res, next) => {
    if (!isDBConnected() && !req.path.startsWith('/exports/') && req.path !== '/billing/status')
      return res.status(503).json({ error: 'Database unavailable.' });
    next();
  },
  componentRoutes,
);

app.use((err, req, res, next) => {
  if (err.message !== 'D1 unavailable') return next(err);
  res.status(503).json({ error: 'Database unavailable.' });
});

module.exports = app;
