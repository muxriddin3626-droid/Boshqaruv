const assert = require('node:assert');
const { test } = require('node:test');

process.env.DB_PATH = require('path').join(require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'reyting-')), 'x.db');
process.env.RATING_MS = '1000';
const db = require('../src/db');
const rating = require('../src/rating');

test('reyting: faqat jonli odam bilan oʻynaganlar, eng kuchli 5 tasi, bloklanganlarsiz', async () => {
  await db.ready;
  for (let i = 1; i <= 9; i++) await db.run('INSERT INTO oyin_users (id, name, chess, banned) VALUES (?, ?, ?, ?)', i, `O${i}`, 1200 + i, i === 8 ? 1 : 0);
  const game = (id, kind, w, b, status = 'done') => db.run('INSERT INTO oyin_games (id, kind, white, black, status, white_ms, black_ms, created_at) VALUES (?, ?, ?, ?, ?, 0, 0, 0)', id, kind, w, b, status);
  await game('a', 'chess', 1, 2);
  await game('b', 'chess', 3, 4);
  await game('c', 'chess', 8, 5);
  await game('d', 'chess', 6, 1);
  await game('e', 'chess', 9, -1); // robot bilan
  await game('f', 'chess', 7, 1, 'active'); // tugamagan
  const now = Date.now();
  const best = await rating.top(['chess', 'four'], now);
  assert.deepEqual(best.chess.map((u) => [u.name, u.r]), [['O6', 1206], ['O5', 1205], ['O4', 1204], ['O3', 1203], ['O2', 1202]]);
  assert.deepEqual(best.four, []);
  await game('g', 'four', 1, 2);
  assert.deepEqual((await rating.top(['chess', 'four'], now + 500)).four, [], 'qisqa vaqt bazaga qayta borilmaydi');
  assert.equal((await rating.top(['chess', 'four'], now + 1500)).four.length, 2);
});
