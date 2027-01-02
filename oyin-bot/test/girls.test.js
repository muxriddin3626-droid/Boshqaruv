const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'girls-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const region = require('../src/region');
const girls = require('../src/girls');
const { properName } = require('../src/text');
const match = require('../src/match');
const drafts = require('../src/drafts');

const NOON = Date.parse(`${new Date(Date.now() + 29 * 3600e3).toISOString().slice(0, 10)}T12:00:00+05:00`); // ertaga
const girl = { gender: 'f', want: 'm', city: 'Chirchiq', about: '', photo: 'x', visible: 1, ...db.ageFields(20) };
const add = async (id, fields) => {
  await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(id, fields);
  return db.getUser(id);
};
test.before(() => db.ready);

test('oʻzi tanlagan ism Telegramdagisi bilan almashmaydi', async () => {
  for (const bad of ['A', 'Ali 998901234567', '@ali', 'Ali ✅', 'Admin', 'a'.repeat(25), '', null]) assert.equal(properName(bad), null, bad);
  assert.equal(properName("  Gʻulom   Ali "), 'Gʻulom Ali');
  await add(90, { name: 'Oydin', named: 1 });
  assert.equal((await db.touchUser({ id: 90, first_name: 'Telegram' })).name, 'Oydin');
  await db.setUser(90, { named: 0 });
  assert.equal((await db.touchUser({ id: 90, first_name: 'Telegram' })).name, 'Telegram');
});

test('viloyat: qoʻlda yozilgan shahar viloyatiga oʻtadi', async () => {
  const want = { Toshkent: 'Toshkent shahri', 'Toshkent viloyati': 'Toshkent viloyati', 'г. Чирчик': 'Toshkent viloyati', "Qo'qon": 'Fargʻona', 'Andijon viloyati, Asaka': 'Andijon', Бухара: 'Buxoro', Qarshi: 'Qashqadaryo', Hogwarts: null, '': null };
  for (const [text, name] of Object.entries(want)) assert.equal(region.find(text), name, text);
  for (const name of region.LIST) assert.equal(region.find(name), name);
  assert.equal((await add(1, { gender: 'm', want: 'f', city: 'Chirchiq', about: '', visible: 1, ...db.ageFields(22) })).region, 'Toshkent viloyati');
});

test('viloyat tartibga taʼsir qilmaydi, filtr faqat tanlangan viloyatni beradi', async () => {
  await add(2, { ...girl, city: 'Nukus' });
  await add(3, { ...girl, city: 'Angren' });
  const me = await db.getUser(1);
  assert.deepEqual((await db.profiles(me, 9)).map((u) => u.id).sort(), [2, 3]);
  const first = new Set();
  for (let i = 0; i < 60; i++) first.add((await match.deck(me))[0].id);
  assert.equal(first.size, 2, 'boshqa viloyatdagi ham birinchi chiqadi');
  assert.deepEqual((await db.profiles({ ...me, f_region: region.find('Nukus') }, 9)).map((u) => u.id), [2]);
  assert.deepEqual((await db.profiles({ ...me, f_city: 1 }, 9)).map((u) => u.id), [3]);
});

test('anketa sovgʻasi bir marta, dugona uchun ham; yigitga va rasmsizga yoʻq', async () => {
  assert.equal(await girls.reward(await db.getUser(1)), null);
  assert.equal(await girls.reward(await add(4, { ...girl, photo: null })), null);
  const u = await add(5, { ...girl, ref_by: 3 });
  const got = await Promise.all([girls.reward(u), girls.reward(u)]);
  assert.equal(got.filter(Boolean).length, 1);
  assert.equal(got.find(Boolean).host.id, 3);
  const [a, b] = [await db.getUser(5), await db.getUser(3)];
  assert.deepEqual([a.coins, a.skin_frame, a.items, b.coins], [girls.GIFT.coins, 'rose', 'frame:rose|', girls.GIFT.friend]);
  assert.equal(await girls.reward(await add(6, { ...girl, was_m: 1 })), null, 'yigit boʻlgan hisob');
});

test('xabar faqat qizlarga, kunduzi va bir marta', async () => {
  await add(7, { ...girl, call_off: 1 });
  await add(8, { ...girl, gone: 5 });
  await add(9, { ...girl, ...db.ageFields(16) });
  const said = [];
  const say = async (u) => said.push(u.id);
  assert.equal(await girls.tell(say, NOON + 12 * 3600e3, 0), null, 'tunda emas');
  assert.equal(await girls.tell(say, NOON, 0), 4);
  assert.deepEqual(said.sort(), [2, 3, 4, 5]);
  assert.equal(await girls.tell(say, NOON, 0), null);
});

test('tayyor anketa: egasi rozi boʻlmasa admin ocha olmaydi, bitta odamga', async () => {
  assert.ok(drafts.parse('Malika, 17, qiz, Samarqand').error);
  assert.ok(drafts.parse('Malika, 22').error);
  const d = drafts.parse('Malika, 22, qiz, Samarqand, Kitob, sayohat');
  assert.deepEqual(d, { name: 'Malika', age: 22, gender: 'f', city: 'Samarqand', region: 'Samarqand', about: 'Kitob, sayohat' });
  const code = await drafts.add(d, null);
  assert.equal(await drafts.settle(code), null);
  assert.equal((await drafts.agree(code, 5)).owner, 5);
  assert.equal(await drafts.agree(code, 6), null);
  assert.equal((await drafts.waiting()).length, 1);
  assert.equal((await drafts.settle(code)).owner, 5);
  assert.equal(await drafts.settle(code), null);
});
