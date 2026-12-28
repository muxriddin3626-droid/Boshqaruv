// Ikki kishi alohida-alohida robot bilan oʻynayotgan boʻlsa ham bir-biriga taklif qilinadi, faqat ikkalasi rozi boʻlsa ulanadi.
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
const swap = require('../src/swap');

const asked = [];
const over = [];
swap.setSay({ ask: (id) => asked.push(id), over: (id) => over.push(id) });
test.before(async () => {
  await db.ready;
  await robot.init();
  for (let id = 1; id <= 20; id++) await db.touchUser({ id, first_name: `U${id}` });
});
const bot = async (id, kind = 'checkers') => {
  await lobby.withRobot(id, kind, 'easy');
  return games.activeOf(id);
};
const open = (r) => (r.online = () => true);
const table = async (id, kind, size) => {
  const { table: t } = await party.create(id, kind, size);
  await party.fill(t);
  return t;
};
const visit = (g, id) => games.view(g, games.colorOf(g, id)).visit;

test('ikkalasi robotni tanlagan: ikkalasidan soʻraladi, ikkalasi rozi boʻlsa 0 dan ulanadi', async () => {
  const [a, b, c] = [await bot(1), await bot(2), await bot(3, 'chess')];
  open(a);
  await swap.tick();
  assert.deepEqual([visit(a, 1), visit(b, 2), visit(c, 3)], [true, true, false]);
  assert.deepEqual(asked, [2], 'doskasi yopiq odamga bot yozadi');
  assert.equal(await swap.answer(a, 1, true), 'wait');
  assert.equal(visit(a, 1), 'wait');
  assert.equal(await swap.answer(b, 2, true), 'started');
  const g = games.activeOf(1);
  assert.equal(g, games.activeOf(2));
  assert.deepEqual([g.robot, g.moves.length, a.status, b.status], [false, 0, 'cancelled', 'cancelled']);
  await games.resign(g, 'w');
});

test('yoʻq desa oʻyini qoladi va qayta soʻralmaydi; javob kelmasa kutgan odamga aytiladi', async () => {
  const [a, b] = [await bot(4), await bot(5)];
  await swap.tick();
  assert.equal(await swap.answer(a, 4, true), 'wait');
  assert.equal(await swap.answer(b, 5, false), null);
  assert.deepEqual([visit(a, 4), visit(b, 5), games.activeOf(4), games.activeOf(5)], [false, false, a, b]);
  assert.deepEqual(over, [4]);
  await swap.tick();
  assert.equal(visit(b, 5), false);
  assert.equal(await swap.answer(b, 9, true), null, 'begona javob bera olmaydi');

  const [d, e] = [await bot(6, 'four'), await bot(7, 'four')];
  [d, e].forEach(open);
  await swap.tick();
  assert.equal(visit(d, 6), true);
  await swap.tick(Date.now() + 46000);
  assert.deepEqual([visit(d, 6), visit(e, 7)], [false, false], 'javobsiz soʻrov oʻchadi');
  for (const id of [4, 5, 6, 7]) await games.resign(games.activeOf(id), games.colorOf(games.activeOf(id), id));
});

test('qidirayotgan odam keyinroq ochilgan robot oʻyiniga ham taklif qilinadi, bloklangan odam uchramaydi', async () => {
  await lobby.search(8, 'gomoku');
  const g = await bot(9, 'gomoku');
  await swap.tick();
  assert.equal(g.visitor, 8);
  assert.equal(await swap.answer(g, 9, true), 'started');
  assert.equal(games.activeOf(8), games.activeOf(9));
  await games.resign(games.activeOf(8), 'w');
  await db.run('INSERT INTO oyin_blocks (from_id, to_id) VALUES (10, 11)');
  const [a, b] = [await bot(10, 'sea'), await bot(11, 'sea')];
  await swap.tick();
  assert.deepEqual([visit(a, 10), visit(b, 11)], [false, false]);
});

test('stollar: xokkey va 4 kishilik karta ulanadi, 18+ oʻyinda yoshi nomaʼlum odam begonaga taklif qilinmaydi', async () => {
  for (const [x, y, kind, size] of [[12, 13, 'xokkey', 2], [14, 15, 'rang', 4]]) {
    const [a, b] = [await table(x, kind, size), await table(y, kind, size)];
    await swap.tick();
    assert.equal(party.view(a, party.seatOf(a, x)).visit, true);
    assert.equal(await swap.answer(a, x, true), 'wait');
    assert.equal(await swap.answer(b, y, true), 'started');
    const t = party.activeOf(x);
    assert.equal(t, party.activeOf(y));
    assert.deepEqual([t.status, t.seats.length, t.seats.filter(party.human).length, a.status], ['active', size, 2, 'cancelled']);
    for (const id of [x, y]) await party.leave(id);
  }
  const adult = Object.keys(party.KINDS).find((k) => party.KINDS[k].adult && !party.KINDS[k].team);
  const size = party.KINDS[adult].sizes[0];
  const [a, b] = [await table(16, adult, size), await table(17, adult, size)];
  await swap.tick();
  assert.deepEqual([a.mate, b.mate].map(Boolean), [false, false]);
});

test('har xil oʻyinda robot bilan oʻynayotganlar ham ulanadi: shaxmat va xokkey', async () => {
  for (const g of games.open()) await games.resign(g, games.isRobot(g.players.w) ? 'b' : 'w');
  for (const id of [16, 17]) await party.leave(id);
  for (const [x, y] of [[18, 19], [19, 18]]) {
    const [g, t] = [await bot(x, 'chess'), await table(y, 'xokkey', 2)];
    [g, t].forEach(open);
    const at = Date.now();
    await swap.tick(at);
    assert.equal(visit(g, x), false, 'avval oʻz oʻyinidan qidiriladi');
    [g, t].forEach((r) => (r.seenAt = at - 9000));
    await swap.tick();
    const to = [games.view(g, games.colorOf(g, x)).visitTo, party.view(t, party.seatOf(t, y)).visitTo];
    assert.equal(to.filter(Boolean).length, 1, 'faqat bittasi oʻyinini almashtiradi');
    assert.match(to.find(Boolean), /Shaxmat|Aeroxokkey/);
    assert.equal(await swap.answer(g, x, true), 'wait');
    assert.equal(await swap.answer(t, y, true), 'started');
    if (to[1]) {
      const n = games.activeOf(x);
      assert.ok(n && n === games.activeOf(y) && !n.robot && n.kind === 'chess');
      await games.resign(n, 'w');
    } else {
      const n = party.activeOf(x);
      assert.ok(n && n === party.activeOf(y) && n.status === 'active' && n.seats.every(party.human));
      for (const id of [x, y]) await party.leave(id);
    }
  }
});

test('boshqa oʻyinga "yoʻq" degan odamdan 10 daqiqa soʻralmaydi, ikkalasining oʻyini qoladi', async () => {
  const [a, b] = [await bot(18, 'chess'), await bot(19, 'nardi')];
  for (const r of [a, b]) Object.assign(r, { online: () => true, seenAt: 1 });
  await swap.tick();
  assert.deepEqual([visit(a, 18), visit(b, 19)], [true, true]);
  await swap.answer(a, 18, false);
  assert.deepEqual([visit(b, 19), games.activeOf(18), games.activeOf(19)], [false, a, b]);
  for (const [g, id] of [[a, 18], [b, 19]]) await games.resign(g, games.colorOf(g, id));
  const [c, d] = [await bot(18, 'chess'), await bot(19, 'nardi')];
  for (const r of [c, d]) Object.assign(r, { online: () => true, seenAt: 1 });
  await swap.tick();
  assert.deepEqual([visit(c, 18), visit(d, 19)], [false, false]);
  for (const [g, id] of [[c, 18], [d, 19]]) await games.resign(g, games.colorOf(g, id));
});

test('"Odam bilan oʻynash": kutayotgan stolga yoki qidirayotgan odamga ulaydi', async () => {
  const katalog = require('../src/katalog');
  const me = await db.getUser(20);
  await db.run('DELETE FROM oyin_queue');
  assert.deepEqual(await katalog.anyone(me), { kind: 'checkers' });
  await lobby.search(1, 'domino');
  assert.deepEqual(await katalog.anyone(me), { kind: 'domino' });
  await lobby.cancel(1);
  const { table: t } = await party.find(2, 'penalti', 2);
  const res = await katalog.anyone(me);
  assert.deepEqual([res.state, res.table, t.status], ['ok', t, 'active']);
  for (const id of [2, 20]) await party.leave(id);
});
