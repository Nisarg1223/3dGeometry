const { test } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/bd_config/db');
const User = require('../src/model/User');
const Project = require('../src/model/Project');
const Preset = require('../src/model/SavedPreset');

test('D1 initialization, account isolation, favorites, subscriptions and outages', async (t) => {
  const state = await require('../fixtures/d1')(t);
  const user = await User.create('Test', 'user@example.org', 'hash');
  const id = user._id;
  await db.startDatabase();
  assert.equal(await db.health(), true);
  await assert.rejects(User.google('subject', 'Test', user.email, ''), { code: 'CONFLICT' });
  assert.deepEqual((await User.toggle(id, "a'b")).favorites, ["a'b"]);
  assert.deepEqual((await User.toggle(id, "a'b")).favorites, []);
  await User.saveCheckout('cks_test', id, 'pdt_once');
  await User.recordOrder('pay_test', 'cks_test', 'pdt_once');
  assert.equal((await User.findById(id)).subscription.provider, 'lifetime');
  await User.revoke('pay_test');
  assert.equal((await User.findById(id)).subscription.tier, 'free');
  const project = await Project.create(id, 'Test', '');
  assert.equal((await Project.list(id))[0]._id, project._id);
  const row = await Preset.create(
    id,
    { projectId: project._id, title: 'One', config: { brand: 'a' }, componentSlug: 'can', prompt: 'x' },
    1,
  );
  assert.equal(await Preset.update('other', row._id, { title: 'Bad' }), undefined);
  assert.equal((await Preset.update(id, row._id, { isFavorite: true })).isFavorite, true);
  assert.equal((await Preset.list(id, 'can', project._id))[0].config.brand, 'a');
  state.offline = true;
  assert.equal(await db.health(), false);
  await assert.rejects(User.findById(id), /D1 unavailable/);
  state.offline = false;
  assert.equal(await db.health(), true);
});

test('existing lifetime purchases and reversals survive D1 startup without a Dodo session', async (t) => {
  const { sql } = await require('../fixtures/d1')(t);
  const user = await User.create('Existing', 'old@example.org', 'hash');
  sql.exec('DROP TABLE tilzo_dodo_checkouts');
  sql.prepare("INSERT INTO tilzo_orders VALUES ('legacy', ?, 1, datetime('now'))").run(user._id);
  await db.startDatabase();
  assert.equal((await User.findByEmail(user.email)).subscription.provider, 'lifetime');
  await User.revoke('legacy');
  await db.startDatabase();
  assert.equal((await User.findById(user._id)).subscription.tier, 'free');
});
