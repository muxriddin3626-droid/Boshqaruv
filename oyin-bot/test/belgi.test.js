// ✓ belgisi: selfi kelishi bilan beriladi, admin bekor qilsa keyingisi uni kutadi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const match = require('../src/match');

const selfie = async (id) => {
  await match.poseFor(id);
  const c = await match.submitCheck(id, 'fayl');
  return [c, await match.autoCheck(c, await db.getUser(id))];
};
const verified = async (id) => (await db.getUser(id)).verified;

test('belgi darrov beriladi, bekor qilingan odam keyin adminni kutadi', async () => {
  await db.ready;
  for (const id of [1, 2, 3]) await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(1, { gender: 'm' });
  const [c, auto] = await selfie(1);
  assert.deepEqual([auto, await verified(1), (await match.pendingChecks()).map((x) => x.status)], [true, 1, ['auto']]);
  await match.decideCheck(c.id, false);
  assert.deepEqual([await verified(1), await match.checkState(await db.getUser(1)), (await match.pendingChecks()).length], [0, 'rejected', 0]);
  await match.wipe(1);
  assert.equal(await match.checkState(await db.getUser(1)), null);
  const [again, second] = await selfie(1);
  assert.deepEqual([second, await verified(1)], [false, 0], 'anketani oʻchirib ochsa ham kutadi');
  await match.decideCheck(again.id, true);
  assert.equal(await verified(1), 1);
});

test('jinsini qizga oʻzgartirgan yigit adminni kutadi, qiz kutmaydi', async () => {
  await db.setUser(2, { gender: 'f', was_m: 1 });
  await db.setUser(3, { gender: 'f' });
  assert.deepEqual([(await selfie(2))[1], await verified(2)], [false, 0]);
  assert.deepEqual([(await selfie(3))[1], await verified(3)], [true, 1]);
  await match.dropCheck(3);
  assert.deepEqual([await verified(3), (await match.pendingChecks()).map((x) => x.user_id)], [0, [2]], 'yangi rasm qoʻysa belgi olinadi');
});
