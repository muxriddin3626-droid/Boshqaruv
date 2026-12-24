// Kunlik jumboq va natijani ulashish.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 'z.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const puzzle = require('../src/puzzle');
const share = require('../src/share');
const { dayOf, DAY_MS } = require('../src/rewards');
const { unseal } = require('../src/secret');

test.before(async () => {
  await db.ready;
  await db.touchUser({ id: 1, first_name: 'Ali' });
});

test('har bir jumboqda bitta mot bor', () => {
  for (let i = 0; i < puzzle.BANK.length; i++) {
    const day = dayOf(i * DAY_MS);
    const g = puzzle.open(day);
    const mates = g.chess.moves().filter((m) => m.endsWith('#'));
    assert.equal(mates.length, 1, puzzle.pick(day)[0]);
  }
});

test('yechish: mukofot bir marta, urinish sanaladi, ketma-ketlik va bonus', async () => {
  const start = Date.parse('2026-12-01T10:00:00Z');
  const coins = async () => (await db.getUser(1)).coins;
  let now = start;
  const wrong = puzzle.open(dayOf(now)).moves().filter((m) => m.id !== puzzle.answer(dayOf(now)).id);
  assert.equal(await puzzle.solve(1, '0-0', now), null);
  for (let i = 0; i < 3; i++) assert.equal((await puzzle.solve(1, wrong[i].id, now)).ok, false);
  let v = await puzzle.view(1, now);
  assert.deepEqual([v.tries, v.solved, v.hint, v.streak], [3, false, puzzle.answer(v.day).path[0], 0]);
  assert.deepEqual(await puzzle.solve(1, puzzle.answer(v.day).id, now), { ok: true, coins: 5, bonus: 0 });
  assert.equal(await puzzle.solve(1, puzzle.answer(v.day).id, now), null, 'ikkinchi marta tanga yoʻq');
  assert.equal(await coins(), 5);
  for (let d = 1; d < 7; d++) {
    now = start + d * DAY_MS;
    assert.equal((await puzzle.view(1, now)).streak, d, 'bugungisi yechilmagan boʻlsa ham uzilmaydi');
    const got = await puzzle.solve(1, puzzle.answer(dayOf(now)).id, now);
    assert.deepEqual(got, { ok: true, coins: 30, bonus: d === 6 ? 50 : 0 });
  }
  v = await puzzle.view(1, now + 2 * DAY_MS);
  assert.deepEqual([v.streak, v.solved, v.hint], [0, false, null]);
});

test('ulashish rasmi: faqat jpeg, har kimda ikkitadan koʻp turmaydi, havola yopiq ID bilan', async () => {
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]);
  const names = [1, 2, 3].map(() => share.put(1, jpg));
  assert.deepEqual(names.map((n) => Boolean(share.get(n))), [false, true, true]);
  const fail = (m) => {
    throw new Error(m);
  };
  const api = share.methods(fail, { link: (p) => `https://t.me/x?start=${p}`, cardUrl: (n) => n, prepareCard: async () => null });
  await assert.rejects(api.card({ id: 1 }, Buffer.alloc(300), {}));
  const { link } = await api.card({ id: 1 }, jpg, { 'x-kind': 'chess' });
  const code = link.split('start=')[1];
  assert.match(code, /^c_[0-9a-f]{32}_chess$/);
  assert.ok(code.length <= 64);
  assert.equal(unseal(code.split('_')[1]), 1);
  assert.match(share.payload(1, 'ludo'), /^r_/);
});
