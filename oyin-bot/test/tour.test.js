// Turnir jarayoni: vaqt qo'lda beriladi, o'yinlar haqiqiy.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tour-')), 't.db');
process.env.ROBOT_PACE = '0.03';
delete process.env.TURSO_DATABASE_URL;
delete process.env.TOUR_START;
delete process.env.TOUR_MINUTES;
const db = require('../src/db');
const games = require('../src/games');
const tour = require('../src/tour');
const robot = require('../src/robot');

const at = (time, day = '2030-01-10') => Date.parse(`${day}T${time}:00+05:00`);
const log = [];
const say = {
  remind: async (t, ids, fans) => log.push(['remind', ids, fans]),
  start: async (t, ids) => log.push(['start', ids]),
  final: async (t, rows, champion) => log.push(['final', rows, champion]),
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
  await robot.init();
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
  const g3 = [1, 2, 3].map(games.activeOf).find((g) => g && !g.robot);
  // uchinchi odam: boshqalar o'ynayotganda 90 soniya kutadi, keyin robot oladi
  const third = [1, 2, 3].find((id) => !games.activeOf(id));
  await tour.tick(say, at('21:11'));
  assert.equal(games.activeOf(third), null);
  await tour.tick(say, at('21:12'));
  const spare = games.activeOf(third);
  assert.ok(spare.robot);
  await games.resign(spare, games.colorOf(spare, third));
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

test('turnir: yolgʻiz qatnashchi robot bilan oʻynaydi, chempion boʻlmaydi', async () => {
  const day = '2030-01-14';
  await tour.join(1, at('12:00', day));
  log.length = 0;
  await tour.tick(say, at('21:00', day));
  assert.equal(games.activeOf(1), null);
  await tour.tick(say, at('21:01', day));
  const g = games.activeOf(1);
  assert.ok(g.robot);
  assert.equal(g.tour, day);
  const me = games.colorOf(g, 1);
  games.join(g, me);
  const done = ended(g);
  for (let n = 0; n < 200 && g.moves.length < 2; n++) {
    if (g.engine.turn === me && g.moves.length < 2) games.move(g, me, g.engine.moves()[0].id);
    await new Promise((r) => setTimeout(r, 25));
  }
  await games.finish(g, me, 'taslim');
  await done;
  assert.equal(g.delta, undefined);
  const [row] = await tour.table(day);
  assert.deepEqual([row.points, row.wins, row.humans, row.games], [1, 0, 0, 1]);
  const before = await tour.crowns(1);
  await tour.tick(say, at('21:50', day));
  assert.equal(log.at(-1)[0], 'final');
  assert.equal(log.at(-1)[2], null);
  assert.equal(await tour.crowns(1), before);
});
