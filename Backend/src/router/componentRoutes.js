const express = require('express');
const {
  listProjects,
  createProject,
  listPresets,
  savePreset,
  updatePreset,
  duplicatePreset,
  deletePreset,
} = require('../controller/componentController');
const {
  register,
  verifyEmail,
  resend,
  login,
  getMe,
  toggleFavoriteComponent,
} = require('../controller/authController');
const { getBillingStatus, createCheckoutSession } = require('../controller/billingController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();
const store = require('../controller/store');
router.get('/store', store.store);
router.post('/events', store.count);
router.put('/review', requireAuth, store.review);
router.delete('/review', requireAuth, store.remove);
router.get('/exports/:id/:format', optionalAuth, require('../controller/exports'));

// Authentication
router.post('/auth/google/exchange', require('../controller/googleHandoff').exchange);
router.post('/auth/register', register);
router.post('/auth/resend', resend);
router.post('/auth/verify-email', verifyEmail);
router.post('/auth/login', login);
router.get('/auth/me', requireAuth, getMe);
router.post('/auth/favorites/:slug', requireAuth, toggleFavoriteComponent);

// User Projects & Saved Presets (Protected)
router.get('/projects', requireAuth, listProjects);
router.post('/projects', requireAuth, createProject);
router.get('/presets', requireAuth, listPresets);
router.post('/presets', requireAuth, savePreset);
router.patch('/presets/:id', requireAuth, updatePreset);
router.post('/presets/:id/duplicate', requireAuth, duplicatePreset);
router.delete('/presets/:id', requireAuth, deletePreset);

// Billing & Entitlements
router.get('/billing/status', optionalAuth, getBillingStatus);
router.post('/billing/checkout', requireAuth, createCheckoutSession);

module.exports = router;
