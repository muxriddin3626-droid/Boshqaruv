// Qo'shimcha robotlar: raqib topilmaganda qo'shiladi, kuchsiz o'ynaydi, admin o'chira oladi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
process.env.ROBOT_PACE = '0.03';
const db = require('../src/db');
const games = require('../src/games');
const lobby = require('../src/lobby');
const party = require('../src/party');
const robot = require('../src/robot');

test.before(async () => {
  await db.ready;
  await robot.init();
  for (const id of [1, 2]) await db.touchUser({ id, first_name: `U${id}` });
  await db.run('UPDATE oyin_users SET starts = 3 WHERE id IN (1, 2)'); // yangi odamga yengil robot: test/yengil.test.js
});

const auto = async (kind = 'checkers') => {
  await lobby.search(1, kind);
  await db.run('UPDATE oyin_queue SET since = 0');
  await lobby.addRobots();
  const g = games.activeOf(1);
  return [g, games.colorOf(g, 1), Object.values(g.players).find((id) => id < 0)];
};
let clock = 1000;
const past = (id, winner, reason = 'x') =>
  db.run("INSERT INTO oyin_games (id, kind, white, black, status, white_ms, black_ms, winner, reason, created_at) VALUES (?, 'checkers', 1, -11, 'done', 1, 1, ?, ?, ?)", id, winner, reason, clock++);

test('navbatdagi odamga qoʻshimcha robot keladi, 🤖 belgisi bilan', async () => {
  const [g, , id] = await auto();
  assert.ok(robot.EXTRA.includes(id));
  assert.equal(robot.EXTRA.length, 6);
  for (const u of Object.values(g.users).filter((x) => x.id < 0)) assert.match(u.name, /🤖/);
  await games.resign(g, games.colorOf(g, 1));
});

test('robot kuchsiz, faqat ketma-ket 3 marta yutgan odamga sal qiyinroq', async () => {
  const g = { id: 'yangi', kind: 'checkers', players: { w: 1, b: -11 } };
  assert.equal(await robot.fairLevel(g), 'gentle');
  for (const [id, winner, level] of [['a', 'w', 'gentle'], ['b', 'w', 'gentle'], ['c', 'w', 'easy'], ['d', null, 'gentle'], ['e', 'b', 'gentle']]) {
    await past(id, winner);
    assert.equal(await robot.fairLevel(g), level);
  }
  assert.equal(await robot.fairLevel({ ...g, kind: 'chess' }), 'gentle', 'har oʻyin alohida');
});

test('qoʻshimcha robot haqiqatan yuradi', async () => {
  const [g, me] = await auto('four');
  games.join(g, me);
  if (g.engine.turn === me) games.move(g, me, g.engine.moves()[0].id);
  for (let k = 0; k < 100 && g.engine.turn !== me; k++) await new Promise((r) => setTimeout(r, 50));
  assert.ok(g.moves.length >= 1);
  assert.equal(g.engine.turn, me, 'robot yurdi, navbat odamda');
  assert.equal(g.level, 'gentle');
  games.resign(g, me);
});

test('admin oʻchirsa, eski robotlar qoladi va sozlama saqlanadi', async () => {
  assert.equal(robot.seats().length, 16);
  await robot.setExtra(false);
  assert.equal(robot.seats().length, 10);
  const [g, me, id] = await auto('chess');
  assert.ok(!robot.EXTRA.includes(id));
  games.resign(g, me);
  const { table } = await party.find(2, 'ludo', 4);
  await party.fill(table);
  assert.ok(!table.seats.some((x) => robot.EXTRA.includes(x)));
  await party.leave(2);
  assert.equal((await db.one("SELECT value FROM oyin_settings WHERE key = 'extra_robots'")).value, '0');
  await robot.setExtra(true);
  assert.equal(robot.extraOn(), true);
});

test('robot 10 soniyada keladi, odam topilsa kelmaydi', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  const turn = async () => { for (let k = 0; k < 30; k++) await new Promise((r) => setImmediate(r)); };
  assert.equal(await lobby.search(1, 'gomoku'), 'waiting');
  t.mock.timers.tick(9500);
  await turn();
  assert.equal(games.activeOf(1), null);
  t.mock.timers.tick(600);
  await turn();
  const g = games.activeOf(1);
  assert.ok(Object.values(g.players).some((id) => id < 0));
  t.mock.timers.reset();
  await games.drop(g);
});
