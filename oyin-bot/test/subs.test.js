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

test('yigit qizga bepul xabar yoza olmaydi, obuna bilan yozadi', async () => {
  for (const [id, name] of [[31, 'Bek'], [32, 'Malika'], [33, 'Ali'], [34, 'Lola']]) await db.touchUser({ id, first_name: name });
  await db.setUser(33, { figure: 'f' });
  const [boy, girl, doll, noForm] = await Promise.all([31, 32, 33, 34].map((id) => db.getUser(id)));
  assert.deepEqual([subs.canWrite(boy, girl), subs.canWrite(boy, doll), await subs.useMsg(31, girl)], [false, false, false]);
  assert.equal(subs.msgsLeft(await db.getUser(31)), 5, 'bepul xabar sarflanmadi');
  assert.equal(subs.canWrite(noForm, girl), true, 'anketasiz qiz qizga yozadi');
  assert.equal(subs.canWrite(girl, boy), true);
  await subs.extend(31, 7);
  assert.equal(await subs.useMsg(31, girl), true);
});

test('chek darrov ochiladi, bekor qilinsa faqat oʻsha kunlar olinadi', async () => {
  const DAY = 864e5;
  await db.touchUser({ id: 5, first_name: 'U5' });
  const left = async () => Math.round(((await db.getUser(5)).sub_until - Date.now()) / DAY);
  const add = (uniqueId) => subs.addReceipt(5, { fileId: 'f', uniqueId, kind: 'photo' });
  await subs.extend(5, 10);
  const a = await add('a');
  assert.equal(await subs.trusted(a), true);
  assert.deepEqual(await Promise.all([subs.settle(a.id, 'auto'), subs.settle(a.id, 'auto')]), [true, false]);
  assert.equal(await left(), 40);
  assert.equal(await subs.trusted(await add('b')), false, 'oldingi chek tekshirilmagan');
  assert.deepEqual([await subs.review(a.id, false), await subs.review(a.id, false)], [true, false]);
  assert.equal(await left(), 10);
  await db.touchUser({ id: 6, first_name: 'U6' });
  const old = await subs.addReceipt(6, { fileId: 'f', uniqueId: 'a', kind: 'photo' });
  assert.equal(await subs.trusted(old), false, 'birovning cheki');
  await db.touchUser({ id: 7, first_name: 'U7' });
  const c = await subs.addReceipt(7, { fileId: 'f', uniqueId: 'c', kind: 'photo' });
  await subs.settle(c.id, 'auto');
  assert.equal(await subs.review(c.id, true), true);
  const d = await subs.addReceipt(7, { fileId: 'f', uniqueId: 'd', kind: 'photo' });
  assert.equal(await subs.trusted(d), true, 'toʻlagani tasdiqlangan odamga yana darrov');
});

test('obuna turlari: tanlangan kun qoʻshiladi va bekor boʻlsa shuncha olinadi', async () => {
  assert.deepEqual(subs.PLANS.map((p) => [p.days, p.price]), [[7, '20 000 soʻm'], [15, '30 000 soʻm'], [30, '45 000 soʻm']]);
  assert.equal(subs.planOf({ days: 15, created_at: Date.UTC(2026, 11, 29) }).price, '20 000 soʻm', 'eski chek eski narxda');
  assert.equal(subs.planOf({ days: 15, created_at: Date.UTC(2026, 11, 31) }).price, '25 000 soʻm');
  assert.equal(subs.planOf({ days: 30, created_at: Date.UTC(2026, 11, 31) }).price, '45 000 soʻm');
  assert.equal(subs.planOf({ days: 15, created_at: Date.UTC(2027, 0, 2) }).price, '30 000 soʻm');
  for (const [k, { days }] of subs.PLANS.entries()) {
    const id = 20 + k;
    await db.touchUser({ id, first_name: `U${id}` });
    await subs.extend(id, 3);
    const left = async () => Math.round(((await db.getUser(id)).sub_until - Date.now()) / 864e5);
    const r = await subs.addReceipt(id, { fileId: 'f', uniqueId: `p${days}`, kind: 'photo', days });
    await subs.settle(r.id, 'auto');
    assert.equal(await left(), 3 + days);
    await subs.review(r.id, false);
    assert.equal(await left(), 3);
  }
});

test('kartalar: eski bitta karta saqlanadi, Visa qoʻshiladi, oxirgisi oʻchmaydi', async () => {
  await db.ready;
  assert.deepEqual(await subs.cards(), []);
  await db.run("INSERT INTO oyin_settings (key, value) VALUES ('card', ?)", JSON.stringify({ number: '8600000000000001', owner: 'A' }));
  assert.equal(await subs.addCard({ number: '4111111111111111', owner: 'B' }), 'ok');
  assert.equal(await subs.addCard({ number: '4111111111111112', owner: 'B' }), 'wrong');
  assert.equal(await subs.addCard({ number: '4111111111111111', owner: 'C' }), 'ok');
  assert.deepEqual((await subs.cards()).map((c) => [c.brand, c.owner]), [['Uzcard', 'A'], ['Visa', 'C']]);
  assert.equal(await subs.dropCard('8600000000000001'), true);
  assert.equal(await subs.dropCard('4111111111111111'), false);
  assert.equal((await subs.cards()).length, 1);
});
