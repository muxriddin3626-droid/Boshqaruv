const test = require('node:test');
const assert = require('node:assert');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(os.tmpdir(), `sevimli-${process.pid}.db`);
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const sevimli = require('../src/sevimli');

test('qizlar va yigitlarning oʻyinlari alohida, robot va nomaʼlumlar sanalmaydi', async () => {
  await db.ready;
  for (const [id, name] of [[1, 'Malika'], [2, 'Q'], [3, 'Bek'], [4, 'X']]) await db.touchUser({ id, first_name: name });
  await db.setUser(2, { gender: 'f' });
  await db.setUser(3, { gender: 'm' });
  for (const r of [[1, 'chess', 3], [2, 'chess', 1], [2, 'p:tort', 9], [3, 'durak', 2], [4, 'domino', 5], [-7, 'domino', 5]]) await db.run('INSERT INTO oyin_tastes (user_id, kind, n) VALUES (?, ?, ?)', ...r);
  await db.run("INSERT INTO oyin_solo (user_id, kind, level) VALUES (1, 'suv', 4)");
  const s = await sevimli.stats();
  assert.deepEqual(s, {
    qiz: { jami: 2, oyin: { chess: [2, 1, 4], 'p:tort': [1, 1, 9], 'y:suv': [1, 1, 4] } },
    yigit: { jami: 1, oyin: { durak: [1, 1, 2] } },
  });
  assert.match(sevimli.text(s), /1\. ♟ Shaxmat: 2 kishi, qayta oʻynagan 1[^]*Yigitlarda[^]*🃏 Durak: 1 kishi/);
});
