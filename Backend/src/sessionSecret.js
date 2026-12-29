const { randomBytes } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

function sessionSecret(env = process.env, directory = path.join(__dirname, '..')) {
  if (env.JWT_SECRET?.trim()) return env.JWT_SECRET;
  if (env.NODE_ENV === 'production') throw new Error('Set JWT_SECRET');
  if (env.NODE_TEST_CONTEXT || env.NODE_ENV === 'test') return randomBytes(48).toString('hex');

  // Reuse the same local key after a dev server restart. Never overwrite a key.
  const file = path.join(directory, '.env.session-key');
  try {
    writeFileSync(file, randomBytes(48).toString('hex'), { flag: 'wx', mode: 0o600 });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
  const secret = readFileSync(file, 'utf8').trim();
  if (!/^[a-f0-9]{96}$/.test(secret)) throw new Error('Invalid local session key. Set JWT_SECRET.');
  return secret;
}

module.exports = sessionSecret;
