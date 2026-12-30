const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const db = require('../src/bd_config/db');

test('startup retries MongoDB, protects credentials and stops retrying on success', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const warnings = t.mock.method(console, 'warn', () => {});
  const connect = t.mock.method(mongoose, 'connect', async () => {
    if (connect.mock.callCount() === 0)
      throw Object.assign(new Error('bad auth: private-password'), { code: 18 });
  });
  await db.startDatabase();
  assert.match(db.getDatabaseHint(), /username/);
  assert.doesNotMatch(JSON.stringify(warnings.mock.calls.map(c => c.arguments)), /private-password/);
  t.mock.timers.tick(4999);
  assert.equal(connect.mock.callCount(), 1);
  t.mock.timers.tick(1);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(db.getDatabaseHint(), undefined);
  t.mock.timers.tick(60000);
  assert.equal(connect.mock.callCount(), 2);
});
