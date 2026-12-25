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
