// X bosib chiqib ketgan odamning oʻyini orqasidan yurib ketavermaydi; tez qaytganga hech narsa boʻlmaydi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const games = require('../src/games');
const lobby = require('../src/lobby');
const party = require('../src/party');
const robot = require('../src/robot');
const away = require('../src/away');

const log = [];
away.setSay({ warn: async (id, r, sec) => (log.push(['warn', id, sec]), { message_id: 5 }), over: (id, r, how, message) => log.push([how, id, message]) });
const start = Date.now();
const after = (sec) => away.tick(start + sec * 1000);
test.before(async () => {
  await db.ready;
  await robot.init();
  for (let id = 1; id <= 9; id++) await db.touchUser({ id, first_name: `U${id}` });
});
test.beforeEach(() => (log.length = 0));

test('robot bilan oʻyin: ogohlantiriladi, 30 soniyada yopiladi; qaytgan odamniki davom etadi', async () => {
  await lobby.withRobot(1, 'checkers', 'easy');
  const g = games.activeOf(1);
  games.join(g, games.colorOf(g, 1));
  let here = false;
  g.online = () => here;
  away.left(g, 1, start);
  await after(3);
  assert.deepEqual(log, [], 'sahifa qayta ulanib olishi mumkin');
  await after(6);
  await after(8);
  assert.deepEqual(log, [['warn', 1, 24]]);
  here = true;
  await after(40);
  assert.equal(g.status, 'active');
  here = false;
  away.left(g, 1, start);
  await after(6);
  await after(31);
  assert.deepEqual([g.status, games.activeOf(1), log.at(-1)], ['cancelled', null, ['closed', 1, 5]]);
});

test('odam bilan oʻyin: 60 soniyada qaytmagan yutqazadi', async () => {
  await lobby.begin('four', 2, 3);
  const g = games.activeOf(2);
  for (const c of ['w', 'b']) games.join(g, c);
  games.move(g, 'w', '0');
  games.move(g, 'b', '1');
  away.left(g, 2, start);
  await after(31);
  assert.equal(g.status, 'active');
  await after(61);
  assert.deepEqual([g.status, g.reason, g.winner === games.colorOf(g, 3)], ['done', 'ketdi', true]);
});

test('stol: yolgʻiz oʻynagan yopiladi, odamlar bilan boʻlsa oʻyin qolganlarga davom etadi, kutayotgan stol tegilmaydi', async () => {
  const { table: a } = await party.create(4, 'xokkey', 2);
  away.left(a, 4, start);
  await after(500);
  assert.equal(a.status, 'open', 'doʻstini kutyapti');
  await party.fill(a);
  await after(531);
  assert.equal(a.status, 'cancelled');

  const { table: b } = await party.create(5, 'rang', 3);
  await party.join(6, b.id);
  await party.fill(b);
  away.left(b, 5, start);
  await after(31);
  assert.equal(party.activeOf(5), b);
  await after(61);
  assert.deepEqual([b.status, party.activeOf(5), party.activeOf(6), log.at(-1)[0]], ['active', null, b, 'left']);
  assert.equal(await away.quit(b, 5), null, 'ikki marta chiqib boʻlmaydi');
  assert.equal(await away.quit(b, 6), 'closed');
});
