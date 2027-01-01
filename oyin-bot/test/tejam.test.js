// Tejamkor soʻrovlar eskisi bilan bir xil natija beradi.
const assert = require('node:assert');
const { test } = require('node:test');
const path = require('path');

process.env.DB_PATH = path.join(require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'tejam-')), 'x.db');
process.env.BOT_TOKEN ||= '1:a';
const db = require('../src/db');
const rewards = require('../src/rewards');
const love = require('../src/love');

let seed = 7;
const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
const plan = async (sql, ...args) => (await db.all(`EXPLAIN QUERY PLAN ${sql}`, ...args)).map((r) => r.detail).join(' | ');

test('sizni yoqtirganlar: super va pullik oldinda, keyin eng yangilari', async () => {
  await db.ready;
  const now = Date.now();
  for (let i = 1; i <= 300; i++) {
    await db.run('INSERT INTO oyin_users (id, name, gender, visible, banned, gone, top_until) VALUES (?, ?, ?, ?, ?, ?, ?)',
      i, `O${i}`, 'm', rnd(12) ? 1 : 0, rnd(15) ? 0 : 1, rnd(15) ? 0 : 1, rnd(20) ? 0 : now + (rnd(2) ? 1e6 : -1e6));
  }
  for (let i = 300; i > 1; i--) {
    const from = ((i * 77) % 299) + 2;
    await db.run('INSERT OR IGNORE INTO oyin_likes VALUES (?, 1, ?)', from, rnd(4) ? 1 : -1);
    if (!rnd(9)) await db.run('INSERT OR IGNORE INTO oyin_supers VALUES (?, 1, ?)', from, 'x');
    if (!rnd(8)) await db.run('INSERT OR IGNORE INTO oyin_likes VALUES (1, ?, ?)', from, rnd(2) ? 1 : -1);
    if (!rnd(25)) await db.block(1, from);
  }
  const old = await db.all(
    `SELECT u.id FROM oyin_likes l JOIN oyin_users u ON u.id = l.from_id AND u.banned = 0 AND u.gone = 0 AND u.visible = 1
     LEFT JOIN oyin_supers s ON s.from_id = u.id AND s.to_id = ?1
     WHERE l.to_id = ?1 AND l.val = 1 AND NOT EXISTS (SELECT 1 FROM oyin_blocks b WHERE (b.from_id = ?1 AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?1))
       AND NOT EXISTS (SELECT 1 FROM oyin_likes m WHERE m.from_id = ?1 AND m.to_id = u.id)
     ORDER BY s.day IS NOT NULL DESC, u.top_until > ?2 DESC, l.rowid DESC LIMIT 50`, 1, now);
  assert.equal(old.length, 50);
  assert.deepEqual((await love.likers(1, now)).map((u) => u.id), old.map((u) => u.id));
});

test('liga: oʻrnim butun jadval boʻyicha hisoblangani bilan bir xil', async () => {
  const now = Date.now();
  const week = rewards.weekOf(now);
  for (let i = 1; i <= 300; i++) await db.run('INSERT INTO oyin_league VALUES (?, ?, ?, ?)', week, i, rnd(20), rnd(5));
  const all = await rewards.board(week, 1000);
  for (const [k, r] of all.entries()) {
    if (k % 7) continue;
    const l = await rewards.league(r.id, now);
    assert.deepEqual(l.mine, { place: k + 1, points: r.points });
    assert.deepEqual(l.rows.map((x) => x.name), all.slice(0, 10).map((x) => x.name));
  }
  assert.equal((await rewards.league(9999, now)).mine, null);
  assert.match(await plan('SELECT user_id FROM oyin_league WHERE week = ? ORDER BY points DESC, updated, user_id LIMIT 10', week), /oyin_league_place/);
  assert.doesNotMatch(await plan('SELECT user_id FROM oyin_league WHERE week = ? ORDER BY points DESC, updated, user_id LIMIT 10', week), /TEMP/);
});

test('bugun koʻp birga oʻynaganlar: bazadan bir marta, keyin xotirada', async () => {
  const at = Date.now();
  const add = (id, seats, status = 'done', born = at) => db.run("INSERT INTO oyin_parties (id, size, open, status, seats, created_at) VALUES (?, 2, 1, ?, ?, ?)", id, status, JSON.stringify(seats), born);
  for (let i = 0; i < 5; i++) await add(`a${i}`, i % 2 ? [5, 6, -1] : [6, 5]);
  await add('u', [5, 6, 7]);
  await add('o', [5, 6], 'done', at - 3 * rewards.DAY_MS);
  const first = await rewards.oftenTogether(5, 6);
  for (let i = 0; i < 30 && !(await rewards.oftenTogether(5, 6)); i++) {
    await rewards.sat({ id: 'b0', seats: [5, 6], born: at }); // bir stol ikki marta sanalmaydi
    await rewards.sat({ id: 'x', seats: [5, 6], born: at - 3 * rewards.DAY_MS });
    await rewards.sat({ id: 'y', seats: [5, 6, 8], born: at });
    if (!first) assert.equal(await rewards.oftenTogether(5, 6), 6 > LIMIT);
    await rewards.sat({ id: `c${i}`, seats: [6, 5], born: at });
  }
  assert.ok(await rewards.oftenTogether(6, 5));
  assert.equal(await rewards.oftenTogether(5, 7), false);
});
const LIMIT = Number(/PAIR_GAMES = (\d+)/.exec(require('fs').readFileSync(path.join(__dirname, '../src/rewards.js'), 'utf8'))[1]);

test('botdagi kartalar: takrorsiz, oʻzgargan anketa chiqmaydi, filtr darrov ishlaydi', async () => {
  for (let i = 401; i <= 425; i++) await db.run("INSERT INTO oyin_users (id, name, gender, want, visible, age, region) VALUES (?, ?, 'f', 'any', 1, ?, 'X')", i, `Q${i}`, i < 420 ? 20 : 40);
  const me = { id: 400, gender: 'm', want: 'f', f_min: 18, f_max: 30 };
  const seen = new Set();
  for (let k = 0; k < 15; k++) {
    const u = await db.nextProfile(me);
    assert.ok(!seen.has(u.id) && u.age === 20);
    seen.add(u.id);
    await db.run('INSERT INTO oyin_likes VALUES (400, ?, -1)', u.id);
  }
  await db.run('UPDATE oyin_users SET visible = 0 WHERE id BETWEEN 401 AND 419');
  assert.equal(await db.nextProfile(me), null);
  assert.equal((await db.nextProfile({ ...me, f_max: 99 })).age, 40);
});
