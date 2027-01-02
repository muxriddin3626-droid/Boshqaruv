const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 's.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const friends = require('../src/friends');
const daily = require('../src/daily');
const { DAY_MS } = require('../src/rewards');

const user = (id) => db.touchUser({ id, first_name: `U${id}` });
const coins = async (id) => (await db.getUser(id)).coins;
test.before(async () => {
  await db.ready;
  for (let id = 1; id <= 40; id++) await user(id);
});

test('ismdagi username va havola olib tashlanadi', async () => {
  const name = async (first_name) => (await db.touchUser({ id: 90, first_name })).name;
  assert.equal(await name('Ali @ali_uz'), 'Ali');
  assert.equal(await name('t.me/ali_uz'), 'Oʻyinchi');
  assert.equal(await name('♡Muxriddin♡'), '♡Muxriddin♡');
});

test('doʻstlik faqat ikki tomon rozi boʻlsa', async () => {
  assert.equal(await friends.add(1, 2), 'sent');
  assert.equal(await friends.add(1, 2), 'already', 'qayta soʻrov xabar yubormaydi');
  assert.equal(await friends.are(1, 2), false);
  assert.deepEqual((await friends.requests(2)).map((u) => u.id), [1]);
  assert.equal(await friends.accept(2, 1), true);
  assert.ok((await friends.are(1, 2)) && (await friends.are(2, 1)));
  assert.equal(await friends.accept(3, 1), false, 'soʻralmagan soʻrovni qabul qilib boʻlmaydi');
  assert.equal(await friends.add(3, 1), 'sent');
  assert.equal(await friends.add(1, 3), 'friends', 'ikkalasi ham bossa');
  for (const id of [1, -1, 999]) assert.equal(await friends.add(1, id), 'gone');

  await friends.drop(2, 1);
  assert.equal(await friends.are(1, 2), false);
  assert.equal(await friends.add(1, 2), 'already', 'rad etgan odam bezovta qilinmaydi');
  assert.equal((await friends.requests(2)).length, 0);
  assert.equal(await friends.add(2, 1), 'sent', 'rad etgan odamning oʻzi soʻrashi mumkin');
  assert.equal(await friends.accept(1, 2), true);
  assert.ok(await friends.are(1, 2));
  await db.block(2, 1);
  assert.equal(await friends.are(1, 2), false, 'bloklangan doʻst chiqmaydi');
  assert.equal(await friends.add(1, 2), 'gone');
});

test('taklif sovgʻasi: faqat yangi odam, bir marta, kunlik chegara bilan', async () => {
  await db.run('UPDATE oyin_users SET created_at = 0 WHERE id = 10');
  assert.equal(await friends.invited(await db.getUser(10), 11), null, 'eski foydalanuvchi');
  assert.equal(await friends.invited(await db.getUser(11), 11), null, 'oʻzini oʻzi');
  assert.equal(await friends.invited(await db.getUser(11), 999), null);
  assert.equal((await friends.invited(await db.getUser(12), 11, true)).id, 11);
  assert.equal(await friends.invited(await db.getUser(12), 13), null, 'ikkinchi havola');
  assert.ok(await friends.are(11, 12));
  assert.equal(await coins(11), 0, 'oʻynamaguncha tanga yoʻq');
  await Promise.all([friends.settle(12), friends.settle(12), friends.settle(12)]);
  await friends.settle(11);
  assert.deepEqual([await coins(11), await coins(12)], [100, 50]);
  for (let id = 20; id < 32; id++) {
    await friends.invited(await db.getUser(id), 11);
    await friends.settle(id);
  }
  assert.equal(await coins(11), 1000, 'kuniga 10 ta doʻst');
});

test('kunlik topshiriq: sanash, mukofot va sandiq bir marta', async () => {
  const now = Date.now();
  const a = await daily.quests(5, now);
  assert.equal(a.list.length, 3);
  assert.deepEqual((await daily.quests(5, now)).list, a.list);
  assert.equal(await daily.claim(5, a.list[0].key, now), null, 'bajarilmagan');
  assert.equal(await daily.claim(5, 'chest', now), null);
  assert.equal(await daily.claim(5, 'constructor', now), null);
  await db.run("UPDATE oyin_quests SET keys = 'win2|kinds2|k:ludo' WHERE user_id = 5");
  assert.deepEqual((await daily.note(5, ['play', 'win', 'k:chess'], now)).length, 0);
  assert.deepEqual((await daily.note(5, ['play', 'win', 'k:ludo'], now)).map((q) => q.key), ['win2', 'kinds2', 'k:ludo']);
  assert.equal((await daily.note(5, ['play', 'win', 'k:ludo'], now)).length, 0, 'xabar bir marta');
  assert.equal(await daily.claim(5, 'chest', now), null, 'avval uchala mukofot');
  const got = await Promise.all(['win2', 'win2', 'win2', 'kinds2', 'k:ludo'].map((k) => daily.claim(5, k, now)));
  assert.equal(got.filter(Boolean).length, 3);
  const before = await coins(5);
  assert.equal(before, 30 + 25 + 20);
  const chest = (await Promise.all([1, 2, 3].map(() => daily.claim(5, 'chest', now)))).filter(Boolean);
  assert.equal(chest.length, 1);
  assert.ok(chest[0] >= 40 && chest[0] <= 100);
  assert.equal(await coins(5), before + chest[0]);
  const next = await daily.quests(5, now + DAY_MS);
  assert.ok(next.list.every((q) => q.have === 0 && !q.got), 'ertasi kuni yangidan');
  await daily.clean(now + 9 * DAY_MS);
  assert.equal((await db.all('SELECT * FROM oyin_daily')).length, 0);
});

test('doʻsti yoʻq odamga doʻst topshirigʻi tushmaydi, har bir topshiriq bajarsa boʻladigan', async () => {
  for (let d = 0; d < 60; d++) {
    const { list } = await daily.quests(6, Date.now() + d * DAY_MS);
    assert.equal(list.length, 3);
    assert.ok(!list.some((q) => ['friend1', 'call1'].includes(q.key)));
  }
  const counted = new Set(['play', 'win', 'human', 'party', 'kinds', 'friend', 'call']);
  for (const [key, [, , what]] of Object.entries(daily.POOL)) assert.ok(counted.has(what) || what === key, key);
});

test('tugagan oʻyin: gʻolib, jonli raqib va doʻst sanaladi', async () => {
  await friends.add(7, 8);
  await friends.accept(8, 7);
  await daily.played('chess', [{ id: 7, win: true }, { id: 8, win: false }]);
  await daily.played('ludo', [{ id: 9, win: true }], true);
  const of = async (id) => (await db.all('SELECT what FROM oyin_daily WHERE user_id = ? ORDER BY what', id)).map((r) => r.what).join();
  assert.equal(await of(7), 'friend,human,k:chess,play,win');
  assert.equal(await of(8), 'friend,human,k:chess,play');
  assert.equal(await of(9), 'k:ludo,party,play,win');
});

test('video efir: Cloudflare kalitlari tekshiriladi, kalit javobda chiqmaydi', async (t) => {
  const { check } = require('../src/stream');
  const real = global.fetch;
  t.after(() => {
    global.fetch = real;
    delete process.env.CF_TURN_ID;
    delete process.env.CF_TURN_TOKEN;
  });
  assert.match(await check(), /ulanmagan/);
  process.env.CF_TURN_ID = ' abc\n';
  assert.match(await check(), /CF_TURN_TOKEN yozilmagan/);
  process.env.CF_TURN_TOKEN = 'sirli ';
  let asked;
  global.fetch = async (url, o) => ((asked = [url, o.headers.Authorization]), { ok: true, json: async () => ({ iceServers: [{ urls: ['stun:a:3478'] }, { urls: ['turn:a:3478', 'turn:a:53'], username: 'u', credential: 'c' }] }) });
  assert.match(await check(), /🟢/);
  assert.match(asked[0], /keys\/abc\/credentials/);
  assert.equal(asked[1], 'Bearer sirli');
  global.fetch = async () => ({ ok: false, status: 401 });
  const bad = await check();
  assert.match(bad, /notoʻgʻri/);
  assert.ok(!bad.includes('sirli'));
  global.fetch = async (url) => (/apps\/abc\/sessions/.test(url) ? { ok: true, status: 201 } : { ok: false, status: 404 });
  assert.match(await check(), /SFU/);
  global.fetch = async () => { throw new Error('timeout'); };
  assert.match(await check(), /javob bermadi/);
});
