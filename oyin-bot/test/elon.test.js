// Birinchi chiqish: obunadan alohida toʻlov, anketa oldinda koʻrinadi. Yigitlarga bir martalik xabar.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'elon-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const subs = require('../src/subs');
const match = require('../src/match');
const elon = require('../src/elon');

const at = (hour) => Date.parse(`${new Date(Date.now() + 29 * 3600e3).toISOString().slice(0, 10)}T${hour}:00:00+05:00`); // ertaga
const add = async (id, fields) => {
  await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(id, fields);
};
const form = (gender) => ({ gender, want: gender === 'm' ? 'f' : 'm', city: 'Buxoro', about: '', visible: 1, ...db.ageFields(24) });
const days = (until) => Math.round((until - Date.now()) / 864e5);
test.before(() => db.ready);

test('toʻlov anketani oldinga chiqaradi, obunaga tegmaydi, bekor boʻlsa qaytadi', async () => {
  await add(1, form('f'));
  for (let id = 2; id <= 61; id++) await add(id, form('m'));
  const r = await subs.addReceipt(30, { fileId: 'f', uniqueId: 't', kind: 'photo', top: true });
  assert.equal(subs.planOf(r).price, '15 000 soʻm');
  assert.equal(await subs.settle(r.id, 'auto'), true);
  let u = await db.getUser(30);
  assert.deepEqual([days(u.top_until), u.sub_until, subs.active(u)], [7, 0, false]);
  const girl = await db.getUser(1);
  for (let k = 0; k < 5; k++) assert.equal((await match.deck(girl))[0].id, 30);
  // Super like bosgan odam baribir oldinda.
  await match.useSuper(await db.getUser(40), 1);
  assert.deepEqual((await match.deck(girl)).slice(0, 2).map((x) => x.id), [40, 30]);
  assert.equal(await subs.review(r.id, false), true);
  u = await db.getUser(30);
  assert.equal(subs.onTop(u), false);

  const s = await subs.addReceipt(31, { fileId: 'f', uniqueId: 's', kind: 'photo', days: 7 });
  await subs.decide(s.id, true);
  u = await db.getUser(31);
  assert.deepEqual([days(u.sub_until), u.top_until], [7, 0], 'obuna birinchi chiqarmaydi');
});

test('xabar faqat kerakli yigitlarga, kunduzi va bir marta', async () => {
  for (let id = 2; id <= 61; id++) await db.setUser(id, { gone: 1 });
  await add(100, form('m'));
  await add(101, { gender: 'm' }); // yoshi nomaʼlum
  await add(102, { gender: 'm', ...db.ageFields(15) });
  await add(103, form('f'));
  await add(104, { ...form('m'), call_off: 1 });
  await add(105, { ...form('m'), top_until: at(12) + 864e5 });
  await add(106, { ...form('m'), sub_until: at(12) + 864e5 });
  await add(107, { ...form('m'), banned: 1 });
  const got = [];
  const say = async (u) => got.push(u.id);
  assert.equal(await elon.once(elon.TOP, say, at('03'), 0), null);
  assert.equal(await elon.once(elon.TOP, say, at(12), 0), 3);
  assert.deepEqual(got, [100, 101, 106]);
  assert.equal(await elon.once(elon.TOP, say, at(13), 0), null);
});
