const express = require('express');
const cors = require('cors');
const componentRoutes = require('./router/componentRoutes');
const { isDBConnected } = require('./bd_config/db');

const app = express();
app.use('/auth/google', require('./router/google'));

app.use(cors({ origin: process.env.APP_URL ? new URL(process.env.APP_URL).origin : true }));
app.post(
  '/api/billing/webhook',
  express.raw({ type: 'application/json' }),
  require('./controller/billingController').webhook,
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    dbConnected: isDBConnected(),
  });
});

app.use(
  '/api',
  (req, res, next) => {
    if (process.env.NODE_ENV === 'production' && !isDBConnected())
      return res.status(503).json({ error: 'Database unavailable.' });
    next();
  },
  componentRoutes,
);

module.exports = app;
