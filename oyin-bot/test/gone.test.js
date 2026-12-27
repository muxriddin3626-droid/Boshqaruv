// Botni bloklab ketganlarni aniqlash: 403 javob va bir martalik tekshiruv.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 'g.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const gone = require('../src/gone');

const refuse = (code, description) => Object.assign(new Error(description), { response: { error_code: code, description } });
const isGone = async (id) => (await db.getUser(id)).gone > 0;

test('faqat haqiqiy blok belgilanadi, xato yuqoriga oʻtadi', async () => {
  await db.ready;
  for (const id of [1, 2, 3, 4]) await db.touchUser({ id, first_name: `U${id}` });
  const errors = {
    1: refuse(403, 'Forbidden: bot was blocked by the user'), 2: refuse(403, "Forbidden: bot can't initiate conversation with a user"),
    3: refuse(400, 'Bad Request: chat not found'), 4: refuse(403, 'Forbidden: user is deactivated'),
  };
  const proto = { async callApi(method, { chat_id: id }) { if (errors[id]) throw errors[id]; return 'ok'; } };
  gone.patch(proto);
  for (const id of [1, 2, 3, 4]) await assert.rejects(proto.callApi('sendMessage', { chat_id: id }), errors[id]);
  assert.equal(await proto.callApi('sendMessage', { chat_id: 9 }), 'ok');
  assert.deepEqual(await Promise.all([1, 2, 3, 4].map(isGone)), [true, false, false, true]);
  await gone.clear(1);
  assert.equal(await isGone(1), false);
});

test('ism emoji oʻrtasidan kesilmaydi, baza buzuq matn olmaydi', async () => {
  const u = await db.touchUser({ id: 50, first_name: `${'A'.repeat(39)}🌸🌸` });
  assert.equal(u.name, 'A'.repeat(39));
  assert.equal((await db.touchUser({ id: 51, first_name: 'Gul 🌸👨‍👩‍👧' })).name, 'Gul 🌸👨‍👩‍👧');
  await db.setUser(50, { about: 'salom \ud83c' });
  await db.batch([{ sql: 'UPDATE oyin_users SET city = ? WHERE id = 50', args: ['Buxoro\udf38'] }]);
  const { about, city } = await db.getUser(50);
  assert.deepEqual([about, city], ['salom ', 'Buxoro']);
});

test('eski bloklaganlar bir marta tekshiriladi', async () => {
  for (const id of [11, 12, 13]) await db.touchUser({ id, first_name: `U${id}` });
  for (const id of [11, 12]) await db.setUser(id, { visible: 1 });
  const asked = [];
  const telegram = { sendChatAction: async (id) => { asked.push(id); if (id === 12) { await gone.mark(id); throw refuse(403, 'blocked'); } } };
  assert.equal(await gone.check(telegram, 1), 2); // 4 va 12
  assert.deepEqual(asked, [11, 12], 'faqat koʻrinadigan anketalar');
  assert.equal(await gone.check(telegram, 1), null);
  assert.equal(asked.length, 2);
});

test('ketganlar hisobi: vaqt, oʻyin, oxirgi xabar; ism va ID chiqmaydi', async () => {
  const leavers = require('../src/leavers');
  const before = await leavers.stats();
  for (const id of [21, 22]) await db.touchUser({ id, first_name: `Yashirin${id}` });
  await db.run("INSERT INTO oyin_tastes (user_id, kind, n) VALUES (22, 'chess', 4)");
  const proto = { async callApi() { return 'ok'; } };
  gone.patch(proto);
  await proto.callApi('sendMessage', { chat_id: 21, text: '🎮 Shaxmat\n\nRaqib tayyor. Oʻynaysizmi?' });
  await gone.mark(21);
  const s = await leavers.stats();
  assert.deepEqual([s.jami - before.jami, s.ketgan - before.ketgan, s.oxirgi.taklif], [2, 1, 1]);
  assert.deepEqual(s.oyin['3+ ta'], [1, 0]);
  assert.ok(s.vaqt['10 daqiqa ichida'] >= 1);
  const text = leavers.text(s);
  assert.match(text, /«Oʻynaysizmi\?» taklifi: 1/);
  assert.ok(!/Yashirin|undefined|NaN/.test(text + JSON.stringify(s)));
  await gone.clear(21);
  assert.equal((await db.getUser(21)).gone_why, null);
});

test('ketish oldidan: birinchi va oxirgi oʻyin, natija, qancha oʻtib ketgani', async () => {
  const leavers = require('../src/leavers');
  const now = Date.now();
  const old = now - 5 * 60 * 60 * 1000;
  for (const id of [31, 32]) await db.touchUser({ id, first_name: `Yashirin${id}` });
  await db.setUser(31, { created_at: old, gone: old + 5 * 60 * 1000 });
  await db.setUser(32, { created_at: old });
  await db.run("INSERT INTO oyin_games (id, kind, white, black, status, moves, white_ms, black_ms, winner, created_at) VALUES ('z1', 'nardi', 31, 32, 'done', '0123456789', 1, 1, 'b', ?)", old + 3 * 60 * 1000);
  await db.run("INSERT INTO oyin_parties (id, size, open, status, seats, moves, created_at, kind) VALUES ('z2', 2, 1, 'done', '[31,-1]', '', ?, 'xokkey')", old + 60 * 1000);
  const s = await leavers.deep(now);
  assert.deepEqual([s.birinchi['p:xokkey'], s.birinchi.nardi, s.oxirgi.nardi], [[1, 1], [1, 0], [2, 1]]);
  assert.deepEqual([s.natija.yutqazgan, s.natija.yutgan, s.oraliq['3 daqiqa']], [[1, 1], [1, 0], 1]);
  assert.ok(!/Yashirin/.test(JSON.stringify(s)));
});
