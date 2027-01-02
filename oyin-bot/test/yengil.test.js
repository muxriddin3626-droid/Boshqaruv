// Yengil robot: yangi odam yuta oladi. Tasodifiyga yaqin oʻynaydigan "odam" bilan solishtiriladi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const starter = require('../src/starter');
const robot = require('../src/robot');
const why = require('../src/why');
const { think, hopeless } = require('../src/brain');

test('kimga yengil: yangi yoki "qiyin" degan odam, oʻzi kuchlini tanlamagan boʻlsa', async () => {
  await db.ready;
  await robot.init();
  for (const id of [1, 2]) await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(2, { starts: 3 });
  const g = (me, bot) => ({ id: 'x', kind: 'chess', players: { w: me, b: bot } });
  assert.deepEqual([await robot.levelFor(g(1, -1), -1), await robot.levelFor(g(1, -11), -11), await robot.levelFor(g(1, -5), -5)], ['gentle', 'gentle', 'medium']);
  assert.deepEqual([await robot.levelFor(g(2, -1), -1), await robot.levelFor(g(2, -3), -3)], ['gentle', 'easy']);
  assert.deepEqual([await why.claim(2, 'chess'), await why.claim(2, 'chess'), await why.claim(-1, 'chess')], [true, false, false]);
  assert.equal(await why.answer(2, 'qiyin'), 'chess');
  assert.equal(await robot.levelFor(g(2, -1), -1), 'gentle');
  assert.ok(starter.soft(await db.getUser(2)));
});

test('kim tashlagani toʻgʻri aniqlanadi', () => {
  const g = { players: { w: 5, b: -1 }, status: 'done', winner: 'b', reason: 'taslim' };
  assert.equal(why.quitter(g), 5);
  assert.equal(why.quitter({ ...g, winner: 'w' }), -1, 'robot taslim boʻlsa odamdan soʻralmaydi (claim rad etadi)');
  assert.equal(why.quitter({ ...g, reason: 'mat' }), null);
  assert.equal(why.quitter({ ...g, tour: 'x' }), null);
  assert.equal(why.quitter({ ...g, status: 'cancelled', winner: null, reason: 'kelmadi', fault: ['w'] }), 5);
  assert.equal(why.quitter({ ...g, status: 'cancelled', winner: null, reason: 'almashdi' }), null);
});

test('yengil robot tayyor yutuqni olmaydi, umidsiz shaxmatda taslim boʻladi', () => {
  const cells = Array(42).fill('');
  for (const sq of [35, 36, 37]) cells[sq] = 'b';
  for (let k = 0; k < 40; k++) assert.notEqual(think('four', { cells, turn: 'b' }, 'gentle'), '3');
  assert.equal(hopeless('4k3/8/8/8/8/8/8/Q3K3 b - - 0 1'), true);
  assert.equal(hopeless('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1'), false);
});
