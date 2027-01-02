const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 'r.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const rewards = require('../src/rewards');

const NOW = Date.parse('2026-12-23T12:00:00+05:00'); // chorshanba
const user = (id) => db.touchUser({ id, first_name: `U${id}` });
const coins = async (id) => (await db.getUser(id)).coins;

test.before(() => db.ready);

test("kunlik sovg'a: kuniga bir marta, ketma-ketlik va uzilish (Toshkent vaqti)", async () => {
  await user(1);
  assert.deepEqual(await rewards.claim(1, NOW), { coins: 20, streak: 1 });
  assert.equal(await rewards.claim(1, NOW + 3600e3), null);
  // Toshkentda yarim tundan o'tdi, UTC da hali o'sha kun
  assert.deepEqual(await rewards.claim(1, Date.parse('2026-12-24T00:30:00+05:00')), { coins: 30, streak: 2 });
  let at = Date.parse('2026-12-25T10:00:00+05:00');
  for (let i = 3; i <= 9; i++, at += rewards.DAY_MS) assert.equal((await rewards.claim(1, at)).coins, [40, 50, 60, 70, 100, 100, 100][i - 3]);
  assert.deepEqual(await rewards.claim(1, at + rewards.DAY_MS), { coins: 20, streak: 1 });
  assert.equal((await db.getUser(1)).best_streak, 9);
  const both = await Promise.all([1, 2, 3].map(() => rewards.claim(1, at + 2 * rewards.DAY_MS)));
  assert.equal(both.filter(Boolean).length, 1, 'bir vaqtda bosilsa ham bitta');
});

test("mukofot: g'alaba, kunlik chegara, daraja", async () => {
  await user(2);
  let up;
  for (let i = 0; i < 25; i++) {
    const r = await rewards.pay(2, rewards.PAY.win, NOW);
    if (r?.up && !up) up = r.up;
  }
  const u = await db.getUser(2);
  assert.equal(u.coins, 400, '20 ta oʻyindan keyin berilmaydi');
  assert.equal(u.xp, 400);
  assert.equal(up, '🌿 Shogird');
  assert.ok(await rewards.pay(2, rewards.PAY.win, NOW + rewards.DAY_MS), 'ertasi kuni yana beriladi');
  assert.equal(rewards.level(0).n, 1);
  assert.equal(rewards.level(99999).to, null);
});

test('bir raqib bilan kuniga 5 ta oʻyin, qisqa oʻyin hisoblanmaydi', async () => {
  await user(3);
  await user(4);
  const g = { players: { w: 3, b: 4 }, winner: 'w', robot: false, moves: Array(20) };
  const results = [];
  for (let i = 0; i < 7; i++) {
    await db.run("INSERT INTO oyin_games (id, kind, white, black, status, white_ms, black_ms, created_at) VALUES (?, 'chess', ?, ?, 'done', 1, 1, ?)", `g${i}`, i % 2 ? 3 : 4, i % 2 ? 4 : 3, Date.now());
    results.push(Boolean((await rewards.game(g)).w));
  }
  assert.deepEqual(results, [true, true, true, true, true, false, false]);
  assert.deepEqual(await rewards.game({ ...g, moves: Array(4) }), {});
  assert.equal((await rewards.game({ ...g, robot: true, players: { w: 3, b: -1 } })).b, undefined);
});

test("do'kon: pul yetmasa olinmaydi, ikki marta yechilmaydi, faqat o'zinikini taqadi", async () => {
  await user(5);
  assert.equal(await rewards.buy(5, 'back', 'blue'), 'poor');
  assert.equal(await rewards.buy(5, 'back', 'yoq'), 'unknown');
  assert.equal(await rewards.buy(5, '__proto__', 'x'), 'unknown');
  await db.setUser(5, { coins: 250 });
  assert.deepEqual((await Promise.all([1, 2].map(() => rewards.buy(5, 'back', 'blue')))).filter((x) => x === 'ok').length, 1);
  assert.equal(await coins(5), 150);
  assert.equal(await rewards.buy(5, 'felt', 'blue'), 'ok', 'nomi bir xil, turi boshqa');
  assert.equal(await coins(5), 0);
  assert.equal(rewards.wearing(await db.getUser(5), 'back'), 'blue');
  assert.equal(await rewards.wear(5, 'back', 'gold'), false);
  assert.equal(await rewards.wear(5, 'back', 'red'), true);
});

test('liga: hafta dushanbada tugaydi, sovrin bir marta beriladi', async () => {
  assert.equal(rewards.weekOf(NOW), '2026-12-21');
  assert.equal(rewards.weekOf(Date.parse('2026-12-27T23:59:00+05:00')), '2026-12-21');
  assert.equal(rewards.weekOf(Date.parse('2026-12-28T00:01:00+05:00')), '2026-12-28');
  await db.run('DELETE FROM oyin_league');
  for (const [id, n] of [[11, 3], [12, 1], [13, 2], [14, 1]]) {
    await user(id);
    for (let i = 0; i < n; i++) await rewards.pay(id, { coins: 0, xp: 0, points: 3 }, NOW + i);
  }
  const l = await rewards.league(14, NOW);
  assert.deepEqual(l.rows.map((r) => r.name), ['U11', 'U13', 'U12', 'U14']);
  assert.deepEqual(l.mine, { place: 4, points: 3 });
  const said = [];
  const say = async (rows) => said.push(rows.length);
  await rewards.closeWeeks(say, NOW);
  assert.equal(said.length, 0, 'hafta tugamagan');
  const next = NOW + 7 * rewards.DAY_MS;
  await rewards.closeWeeks(say, next);
  await rewards.closeWeeks(say, next);
  assert.deepEqual(said, [4]);
  assert.deepEqual(await Promise.all([11, 13, 12, 14].map(coins)), [300, 200, 100, 0]);
  assert.ok((await rewards.badges(await db.getUser(11))).find((b) => b.icon === '🏆').got);
  assert.equal((await rewards.league(11, next)).rows.length, 0);
});
