// Kunlik oʻyin, ustozlar yoʻli, viloyatlar jangi va 7 kunlik sandiq.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 'y.db');
process.env.TURSO_DATABASE_URL = '';
process.env.ROBOT_PACE = '0.001';
const db = require('../src/db');
const games = require('../src/games');
const kunlik = require('../src/kunlik');
const lobby = require('../src/lobby');
const rewards = require('../src/rewards');
const robot = require('../src/robot');
const rules = require('../src/rules');
const ustoz = require('../src/ustoz');
const viloyat = require('../src/viloyat');

const HOUR = 3600e3;
const user = (id, name = `U${id}`) => db.touchUser({ id, first_name: name });
const fail = (text) => {
  throw new Error(text);
};
const seen = [];
for (const name of ['start', 'turn', 'end', 'warn']) kunlik.events.on(name, (r) => seen.push([name, r.id, r.winner, r.reason]));
test.before(() => db.ready.then(() => robot.init()));

const pair = async (a, b, kind = 'checkers') => {
  assert.equal((await kunlik.find(await user(a), kind)).state, 'waiting');
  const res = await kunlik.find(await user(b), kind);
  assert.equal(res.state, 'started');
  return kunlik.get(res.id);
};
const step = (r) => {
  const e = rules.create(r.kind, r.id);
  for (const m of r.moves.split(' ').filter(Boolean)) e.play(m);
  return [kunlik.idOf(r, e.turn), e.moves()[0]?.id];
};

test('kunlik oʻyin: ikki odam ulanadi, navbat bilan yuradi, oxirigacha oʻynaydi', async () => {
  let r = await pair(1, 2);
  assert.deepEqual([r.white, r.black].sort(), [1, 2]);
  const [first, id] = step(r);
  assert.equal(await kunlik.move(first === 1 ? 2 : 1, r.id, id), false, 'navbati emas');
  assert.equal(await kunlik.move(3, r.id, id), false, 'begona');
  assert.equal(await kunlik.move(first, r.id, 'yoq'), false);
  assert.deepEqual(await Promise.all([1, 2].map(() => kunlik.move(first, r.id, id))).then((x) => x.filter(Boolean).length), 1, 'ikki marta bosilsa ham bitta yurish');
  assert.deepEqual(seen.map((x) => x[0]), ['start', 'turn']);
  const v = await kunlik.view(await kunlik.get(r.id), first);
  assert.equal(v.moves.length, 0, 'raqib navbatida yurish berilmaydi');
  assert.ok(!JSON.stringify(v).includes('"id":1') && v.players.w.photo === null, 'ID va rasm chiqmaydi');
  assert.deepEqual((await kunlik.list(first)).map((g) => g.state), ['rival']);
  assert.deepEqual([await kunlik.waitingMe(1), await kunlik.waitingMe(2)].sort(), [0, 1]);
  for (let n = 0; n < 300; n++) {
    r = await kunlik.get(r.id);
    if (r.status !== 'active') break;
    const [who, next] = step(r);
    assert.ok(await kunlik.move(who, r.id, next));
  }
  assert.equal(r.status, 'done');
  assert.equal(seen.at(-1)[0], 'end');
  assert.ok((await db.getUser(1)).coins + (await db.getUser(2)).coins >= 20, 'mukofot berildi');
  assert.equal(await kunlik.resign(1, r.id), false);
});

test('kunlik oʻyin: 12 soatda eslatiladi, 1 kunda yutqazadi, kechasi bezovta qilmaydi', async () => {
  const r = await pair(4, 5, 'chess');
  for (let i = 0; i < 2; i++) {
    const now = await kunlik.get(r.id);
    await kunlik.move(...[step(now)].flatMap(([who, id]) => [who, r.id, id]));
  }
  const at = Date.parse('2027-01-10T12:00:00+05:00');
  await db.run('UPDATE oyin_kunlik SET turn_at = ? WHERE id = ?', at, r.id);
  seen.length = 0;
  await kunlik.tick(at + 11 * HOUR);
  await kunlik.tick(at + 13 * HOUR); // tungi 01:00
  assert.equal(seen.length, 0);
  await kunlik.tick(at + 21 * HOUR + 60e3);
  await kunlik.tick(at + 22 * HOUR);
  assert.deepEqual(seen.map((x) => x[0]), ['warn'], 'bir marta');
  await kunlik.tick(at + 24 * HOUR);
  const end = await kunlik.get(r.id);
  assert.deepEqual([end.status, end.winner, end.reason], ['done', 'b', 'vaqt'], 'oqlar yurmadi');
});

test('kunlik oʻyin: chegara, bekor qilish, bloklangan va ketgan odam', async () => {
  const me = await user(6);
  const open = await kunlik.find(me, 'chess');
  assert.equal((await kunlik.find(me, 'chess')).id, open.id, 'ikkinchi stol ochilmaydi');
  await db.run('INSERT INTO oyin_blocks VALUES (6, 7)');
  assert.equal((await kunlik.find(await user(7), 'chess')).state, 'waiting', 'bloklangan bilan ulanmaydi');
  assert.equal(await kunlik.stop(7, open.id), false, 'birovnikini yopolmaydi');
  await db.setUser(7, { gone: 1 });
  const other = await kunlik.find(await user(8), 'chess');
  assert.equal(other.id, open.id, 'ketgan odam emas, kutayotgani');
  const [mine] = await kunlik.list(7);
  assert.equal(await kunlik.stop(7, mine.id), true);
  for (let i = 0; i < 4; i++) await db.run("INSERT INTO oyin_kunlik (id, kind, white, black, status, turn_at, created_at) VALUES (?, 'chess', 6, ?, 'active', ?, 1)", `k${i}`, 20 + i, Date.now());
  assert.equal((await kunlik.find(me, 'checkers')).state, 'full');
  await assert.rejects(kunlik.methods(fail).kunlikplay(me, { kind: '__proto__' }));
  const r = await kunlik.get(open.id);
  assert.equal(await kunlik.resign(8, r.id), true);
  assert.equal((await kunlik.get(r.id)).status, 'cancelled', 'yurilmagan oʻyin hisobga olinmaydi');
});

test('ustozlar yoʻli: bosqich navbati bilan, bir marta; jonli raqib bilan almashtirilmaydi', async () => {
  assert.equal(robot.LADDER.length, 20);
  assert.ok(robot.LADDER.every((r) => r.name.endsWith('🤖')), 'hammasi belgili');
  assert.ok(!robot.seats().some(robot.stepOf), 'davra stoliga oʻtirmaydi');
  await user(30);
  const win = async (yes = true) => {
    const g = games.activeOf(30);
    const c = games.colorOf(g, 30);
    games.join(g, c);
    g.moves.push(...Array(8).fill('x')); // kalta oʻyin emas
    await games.finish(g, yes ? c : rules.other(c), 'mat');
    return g;
  };
  await ustoz.play(30, 'chess', 9);
  assert.equal(robot.stepOf(Object.values(games.activeOf(30).players).find((x) => x < 0)), 1, 'oldinga sakrab boʻlmaydi');
  assert.equal(await robot.levelFor(games.activeOf(30), -21), 'y1');
  const view = games.view(games.activeOf(30), games.colorOf(games.activeOf(30), 30));
  assert.equal(view.ladder, true);
  await win(false);
  assert.equal(await ustoz.at(30, 'chess'), 0, 'yutqazsa oʻtmaydi');
  await ustoz.play(30, 'chess');
  const g = await win();
  assert.deepEqual(g.step, { step: 1, coins: ustoz.prize(1), last: false, item: null });
  await ustoz.play(30, 'chess', 1);
  assert.equal((await win()).step, null, 'eski bosqich qayta mukofot bermaydi');
  assert.deepEqual([await ustoz.at(30, 'chess'), await ustoz.at(30, 'checkers')], [1, 0]);
  await db.run("UPDATE oyin_ustoz SET step = 19 WHERE user_id = 30");
  await ustoz.play(30, 'chess');
  assert.match((await win()).step.item, /Usta/);
  assert.equal((await db.getUser(30)).skin_frame, 'usta');
  await ustoz.play(30, 'chess');
  assert.equal(require('../src/swap') && games.activeOf(30).robot, true);
  await games.drop(games.activeOf(30));
  await lobby.withRobot(30, 'chess', 'easy');
  assert.equal((await win()).step, null, 'oddiy robot bosqich bermaydi');
});

test('viloyatlar jangi: ochko, tanlash, hafta yakuni', async () => {
  const now = Date.parse('2026-12-23T12:00:00+05:00');
  for (const [id, city] of [[40, 'Andijon'], [41, 'Andijon'], [42, 'Buxoro'], [43, null], [44, 'Rossiya']]) {
    await user(id);
    if (city) await db.setUser(id, { city });
    await rewards.pay(id, rewards.PAY.win, now);
  }
  await rewards.pay(42, rewards.ROBOT_PAY.win, now);
  await rewards.pay(41, rewards.ROBOT_PAY.loss, now);
  const me = await db.getUser(40);
  let v = await viloyat.view(me, now);
  assert.deepEqual(v.board.slice(0, 3).map((r) => [r.name, r.points]), [['Andijon', 6], ['Buxoro', 4], [v.board[2].name, 0]]);
  assert.equal(v.board.length, 14);
  assert.deepEqual(v.heroes, [], 'oʻzi tanlamaganning ismi chiqmaydi');
  assert.equal(await viloyat.choose(me, 'Boshqa davlat'), false);
  assert.equal(await viloyat.choose(me, 'Andijon'), true);
  v = await viloyat.view(await db.getUser(40), now);
  assert.deepEqual(v.heroes, [{ name: 'U40', points: 3, me: true }]);
  assert.equal((await db.getUser(40)).city, 'Andijon', 'anketaga tegmaydi');
  assert.equal((await viloyat.view(await db.getUser(43), now)).mine, null);
  const said = [];
  const say = async (x) => said.push(x);
  await viloyat.close(say, now);
  assert.equal(said.length, 0);
  await viloyat.close(say, now + 7 * 24 * HOUR);
  await viloyat.close(say, now + 7 * 24 * HOUR);
  assert.equal(said.length, 1);
  assert.equal(said[0].first, 'Andijon');
  assert.deepEqual(said[0].people.map((p) => [p.id, p.prize, p.place]).sort(), [[40, 300, 1], [41, 200, 1], [42, 0, 2]]);
  assert.equal((await db.getUser(40)).coins, 320);
  assert.ok((await rewards.badges(await db.getUser(40))).find((b) => b.icon === '🗺').got);
});

test('7 kunlik sandiq: noyob bezak bir marta, sotilmaydi', async () => {
  await user(50);
  const at = Date.parse('2026-12-01T12:00:00+05:00');
  const got = [];
  for (let d = 0; d < 22; d++) got.push((await rewards.claim(50, at + d * 24 * HOUR)).item || null);
  assert.deepEqual(got.map((x, i) => x && i + 1).filter(Boolean), [7, 14, 21]);
  const u = await db.getUser(50);
  assert.deepEqual([u.skin_frame, u.skin_back, u.skin_felt], ['yulduz', 'yulduz', 'yulduz']);
  assert.equal(rewards.chestAfter(21), null);
  await user(51);
  await db.setUser(51, { coins: 9999 });
  assert.equal(await rewards.buy(51, 'frame', 'yulduz'), 'rare');
  assert.equal(await rewards.wear(51, 'frame', 'yulduz'), false);
  const css = fs.readFileSync(path.join(__dirname, '../public/skins.css'), 'utf8');
  for (const c of ['fr-yulduz', 'fr-usta', 'bk-yulduz', 'ft-yulduz']) assert.ok(css.includes(`.${c}`), c);
});
