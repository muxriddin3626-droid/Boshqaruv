// Turnir jarayoni: vaqt qo'lda beriladi, o'yinlar haqiqiy.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tour-')), 't.db');
delete process.env.TURSO_DATABASE_URL;
delete process.env.TOUR_START;
delete process.env.TOUR_MINUTES;
const db = require('../src/db');
const games = require('../src/games');
const tour = require('../src/tour');

const at = (time, day = '2030-01-10') => Date.parse(`${day}T${time}:00+05:00`);
const log = [];
const say = {
  remind: async (t, ids, fans) => log.push(['remind', ids, fans]),
  start: async (t, ids) => log.push(['start', ids]),
  final: async (t, rows) => log.push(['final', rows]),
};
const ended = (g) => new Promise((r) => games.events.on('end', (x) => x === g && r()));

async function play(g, winner) {
  games.join(g, 'w');
  games.join(g, 'b');
  for (const c of ['w', 'b']) games.move(g, c, g.engine.moves()[0].id);
  const done = ended(g);
  if (winner) games.resign(g, winner === g.players.w ? 'b' : 'w');
  else for (const c of ['w', 'b']) games.offerDraw(g, c);
  await done;
}

test('turnir: kun va oʻyin turi', () => {
  assert.equal(tour.currentDay(at('21:44')), '2030-01-10');
  assert.equal(tour.currentDay(at('21:45')), '2030-01-11');
  assert.equal(tour.currentDay(at('00:30')), '2030-01-10');
});

test('turnir: eslatma, juftlash, ochko, kelmagan odam va chempion', async () => {
  await db.ready;
  for (const id of [1, 2, 3, 4]) await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(4, { tour_notify: 1 });
  for (const id of [1, 2]) await tour.join(id, at('12:00'));

  await tour.tick(say, at('20:00'));
  assert.equal(log.length, 0);
  await tour.tick(say, at('20:46'));
  await tour.tick(say, at('20:47'));
  assert.deepEqual(log, [['remind', [1, 2], [4]]]);

  await tour.tick(say, at('21:00'));
  assert.deepEqual(log[1], ['start', [1, 2]]);
  const g1 = games.activeOf(1);
  assert.equal(g1, games.activeOf(2));
  assert.equal(g1.clock.w, 180000);
  await play(g1, 2);

  // o'sha raqib darhol qaytarilmaydi, kech qo'shilgan odam esa darrov o'ynaydi
  await tour.tick(say, at('21:05'));
  assert.equal(games.activeOf(1), null);
  await tour.join(3, at('21:06'));
  await tour.tick(say, at('21:06'));
  const g2 = games.activeOf(3);
  assert.ok(g2);
  await play(g2, null);

  // kelmagan tomon belgilanadi va ochko berilmaydi
  await tour.tick(say, at('21:10'));
  const g3 = [1, 2, 3].map(games.activeOf).find(Boolean);
  games.join(g3, 'w');
  g3.createdAt -= 91000;
  const done = ended(g3);
  games.sweep();
  await done;
  assert.deepEqual([g3.status, g3.fault], ['cancelled', ['b']]);
  await tour.pause(g3.tour, g3.players.b);
  assert.equal((await tour.table('2030-01-10')).find((r) => r.id === g3.players.b).active, 0);

  // tugash vaqtida ketayotgan o'yin oxirigacha kutiladi
  for (const id of [1, 2, 3]) await tour.leave(id, at('21:20'));
  for (const id of [2, 4]) await tour.join(id, at('21:20'));
  await tour.tick(say, at('21:40'));
  const g4 = games.activeOf(2);
  assert.equal(g4, games.activeOf(4));
  await tour.tick(say, at('21:46'));
  assert.equal(log.length, 2);
  await play(g4, 2);
  await tour.tick(say, at('21:47'));
  await tour.tick(say, at('21:48'));
  assert.equal(log.length, 3);
  const [first] = log[2][1];
  assert.equal(first.id, 2);
  assert.ok(first.points >= 4);
  assert.equal(await tour.crowns(2), 1);
});

test('turnir: server uxlab qolgan boʻlsa, eski turnir yopiladi', async () => {
  await tour.join(1, at('12:00', '2030-01-11'));
  log.length = 0;
  await tour.tick(say, at('09:00', '2030-01-12'));
  assert.equal(log.length, 1);
  assert.equal(log[0][1][0].points, 0);
});
