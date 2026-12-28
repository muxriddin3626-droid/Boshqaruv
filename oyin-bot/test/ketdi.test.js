// Stoldan chiqib ketgan odam oʻrniga robot oʻynamaydi: bitta odam qolsa u yutadi, koʻp boʻlsa oʻyin usiz davom etadi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
process.env.PARTY_TURN_MS = '400';
const db = require('../src/db');
const robot = require('../src/robot');
const party = require('../src/party');
const away = require('../src/away');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 100;
async function table(kind, size, n) {
  const ids = Array.from({ length: n }, () => ++last);
  for (const id of ids) await db.touchUser({ id, first_name: `U${id}` });
  const { table: t } = await party.create(ids[0], kind, size);
  for (const id of ids.slice(1)) await party.join(id, t.id);
  if (t.status === 'open') await party.fill(t);
  assert.equal(t.status, 'active');
  return t;
}
test.before(async () => {
  await db.ready;
  await robot.init();
});

test('ikki kishilik stol: raqib chiqsa, qolgan odam yutadi', async () => {
  for (const [kind, long] of [['xokkey', true], ['kubik', false]]) {
    const t = await table(kind, 2, 2);
    const [a, b] = t.seats;
    const won = [];
    party.events.on('won', (x, id, reward) => x === t && won.push([id, reward?.coins > 0]));
    t.online = () => true;
    if (long) t.startedAt -= 60000;
    await party.leave(a);
    assert.deepEqual([t.status, won, party.activeOf(a), party.activeOf(b)], ['cancelled', [[b, long]], null, null], kind);
  }
});

test('jamoa oʻyinida sherik ketsa, oʻyin tugaydi, yutuq yoʻq', async () => {
  const t = await table('koprik', 2, 2);
  t.online = () => true;
  await party.leave(t.seats[0]);
  assert.deepEqual([t.status, t.win, party.activeOf(t.seats[1])], ['cancelled', undefined, null]);
});

test('hamma oʻyinda: 3 kishidan biri chiqsa, oʻrniga hech kim yurmaydi va oʻyin oxirigacha boradi', async () => {
  for (const [kind, rules] of Object.entries(party.KINDS)) {
    const size = rules.sizes.find((n) => n >= 3);
    if (!size) continue;
    for (const early of [true, false]) {
      const t = await table(kind, size, 3);
      const act = rules.apply;
      const quit = t.seats.findIndex(party.human);
      const id = t.seats[quit];
      const humans = t.seats.flatMap((x, i) => (party.human(x) ? [i] : []));
      const bad = [];
      let gone = false;
      rules.apply = (s, i, m) => {
        if (gone && s === t.engine && i === quit && m !== '-') bad.push(m);
        return act(s, i, m);
      };
      const step = () => {
        const s = t.engine;
        if (rules.live) {
          s.bots = t.seats.map((_, k) => k).filter((k) => k !== quit || !gone);
          rules.apply(s, -1, 'davom');
        } else {
          const w = rules.waiting(s).filter((i) => !gone || i !== quit);
          if (!w.length) return false;
          const i = w[0];
          const m = rules.policy(s, i);
          if (humans.includes(i)) return party.move(t, i, m) || party.move(t, i, '-');
          return false;
        }
        return true;
      };
      for (let k = 0; k < (early ? 0 : 7) && t.status === 'active' && !t.engine.over; k++) {
        step();
        await sleep(2);
      }
      if (t.status !== 'active' || t.engine.over) {
        rules.apply = act;
        continue;
      }
      await party.leave(id);
      gone = true;
      assert.equal(party.activeOf(id), null);
      assert.ok(t.status === 'done' || party.view(t, humans.at(-1)).seats[quit].quit, `${kind} ${t.status} ${early}`);
      await t.saving;
      if (!rules.live && t.status === 'active') {
        const state = JSON.stringify(t.engine);
        const n = t.moves.length;
        await party.restore(); // server qayta yonsa ham odam qaytib qolmaydi
        const same = party.get(t.id);
        assert.equal(party.activeOf(id), null, `${kind}: tiklangach`);
        if (n === t.moves.length && same.moves.length === n) assert.equal(JSON.stringify(same.engine), state, `${kind}: tiklandi`);
        Object.assign(same, { status: 'eski' }); // nusxa oʻzi yurmasin
        clearTimeout(same.timer);
        for (const x of same.robots?.values() || []) clearTimeout(x);
      }
      const end = Date.now() + 25000;
      for (let k = 0; t.status === 'active' && !t.engine.over && Date.now() < end; k++) if (!step() || k % 50 === 0) await sleep(1);
      rules.apply = act;
      assert.ok(t.engine.over, `${kind}: oxirigacha boradi (${t.engine.phase})`);
      assert.deepEqual(bad, [], `${kind}: ketgan odam uchun yurilmaydi`);
      const how = rules.result(t.engine);
      if (kind !== 'mafiya') assert.notEqual(how[quit], 'first', `${kind}: ketgan odam yutmaydi`);
      for (const i of humans) {
        party.view(t, i);
        rules.say(t.engine, i);
      }
      assert.equal(rules.order(t.engine).length, size, kind);
    }
  }
});

test('sahifasini yopgan odam uchun yurilmaydi, qaytsa vaqti boshidan; boshlangan stolni ochmagan odam bir daqiqada chiqariladi', async () => {
  const t = await table('ludo', 3, 3);
  const on = new Set(t.seats);
  t.online = (i) => on.has(t.seats[i]);
  const i = t.engine.turn;
  const id = t.seats[i];
  on.delete(id);
  away.left(t, id);
  await sleep(700);
  assert.deepEqual([t.moves.length, t.engine.turn], [0, i], 'robot yurmadi');
  assert.equal(party.view(t, (i + 1) % 3).seats[i].away, true);
  on.add(id);
  await sleep(1100);
  assert.equal(party.view(t, i).seats[i].away, false);
  for (const x of t.seats.slice()) await party.leave(x);

  const b = await table('ludo', 2, 2);
  const [x, y] = b.seats;
  b.online = (k) => b.seats[k] === y;
  await away.tick(Date.now() + 40000);
  assert.equal(b.status, 'active');
  await away.tick(Date.now() + 61000);
  assert.deepEqual([b.status, b.win.id, party.activeOf(x)], ['cancelled', y, null]);
});

test('biri yutqazib boʻlgan, yana biri chiqib ketdi: yolgʻiz qolgan yutadi, oʻyin osilib qolmaydi', () => {
  const { tank, savdo } = party.KINDS;
  for (const turn of [0, 1, 2]) {
    const t = tank.start('osilma', 3);
    Object.assign(t, { turn, gone: [1] });
    t.tanks[0].hp = 0;
    t.out.push([0]);
    tank.out(t, 1);
    assert.ok(t.over);
    assert.equal(tank.result(t)[2], 'first');
    const m = savdo.start('osilma', 3);
    Object.assign(m, { turn, gone: [1] });
    m.men[0].out = 1;
    savdo.out(m, 1);
    assert.ok(m.over);
    assert.equal(savdo.result(m)[2], 'first');
  }
});
