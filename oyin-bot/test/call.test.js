const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 'c.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const friends = require('../src/friends');
const games = require('../src/games');
const lobby = require('../src/lobby');
const party = require('../src/party');
const robot = require('../src/robot');
const call = require('../src/call');

const asks = [];
const overs = [];
call.setSay({
  ask: async (id, c) => (asks.push([id, c]), { message_id: 5 }),
  over: (id) => overs.push(id),
});
const until = async (fn, what) => {
  for (let i = 0; i < 200; i++) {
    if (await fn()) return;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error(what);
};
const calm = () => new Promise((r) => setTimeout(r, 60));
const taste = (id, kind, n = 1) => db.run('INSERT OR REPLACE INTO oyin_tastes (user_id, kind, n) VALUES (?, ?, ?)', id, kind, n);
async function person(id, kind, extra) {
  await db.touchUser({ id, first_name: `U${id}` });
  if (extra) await db.setUser(id, extra);
  if (kind) await taste(id, kind);
  friends.touch(id);
}
const since = async (id) => (await db.one('SELECT since FROM oyin_queue WHERE user_id = ?', id))?.since;

test('eski oʻyinlardan qiziqish toʻldiriladi', async () => {
  await db.ready;
  await robot.init();
  await db.run("INSERT INTO oyin_games (id, kind, white, black, status, white_ms, black_ms, created_at) VALUES ('a', 'chess', 900, -1, 'done', 1, 1, 1)");
  await db.run("INSERT INTO oyin_parties (id, kind, size, open, status, seats, created_at) VALUES ('b', 'ilon', 3, 1, 'done', '[900,901,-2]', 1)");
  await call.init();
  await call.init();
  const rows = (await db.all('SELECT user_id, kind, n FROM oyin_tastes ORDER BY user_id, kind')).map((r) => [r.user_id, r.kind, r.n]);
  assert.deepEqual(rows, [[900, 'chess', 1], [900, 'p:ilon', 1], [901, 'p:ilon', 1]]);
});

test('taklif faqat shu oʻyinni yoqtiradigan, boʻsh va onlayn odamga boradi', async () => {
  await person(1, 'sea');
  await person(2, 'chess');
  await person(3, 'nardi'); // boshqa o'yin
  await person(4, 'chess', { call_off: 1 });
  await person(5, 'chess', { banned: 1 });
  await person(9005, 'chess', { gone: 1 }); // botni bloklagan
  await person(6, 'chess', { step: 'age' }); // savolga javob yozyapti
  await person(7, 'chess');
  await db.block(7, 1);
  await person(8, 'chess');
  await lobby.withRobot(8, 'nardi', 'easy'); // o'ynayapti
  await db.touchUser({ id: 9, first_name: 'U9' });
  await taste(9, 'chess'); // onlayn emas
  const before = Date.now();
  assert.equal(await lobby.search(1, 'chess'), 'waiting');
  await until(() => asks.length, 'taklif');
  await calm();
  assert.deepEqual(asks.map(([id]) => id), [2]);
  assert.ok((await since(1)) < before + 5000, 'robot baribir 10 soniyada keladi');

  const { code } = asks[0][1];
  assert.equal(call.take(3, code), null, 'begona kod ishlamaydi');
  const c = call.take(2, code);
  assert.equal(await lobby.meet(2, c.host, c.kind), 'started');
  assert.deepEqual(Object.values(games.activeOf(1).players).sort(), [1, 2]);
  assert.equal(call.take(2, code), null, 'taklif bir martalik');
  await until(async () => (await db.one("SELECT n FROM oyin_tastes WHERE user_id = 2 AND kind = 'chess'")).n === 2, 'qiziqish oshdi');
});

test('taklif koʻpaymaydi: orada tanaffus, qidiruv tugasa ham taklif 10 daqiqa turadi', async () => {
  asks.length = overs.length = 0;
  for (const id of [11, 12, 13]) await person(id, 'sea');
  for (const id of [14, 15]) await person(id, 'domino');
  await taste(15, 'domino', 9);
  await lobby.search(11, 'domino');
  await until(() => asks.length === 2, 'ikki taklif');
  assert.equal(asks[0][0], 15, 'koʻp oʻynagan oldinda');
  await calm();
  const [, c] = asks[0];
  await lobby.cancel(11);
  await calm();
  assert.deepEqual(overs, [], 'raqib band boʻlsa ham xabar oʻchib qolmaydi');
  assert.equal(call.take(15, c.code), c);
  assert.equal(await lobby.meet(15, 11, 'domino'), 'late');
  call.expire(c);
  assert.deepEqual(overs, [14], 'vaqti oʻtgach javob bermaganniki yangilanadi');
  assert.equal(call.take(14, c.code), null);
  const at = Date.now();
  await lobby.search(12, 'domino');
  await calm();
  assert.equal(asks.length, 2, '30 daqiqa ichida qayta yozilmaydi');
  const { call_quiet: until30 } = await db.one('SELECT call_quiet FROM oyin_users WHERE id = 15');
  assert.ok(Math.abs(until30 - at - 30 * 60e3) < 20e3, 'bot qayta ishga tushsa ham eslab qoladi');
  assert.ok((await since(12)) < at + 5000, 'taklif ketmasa robot kechikmaydi');
});

test('davra stoli: taklif, 18+ va stol toʻlishi', async () => {
  asks.length = overs.length = 0;
  await person(21, 'sea', db.ageFields(25));
  await person(22, 'p:krokodil', db.ageFields(15));
  await person(23, 'p:krokodil', db.ageFields(30));
  const { table: k } = await party.find(21, 'krokodil', 3);
  await until(() => asks.length, 'krokodil');
  await calm();
  assert.deepEqual(asks.map(([id]) => id), [23], '18 yoshga toʻlmaganga bormaydi');
  assert.equal(call.take(23, asks[0][1].code).table, k);
  assert.equal((await party.join(23, k.id)).state, 'ok');

  asks.length = 0;
  for (const id of [31, 32]) await person(id, 'sea');
  for (const id of [33, 34]) await person(id, 'p:penalti');
  const { table: t } = await party.find(31, 'penalti', 2);
  await until(() => asks.length === 2, 'penalti');
  await calm();
  assert.ok(party.view(t, 0).fillIn <= 10000, 'robotlar baribir 10 soniyada oʻtiradi');
  await party.join(33, call.take(33, asks[0][1].code).table.id);
  assert.equal(t.status, 'active');
  assert.deepEqual(overs, []);
  // Ulgurmagan odam: stol odamlar bilan toʻlgan boʻlsa joy yoʻq.
  assert.equal(call.take(34, asks[1][1].code).table, t);
  assert.equal((await party.replace(34, t.id)).state, 'gone');
  // Do'stlar uchun yopiq stolga begonalar chaqirilmaydi.
  asks.length = 0;
  await person(35, 'p:ludo');
  await party.create(32, 'ludo', 2);
  await calm();
  assert.equal(asks.length, 0);
});

test('yangi odamga ham boradi, lekin oʻyinni biladiganlar oldinda', async () => {
  asks.length = 0;
  await person(41, 'sea');
  await person(42); // hali hech narsa o'ynamagan
  await person(43, 'gomoku');
  await person(44, 'nardi'); // faqat boshqa o'yin
  assert.deepEqual((await call.fans(41, 'gomoku')).map((u) => u.id), [43, 42]);
  await lobby.search(41, 'gomoku');
  await until(() => asks.length === 2, 'ikki taklif');
  await person(45, null, { call_off: 1 });
  await person(46, null, db.ageFields(15));
  await calm();
  assert.deepEqual((await call.fans(41, 'p:krokodil', true)).map((u) => u.id), [], 'oʻchirgan va yoshi kichik yangi odamga bormaydi');
  assert.deepEqual((await call.fans(41, 'p:ludo')).map((u) => u.id).filter((id) => id > 41), [46]);
});
