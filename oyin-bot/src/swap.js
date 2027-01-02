// Robot bilan yolgʻiz oʻynayotgan odamga jonli raqib taklif qilinadi. Rozi boʻlsa oʻyin 0 dan boshlanadi, oʻzicha hech qachon almashtirilmaydi.
// Raqib ikki xil boʻladi: 1) shu oʻyinni qidirayotgan odam (r.visitor), 2) shu oʻyinni oʻzi ham robot bilan oʻynayotgan odam (r.mate): unda ikkalasi ham rozi boʻlishi kerak.
// Hech kim bir xil oʻyinda boʻlmasa, har xil oʻyindagi ikki kishi ham ulanadi: r.goal - qaysi oʻyinda uchrashishadi, r.visitTo - oʻyini almashadigan odamga aytiladigan nom.
// r - doska oʻyini (games) yoki davra stoli (party). r.alone - "robot bilan qolaman" dedi, r.yes - rozi, ikkinchisi kutilmoqda.
const { EventEmitter } = require('events');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const robot = require('./robot');
const party = require('./party');
const away = require('./away');
const katalog = require('./katalog');

const ANSWER_MS = 45 * 1000; // javob kutish
const REST_MS = 60 * 1000; // javob bermagan odamdan shuncha vaqt soʻralmaydi, ikki marta javob bermasa boshqa soʻralmaydi

const CROSS_MS = 8 * 1000; // avval shu oʻyinning oʻzidan raqib qidiriladi
const QUIET_MS = 10 * 60 * 1000; // boshqa oʻyinga oʻtmagan odamdan shuncha vaqt bu haqda soʻralmaydi
const quiet = new Map();

const events = new EventEmitter(); // 'moved' (id, eski stol, yangi stol)
let say = { ask: () => {}, over: () => {} }; // sahifasi ochiq boʻlmagan odamga bot yozadi

const isTable = (r) => Array.isArray(r.seats);
const colorOf = (g) => (games.isRobot(g.players.w) ? 'b' : 'w');
const live = (r) => (isTable(r) ? party.alone(r) : r.robot && !r.tour && !Object.values(r.players).some(robot.stepOf) && ['waiting', 'active'].includes(r.status));
const hostOf = (r) => (isTable(r) ? party.present(r)[0] : r.players[colorOf(r)]);
const online = (r) => Boolean(r.online?.(isTable(r) ? party.seatOf(r, hostOf(r)) : colorOf(r)));
const rooms = () => [...games.open(), ...party.active()].filter(live);
const age = (r) => r.moves.length;
const free = (r, now = Date.now()) => live(r) && !r.alone && !r.visitor && !r.mate && !(r.restUntil > now) && (online(r) || (!r.told && !away.isAway(r, hostOf(r)))); // oynani yopib chiqayotgan odamga taklif bormaydi
const show = (r) => (isTable(r) ? party : games).events.emit('update', r);

function ask(r, who) {
  Object.assign(r, who, { yes: false, askedAt: Date.now() });
  if (!online(r)) {
    r.told = true; // bitta oʻyinda bitta xabar
    say.ask(hostOf(r), r);
  }
  show(r);
}
function clear(r) {
  if (!r.visitor && !r.mate) return;
  const waited = r.yes;
  Object.assign(r, { visitor: null, mate: null, yes: false, goal: null, visitTo: null });
  if (!live(r)) return;
  if (waited && !online(r)) say.over(hostOf(r), r);
  show(r);
}
function part(r) {
  const { mate } = r;
  clear(r);
  if (mate?.mate === r) clear(mate);
}

// Sahifasi ochiqlar, keyin yangi boshlaganlar oldinda: ular kam narsa yoʻqotadi.
const choose = (list) => list.sort((a, b) => online(b) - online(a) || age(a) - age(b));

// Doska oʻyinini qidirayotgan odam.
async function invite(id, kind) {
  if (games.open().some((g) => g.visitor === id)) return;
  for (const g of choose(rooms().filter((r) => !isTable(r) && r.kind === kind && free(r)))) {
    const host = hostOf(g);
    if (host === id || (await db.blocked(host, id))) continue;
    if (!(await lobby.hold(id, kind, 15000))) return; // qidiruv toʻxtadi yoki raqib topildi
    if (free(g)) return ask(g, { visitor: id });
  }
}

// Ochiq stolda sahifasini ochib kutayotgan odam. 3-4 kishilik stolda joylar soni boshqacha boʻlsa ham boʻladi: gap jonli raqibda.
async function inviteTable(other) {
  if (!other.open || other.status !== 'open' || !other.here.size || other.asked) return;
  other.asked = true;
  for (const t of choose(rooms().filter((r) => isTable(r) && r.kind === other.kind && free(r)))) {
    if ((await party.clash(other, hostOf(t))) || !free(t)) continue;
    if (!party.hold(other, 12000)) return;
    return ask(t, { visitor: other });
  }
  other.asked = false;
}

// Ikkalasi ham robot bilan oʻynayapti: ikkalasidan soʻraladi.
async function pair() {
  const list = choose(rooms().filter((r) => free(r)));
  for (const a of list) {
    for (const b of list) {
      if (a === b || isTable(a) !== isTable(b) || a.kind !== b.kind || !free(a) || !free(b)) continue;
      if ((await db.blocked(hostOf(a), hostOf(b))) || !free(a) || !free(b)) continue;
      ask(a, { mate: b });
      ask(b, { mate: a });
    }
  }
  await cross();
}

// Oʻyinlar koʻp, odam kam: biri shashkada, biri xokkeyda robot bilan oʻtiradi. Faqat sahifasi ochiq odamlardan soʻraladi.
async function cross(now = Date.now()) {
  const ready = (r) => free(r) && online(r) && now - (r.seenAt ||= now) >= CROSS_MS && !(quiet.get(hostOf(r)) > now);
  const list = choose(rooms().filter(ready));
  for (const a of list) {
    for (const b of list) {
      if (a === b || (isTable(a) === isTable(b) && a.kind === b.kind) || !ready(a) || !ready(b)) continue;
      const goal = [a, b].find((r) => !r.rules?.adult); // 18+ oʻyinga boshqa oʻyindan chaqirilmaydi
      if (!goal || (await db.blocked(hostOf(a), hostOf(b))) || !ready(a) || !ready(b)) continue;
      const other = goal === a ? b : a;
      const { icon, name } = katalog.info(isTable(goal) ? `p:${goal.kind}` : goal.kind);
      ask(goal, { mate: other, goal });
      ask(other, { mate: goal, goal, visitTo: `${icon} ${name}` });
    }
  }
}

let busy = false;
async function tick(now = Date.now()) {
  if (busy) return;
  busy = true;
  try {
    for (const r of rooms()) {
      if (r.mate && (!live(r.mate) || r.mate.mate !== r)) clear(r);
      else if ((r.visitor || r.mate) && now - r.askedAt > ANSWER_MS) {
        for (const x of [r, r.mate]) {
          if (!x || x.yes) continue;
          if (x.goal) quiet.set(hostOf(x), now + QUIET_MS);
          x.restUntil = now + REST_MS;
          x.misses = (x.misses || 0) + 1;
          if (x.misses >= 2) x.alone = true;
        }
        if (r.visitor?.asked) r.visitor.asked = false;
        part(r);
      }
    }
    for (const { user_id: id, kind } of await db.all('SELECT user_id, kind FROM oyin_queue')) await invite(id, kind);
    for (const t of party.active()) await inviteTable(t);
    await pair();
  } finally {
    busy = false;
  }
}

// Kelgan odam ketdi yoki boshqa oʻyinga tushdi.
function forget(ids) {
  for (const g of games.open()) if (ids.includes(g.visitor)) clear(g);
}

// Natija: 'started' | 'wait' (ikkinchisining javobi kutilmoqda) | 'late' (raqib ketib qolgan) | null (robot bilan qoldi)
async function answer(r, id, yes) {
  if (!live(r) || hostOf(r) !== id) return null;
  const { visitor, mate } = r;
  if (!yes) {
    if (r.goal) quiet.set(id, Date.now() + QUIET_MS);
    r.alone = true; // bu oʻyinda boshqa soʻralmaydi
    part(r);
    if (visitor?.seats) {
      visitor.asked = false;
      await inviteTable(visitor); // balki boshqasi rozidir
    } else if (visitor) await invite(visitor, r.kind);
    return null;
  }
  if (!visitor && !mate) return 'late';
  if (mate) {
    if (!live(mate) || mate.mate !== r) {
      clear(r);
      return 'late';
    }
    if (!mate.yes) {
      r.yes = true;
      show(r);
      return 'wait';
    }
    const other = hostOf(mate);
    if (r.goal) {
      const t = await party.across(r.goal, r.goal === r ? mate : r);
      if (t?.seats) {
        events.emit('moved', id, r, t);
        events.emit('moved', other, mate, t);
      }
      if (t) return 'started'; // doskaga sahifalar oʻzi oʻtadi: games 'start'
    } else if (isTable(r)) {
      const t = await party.unite(r, mate);
      if (t) {
        events.emit('moved', id, r, t);
        events.emit('moved', other, mate, t);
        return 'started';
      }
    } else if (await lobby.unite(r, mate)) return 'started';
    part(r);
    return 'late';
  }
  if (isTable(r)) {
    if (await party.merge(r, visitor)) {
      events.emit('moved', id, r, visitor);
      return 'started';
    }
  } else if (await lobby.swap(r, visitor)) return 'started';
  clear(r);
  return 'late';
}

const safe = (fn) => (...args) => fn(...args).catch((e) => console.error('Jonli raqib taklif qilinmadi:', e.message));
lobby.events.on('wait', safe(invite));
lobby.events.on('stop', (id) => forget([id]));
games.events.on('start', (g) => forget(Object.values(g.players)));
party.events.on('here', safe(inviteTable));
// Kutayotgan stol boshlandi, toʻldi yoki yopildi.
party.events.on('update', (other) => {
  if (other.asked && other.status !== 'open') for (const t of party.active()) if (t.visitor === other) clear(t);
});

module.exports = { events, answer, tick: safe(tick), setSay: (x) => (say = x) };
