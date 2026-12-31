// Exercise actual D1 SQL against disposable SQLite. Never contact a live account.
const { DatabaseSync } = require('node:sqlite');
const assert = require('node:assert/strict');
const db = require('../src/bd_config/db');
module.exports = async function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  Object.assign(process.env, {
    CLOUDFLARE_ACCOUNT_ID: 'account',
    D1_DATABASE_ID: 'test',
    CLOUDFLARE_API_TOKEN: 'fixture',
  });
  const http = global.fetch;
  const state = { sql, offline: false };
  t.mock.method(global, 'fetch', async (url, opts) => {
    if (String(url).startsWith('http://127.0.0.1:')) return http(url, opts);
    assert.equal(url, 'https://api.cloudflare.com/client/v4/accounts/account/d1/database/test/query');
    assert.equal(opts.headers.Authorization, 'Bearer fixture');
    if (state.offline) return Response.json({ success: false, errors: [{ code: 10000 }] }, { status: 403 });
    const { sql: statement, params } = JSON.parse(opts.body);
    assert.ok(params.every((v) => typeof v === 'string'));
    try {
      const results = statement.startsWith('CREATE')
        ? (sql.exec(statement), [])
        : sql.prepare(statement).all(...params);
      return Response.json({ success: true, result: [{ success: true, results }] });
    } catch (e) {
      return Response.json({ success: false, errors: [{ message: e.message }] }, { status: 400 });
    }
  });
  await db.startDatabase();
  assert.ok(db.isDBConnected());
  return state;
};
