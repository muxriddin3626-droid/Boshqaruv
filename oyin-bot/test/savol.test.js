// Videodagi savol, qaysi videodan kelgani va jonli oʻyinni tomosha qilish.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 'z.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const games = require('../src/games');
const savol = require('../src/savol');
const manba = require('../src/manba');
const koruvchi = require('../src/koruvchi');
const { version } = require('../src/look');

const sq = (s) => (8 - Number(s[1])) * 8 + s.charCodeAt(0) - 97;
const id = (line) => line.split('-').map(sq).join('-');
const user = (n, first_name) => db.touchUser({ id: n, first_name });

test.before(() => db.ready);

test('har savol yechiladi: toʻgʻri yurish bitta, qoralarning javobi majburiy', () => {
  for (const key of Object.keys(savol.LIST)) {
    const s = savol.open(key);
    assert.ok(version(`v-${key}`), 'rasmi bor');
    assert.ok(Object.hasOwn(manba.VIDEOS, key), 'havolasi bor');
    assert.equal(savol.view(s).turn, 'w');
    for (;;) {
      const right = s.q.line[s.step];
      const wrong = s.game.moves().filter((m) => m.id !== id(right));
      const before = JSON.stringify(savol.view(s));
      for (const m of wrong) assert.equal(savol.move(s, m.id), 'no', `${key}: ${m.id}`);
      assert.equal(JSON.stringify(savol.view(s)), before, 'xato yurish doskani oʻzgartirmaydi');
      assert.equal(savol.move(s, 'yoq'), null);
      assert.ok(s.q.hints[s.step / 2]);
      if (savol.move(s, id(right)) === 'done') break;
      assert.equal(savol.move(s, id(right)), null, 'qoralar yurmaguncha kutadi');
      assert.equal(s.game.moves().length, 1);
      savol.reply(s);
    }
    assert.equal(savol.view(s).winner, 'w');
  }
  assert.equal(savol.open('41'), null);
  assert.equal(savol.open('constructor'), null);
});

test('savol tangasi bir marta beriladi', async () => {
  await user(1, 'Ali');
  assert.equal(await savol.miss(1, 42), 1);
  assert.equal(await savol.miss(1, 42), 2);
  assert.equal(await savol.solved(1, 42), savol.PRIZE);
  assert.equal(await savol.solved(1, 42), 0);
  assert.equal((await db.getUser(1)).coins, savol.PRIZE);
  assert.equal(await savol.others(42), 1);
});

test('manba: yangi va eski odam ajraladi, bir odam bir marta, begona raqam yozilmaydi', async () => {
  const now = Date.now();
  await manba.came(await user(2, 'Vali'), '42');
  await manba.came(await db.getUser(2), '42');
  await db.setUser(1, { created_at: now - 9e8 });
  await manba.came(await db.getUser(1), '42');
  assert.equal(await manba.came(await db.getUser(1), '777'), false);
  assert.equal(await manba.came(await db.getUser(1), 'toString'), false);
  const x = await manba.add('Telegram kanal');
  assert.equal(x, 'x1');
  assert.equal(await manba.add('TikTok'), 'x2');
  assert.equal(await manba.came(await db.getUser(2), 'x1'), true);
  await db.setUser(2, { starts: 3, last_seen: now + 25 * 3600e3 });
  const s = await manba.stats();
  const of = (key) => s.find((r) => r.id === key);
  assert.deepEqual([of('42').n, of('42').fresh, of('42').played, of('42').three, of('42').back], [2, 1, 1, 1, 1]);
  assert.equal(of('x1').name, 'Telegram kanal');
  assert.equal(of('40').n, 0);
});

test('tomosha: faqat ochiq doskalar, shaxsiy narsasiz, bloklashganlarga yopiq', async () => {
  for (const n of [11, 12, 13, 14, 15, 16]) await user(n, `U${n}`);
  const start = async (kind, a, b) => {
    const g = await games.create(kind, a, b);
    games.join(g, 'w');
    games.join(g, 'b');
    const c = g.engine.turn;
    games.move(g, c, g.engine.moves()[0].id);
    return g;
  };
  const g = await start('checkers', 11, 12);
  const card = await start('durak', 13, 14);
  assert.equal(koruvchi.can(card), false, 'yashirin qoʻl koʻrsatilmaydi');
  assert.deepEqual((await koruvchi.list(15)).map((x) => x.id), [g.id]);
  assert.deepEqual(await koruvchi.list(11), [], 'oʻzining oʻyini chiqmaydi');
  await db.block(12, 16);
  assert.deepEqual(await koruvchi.list(16), []);
  const v = koruvchi.view(g, 1);
  assert.deepEqual(v.moves, []);
  for (const key of ['id', 'chat', 'phrases', 'visit', 'asks', 'held', 'felt']) assert.equal(key in v, false, key);
  assert.equal(v.players.w.photo, null);
  assert.ok(!JSON.stringify(v).includes('photo/'));
});
