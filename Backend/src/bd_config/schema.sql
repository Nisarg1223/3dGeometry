CREATE TABLE IF NOT EXISTS tilzo_users (
  _id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  passwordHash TEXT,
  googleId TEXT UNIQUE,
  picture TEXT,
  lastGoogleLoginAt TEXT,
  favorites TEXT NOT NULL DEFAULT '[]',
  subscription TEXT NOT NULL DEFAULT '{"tier":"free","status":"active"}',
  createdAt TEXT NOT NULL,
  CHECK (passwordHash IS NOT NULL OR googleId IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS tilzo_tickets (
  digest TEXT PRIMARY KEY NOT NULL,
  challenge TEXT NOT NULL,
  userId TEXT NOT NULL REFERENCES tilzo_users(_id),
  expiresAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tilzo_expiry ON tilzo_tickets(expiresAt);
CREATE TABLE IF NOT EXISTS tilzo_projects (
  _id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES tilzo_users(_id),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  createdAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tilzo_projects_owner ON tilzo_projects(userId, createdAt);
CREATE TABLE IF NOT EXISTS tilzo_presets (
  _id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES tilzo_users(_id),
  projectId TEXT NOT NULL,
  componentSlug TEXT NOT NULL,
  title TEXT NOT NULL,
  isFavorite INTEGER NOT NULL DEFAULT 0,
  config TEXT NOT NULL,
  prompt TEXT NOT NULL,
  createdAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tilzo_presets_owner ON tilzo_presets(userId, createdAt);
CREATE TABLE IF NOT EXISTS tilzo_orders (
 payment TEXT PRIMARY KEY NOT NULL,
 userId TEXT NOT NULL REFERENCES tilzo_users(_id),
 active INTEGER NOT NULL,
 purchased TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tilzo_orders_owner ON tilzo_orders(userId,active);
CREATE TABLE IF NOT EXISTS tilzo_reviews (
 userId TEXT PRIMARY KEY REFERENCES tilzo_users(_id),
 alias TEXT NOT NULL,
 stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
 body TEXT NOT NULL,
 posted TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tilzo_events (
 day TEXT NOT NULL,
 template TEXT NOT NULL,
 action TEXT NOT NULL,
 total INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(day,template,action)
);
CREATE TABLE IF NOT EXISTS tilzo_reversals (payment TEXT PRIMARY KEY NOT NULL);
CREATE TABLE IF NOT EXISTS tilzo_dodo_checkouts (
  sessionId TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES tilzo_users(_id),
  productId TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tilzo_pending_accounts (
  email TEXT PRIMARY KEY NOT NULL COLLATE NOCASE,
  name TEXT NOT NULL,
  passwordHash TEXT NOT NULL,
  digest TEXT NOT NULL UNIQUE,
  browserDigest TEXT NOT NULL UNIQUE,
  sentAt INTEGER NOT NULL,
  expiresAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tilzo_pending_expiry ON tilzo_pending_accounts(expiresAt);
