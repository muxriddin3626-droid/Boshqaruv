// Bepul xabarlar: obunasiz odam 5 ta yozadi, keyin obuna kerak. Yetib bormagan xabar qaytariladi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 's.db');
process.env.TURSO_DATABASE_URL = '';
delete process.env.FREE_MSGS;
const db = require('../src/db');
const subs = require('../src/subs');

test('5 ta xabar bepul, eskidan 1 ta yozgan odamga yana 4 ta', async () => {
  await db.ready;
  for (const id of [1, 2]) await db.touchUser({ id, first_name: `U${id}` });
  const sent = [];
  for (let k = 0; k < 6; k++) sent.push(await subs.useMsg(1));
  assert.deepEqual(sent, [true, true, true, true, true, false]);
  await subs.refundMsg(1);
  assert.equal(subs.msgsLeft(await db.getUser(1)), 1);
  await db.setUser(2, { msgs_used: 1 });
  assert.equal(subs.msgsLeft(await db.getUser(2)), 4);
});

test('qizlarga yozish doim bepul, jinsini almashtirgan yigitga emas', async () => {
  for (const id of [3, 4]) await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(3, { gender: 'f' });
  for (let k = 0; k < 12; k++) assert.equal(await subs.useMsg(3), true);
  assert.equal((await db.getUser(3)).msgs_used, 0);
  for (let k = 0; k < 4; k++) assert.equal(await subs.useLike(3), k < 3, 'layk cheki oʻzgarmagan');

  await db.setUser(4, { gender: 'm', msgs_used: 5 });
  assert.equal(subs.canWrite(await db.getUser(4)), false);
  await db.setUser(4, { gender: null }); // anketani oʻchirib qayta toʻldirsa ham
  await db.setUser(4, { gender: 'f' });
  assert.equal(await subs.useMsg(4), false);
  await db.setUser(4, { verified: 1 }); // admin selfini tasdiqladi
  assert.equal(await subs.useMsg(4), true);
});
