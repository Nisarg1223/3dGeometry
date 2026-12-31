const schema = require('node:fs').readFileSync(require('node:path').join(__dirname, 'schema.sql'), 'utf8');
let ready = false;
let hint = 'Set CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID and CLOUDFLARE_API_TOKEN in Backend/.env.';

async function query(sql, params = []) {
  const { CLOUDFLARE_ACCOUNT_ID: account, D1_DATABASE_ID: id, CLOUDFLARE_API_TOKEN: token } = process.env;
  if (!account || !id || !token) throw new Error('D1 configuration missing');
  const endpoint =
    'https://api.cloudflare.com/client/v4/accounts/' +
    encodeURIComponent(account) +
    '/d1/database/' +
    encodeURIComponent(id) +
    '/query';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql, params: params.map(String) }),
    });
    const data = await response.json();
    if (response.ok && data.success && data.result?.length && data.result.every((r) => r.success))
      return data.result.at(-1).results;
    if (data.errors?.some((e) => /UNIQUE constraint failed/i.test(e.message)))
      throw Object.assign(new Error('Account conflict'), { code: 'CONFLICT' });
    console.warn('D1 request failed', response.status, Number(data.errors?.[0]?.code));
  } catch (err) {
    if (err.code === 'CONFLICT') throw err;
  }
  hint = 'Check network access, Cloudflare account and database IDs, and D1 Edit token permissions.';
  throw new Error('D1 unavailable');
}

async function startDatabase(delay = 5000) {
  try {
    await query(schema);
    ready = true;
    console.log('Cloudflare D1 ready');
  } catch {
    ready = false;
    console.warn(hint);
    setTimeout(() => startDatabase(Math.min(delay * 2, 60000)), delay).unref();
  }
}

async function health() {
  if (!ready) return false;
  try {
    await query('SELECT 1 FROM tilzo_users LIMIT 1');
    return true;
  } catch {
    return false;
  }
}

module.exports = { query, startDatabase, health, isDBConnected: () => ready, getDatabaseHint: () => hint };
