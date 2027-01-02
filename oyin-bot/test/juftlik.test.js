// Sevishganlar uyi: rozilik, bitta juftlik, kuniga bittadan, javob yashirin.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'juft-')), 't.db');
delete process.env.TURSO_DATABASE_URL;
const db = require('../src/db');
const juft = require('../src/juftlik');
const { seal } = require('../src/secret');

const news = [];
const asks = [];
const matched = async (me, id) => (id === 3 ? db.getUser(3) : null);
const api = juft.methods((text) => {
  throw new Error(text);
}, { link: (x) => `https://t.me/b?start=${x}`, coupleNews: (...a) => news.push(a), coupleAsk: async (...a) => asks.push(a) }, { matches: async () => [await db.getUser(3)], matched });
const user = async (id, age = 25) => {
  await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(id, db.ageFields(age));
  return db.getUser(id);
};
const coins = async (id) => (await db.getUser(id)).coins;

test('juftlik: rozilik bilan ochiladi, ikkalasi bitta uyda', async () => {
  await db.ready;
  const [a, b, c, kid] = [await user(1), await user(2), await user(3), await user(4, 15)];
  assert.equal(await juft.pair(a, 1), 'own');
  assert.equal(await juft.pair(a, null), 'gone');
  assert.equal(await juft.pair(a, 999), 'gone');
  assert.equal(await juft.pair(kid, 1), 'adult');
  assert.equal(await juft.pair(a, 4), 'gone', 'yoshi kichik odam bilan ochilmaydi');
  assert.deepEqual(await Promise.all([juft.pair(b, 1), juft.pair(c, 1)]), ['ok', 'busy'], 'bir vaqtda bosilsa ham bittasi oladi');
  assert.equal(await juft.pair(b, 1), 'same');
  assert.equal(await juft.pair(b, 3), 'mine');

  const alone = await api.couple(c);
  assert.ok(alone.adult && alone.link.endsWith(`j_${seal(3)}`));
  assert.deepEqual(await api.couple(kid), { pair: null, adult: false, age: true });
  await assert.rejects(api.coupleput(kid, { item: 'devor', color: 0 }), /18/);
  await assert.rejects(api.coupleput(c, { item: 'devor', color: 0 }), /juftingiz/);

  // uy: kuniga bittadan, bosqich bilan
  const v = await api.couple(a);
  assert.equal(v.pair.mate.name, 'U2');
  assert.deepEqual(v.home.options.map((o) => o.key), ['devor', 'yolak', 'panjara']);
  await assert.rejects(api.coupleput(a, { item: 'tom', color: 0 }), /tanlang/);
  await assert.rejects(api.coupleput(a, { item: 'devor', color: 9 }), /Rang/);
  const [ca, cb] = [await coins(1), await coins(2)];
  const twice = await Promise.allSettled([api.coupleput(a, { item: 'devor', color: 1 }), api.coupleput(a, { item: 'yolak', color: 1 })]);
  assert.deepEqual(twice.map((r) => r.status), ['fulfilled', 'rejected']);
  await assert.rejects(api.coupleput(b, { item: 'devor', color: 0 }), /tanlang/);
  assert.equal((await api.coupleput(b, { item: 'yolak', color: 0 })).got.both, true);
  assert.deepEqual([await coins(1) - ca, await coins(2) - cb], [juft.PAY + juft.BONUS, juft.PAY + juft.BONUS]);
  assert.deepEqual(news.map((n) => [n[0].id, n[1], n[2]]), [[1, 2, 'uy'], [2, 1, 'uy']]);

  // daraxt: sherigining javobi o'zi yozmaguncha ko'rinmaydi
  await api.coupleanswer(a, { text: '  <b>Kulgisi</b>\n ' });
  let seen = await api.couple(b);
  assert.deepEqual([seen.tree.answered, seen.tree.theirs, seen.tree.flowers.length], [true, null, 0]);
  assert.ok(!JSON.stringify(seen).includes('Kulgisi'));
  await assert.rejects(api.coupleanswer(b, { text: ' ' }), /yozing/);
  await api.coupleanswer(b, { text: 'x'.repeat(500) });
  seen = await api.couple(b);
  assert.equal(seen.tree.theirs, 'b Kulgisi /b');
  assert.equal(seen.tree.mine.length, 120);
  assert.equal(seen.tree.flowers.length, 1);
  assert.ok(!/"(id|a|b|user_id)":/.test(JSON.stringify(seen)), 'ID ko\'rinmaydi');
  await assert.rejects(api.coupleanswer(b, { text: 'yana' }), /javob berdingiz/);

  // ajralish va bloklash
  assert.equal((await api.coupleend(a)).pair, null);
  assert.equal((await api.couple(b)).pair, null);
  assert.equal(await juft.pair(c, 1), 'ok');
  await db.block(3, 1);
  assert.equal((await api.couple(await db.getUser(1))).pair, null, 'bloklansa uy yopiladi');
  assert.equal(await juft.pair(c, 1), 'gone');
});

test('taklif: faqat moslik boʻlganga, kuniga bir marta', async () => {
  const b = await db.getUser(2);
  await assert.rejects(api.coupleask(b, { id: seal(1) }), /mavjud emas/);
  await api.coupleask(b, { id: seal(3) });
  await assert.rejects(api.coupleask(b, { id: seal(3) }), /yuborilgan/);
  assert.equal(asks.length, 1);
});

test('ketma-ket kunlar va hamma narsaning rasmi', async (t) => {
  const now = Date.parse('2026-12-27T12:00:00Z');
  const rows = [['2026-12-25', 1], ['2026-12-25', 2], ['2026-12-26', 1], ['2026-12-26', 2], ['2026-12-27', 1]].map(([day, user_id]) => ({ day, user_id }));
  assert.equal(juft.streak(rows, now), 2);
  assert.equal(juft.streak([...rows, { day: '2026-12-27', user_id: 2 }], now), 3);
  assert.equal(juft.streak(rows, now + 3 * 86400e3), 0);
  const own = new Set();
  let n = 0;
  for (let list; (list = juft.nextItems(own)).length; n++) own.add(list[0]);
  assert.equal(n, juft.TOTAL);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'juftrasm-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.copyFileSync(path.join(__dirname, '../public/juftlik-rasm.js'), path.join(dir, 'r.js'));
  const art = await import(pathToFileURL(path.join(dir, 'r.js')));
  assert.deepEqual([...art.names].sort(), Object.keys(juft.ITEMS).sort());
  for (const key of art.names) assert.ok(art.colorsOf(key).length === juft.COLORS && !/undefined|NaN/.test(art.thing(key, 3)), key);
  for (const k of [0, 1, 25, 90]) assert.doesNotMatch(art.tree(k), /undefined|NaN/);
});
