CREATE TABLE IF NOT EXISTS tilzo_users (
  _id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  passwordHash TEXT,
  googleId TEXT UNIQUE,
  picture TEXT,
  lastGoogleLoginAt TEXT,
  favorites TEXT NOT NULL DEFAULT '[]',
  stripeCustomer TEXT UNIQUE,
  stripeSubscription TEXT UNIQUE,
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
