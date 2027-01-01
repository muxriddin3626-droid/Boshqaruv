// Ko'p kishilik stollar: joy olish, robot bilan to'ldirish, navbat vaqti, saqlash.
// O'yin qoidalari src/davra/ da.
const crypto = require('crypto');
const { EventEmitter } = require('events');
const db = require('./db');
const { cut } = require('./text');
const games = require('./games');
const lobby = require('./lobby');
const robot = require('./robot');
const avatar = require('./avatar');
const taps = require('./taps');
const rewards = require('./rewards');
const KINDS = require('./davra');
const next = require('./next');
const { shuffle } = require('./dice');

const SPEED = (Number(process.env.PARTY_TURN_MS) || 40000) / 40000; // testlar uchun
const AUTO = 0.3; // o'zi yurmayotgan o'yinchi ortiqcha kuttirmasin
const FILL_MS = Number(process.env.PARTY_FILL_MS) || 10 * 1000; // ochiq stolda odam kutish
const OPEN_MS = 30 * 60 * 1000; // do'stlar stoli
const KEEP_MS = 10 * 60 * 1000;
const ROBOT_MS = 1800;
const WIN_MS = 20 * 1000 * SPEED;
const PAY = {
  first: { coins: 25, xp: 25, points: 3 }, safe: { coins: 12, xp: 12, points: 1 }, loser: { coins: 3, xp: 5, points: 0 },
};

const events = new EventEmitter(); // 'wait' (stol, kim), 'here' (ochiq stol sahifasi ochildi), 'made' (ikki robot stolidan yangi stol), 'start', 'update', 'frame' (jonli o'yin qadami), 'turn', 'react', 'say', 'ink', 'end'
let isAway = () => false; // sahifasini yopgan, hali qaytishi mumkin boʻlgan odam (src/away.js)
let extraWait = () => 0; // birga o'ynash vaqtida stol uzoqroq kutadi (src/gather.js)
const fillMs = (t) => FILL_MS + extraWait(t);
const tables = new Map();
const byUser = new Map();
const human = (id) => id > 0;
const seatOf = (t, id) => t.seats.indexOf(id);

function save(t) {
  const args = [t.status, JSON.stringify(t.seats), t.moves.join(' '), t.id];
  t.saving = t.saving
    .then(() => db.run('UPDATE oyin_parties SET status = ?, seats = ?, moves = ? WHERE id = ?', ...args))
    .catch((e) => console.error('Stol saqlanmadi:', t.id, e.message));
  return t.saving;
}

const chatOf = (text) => {
  const [id, msg] = (text || '').split(':').map(Number);
  return id ? { id, msg } : null;
};

async function build(row) {
  const t = {
    id: row.id, kind: row.kind, rules: KINDS[row.kind], size: row.size, chat: chatOf(row.chat), open: Boolean(row.open), status: row.status, seats: JSON.parse(row.seats),
    users: [], moves: [], engine: null, since: Date.now(), born: row.created_at || Date.now(), turnAt: Date.now(), missed: {}, auto: new Set(),
    here: new Set(), rewards: {}, saving: Promise.resolve(), freeChat: false,
  };
  await people(t);
  if (t.status === 'active') {
    deal(t);
    for (const id of row.moves.split(' ').filter(Boolean)) {
      if (id.startsWith('@')) {
        t.round = Number(id.slice(1));
        deal(t);
        continue;
      }
      if (id.endsWith(':!')) {
        putOut(t, Number(id.split(':')[0]));
        t.moves.push(id);
        continue;
      }
      const [i, move] = id.includes(':') ? [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)] : [t.rules.waiting(t.engine)[0], id];
      // Qoida o'zgargan bo'lsa, eski yurishlar to'g'ri kelmasligi mumkin: o'yin boshidan boshlanadi.
      if (t.engine.over || (t.rules.ok && Number(i) >= 0 && !(t.rules.waiting(t.engine).includes(Number(i)) && (t.rules.ok(t.engine, Number(i), move) || t.rules.ok(t.engine, Number(i), move.split('@')[0]))))) {
        deal(t);
        for (const x of row.moves.split(' ').filter((x) => x.endsWith(':!'))) {
          putOut(t, Number(x.split(':')[0]));
          t.moves.push(x);
        }
        break;
      }
      apply(t, Number(i), move);
      t.moves.push(id);
    }
  }
  tables.set(t.id, t);
  for (const id of t.seats) if (human(id) && !t.left?.has(id)) byUser.set(id, t);
  return t;
}

// Odam oʻyin oʻrtasida chiqib ketdi: oʻrniga robot oʻtirmaydi, qolganlar usiz davom etadi.
function putOut(t, i) {
  (t.left ||= new Set()).add(t.seats[i]);
  t.auto.add(i);
  (t.engine.gone ||= []).push(i);
  t.rules.out?.(t.engine, i);
  zero(t);
}
function zero(t) {
  for (const i of t.engine.gone || []) if (t.engine.score) t.engine.score[i] = 0;
}
function apply(t, i, id) {
  t.rules.apply(t.engine, i, id);
  zero(t);
}

async function people(t) {
  t.users = await Promise.all(t.seats.map((id) => db.getUser(id)));
  // Rasm va iliq reaksiyalar faqat hamma 18+ bo'lsa.
  t.freeChat = t.users.every((u) => u.id < 0 || db.isAdult(u));
}

// t.round - o'yin necha marta 0 dan boshlangani (robot o'rniga odam kelganda). Har safar kartalar boshqacha tarqatiladi.
function deal(t) {
  t.startedAt = Date.now();
  t.engine = t.rules.start(t.round ? `${t.id}:${t.round}` : t.id, t.size);
  t.moves = t.round ? [`@${t.round}`] : [];
}

async function restore() {
  for (const row of await db.all("SELECT * FROM oyin_parties WHERE status IN ('open', 'active')")) {
    const t = await build(row);
    if (t.engine?.over) await finish(t);
    else if (t.engine) kick(t);
  }
}

async function make(userId, kind, size, open, chat = null) {
  const row = { kind, id: crypto.randomBytes(8).toString('hex'), size, open: open ? 1 : 0, status: 'open', seats: JSON.stringify(userId ? [userId] : []), moves: '', chat: chat && `${chat.id}` };
  await db.run('INSERT INTO oyin_parties (id, kind, size, open, status, seats, chat, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', row.id, kind, size, row.open, 'open', row.seats, row.chat, Date.now());
  return build(row);
}

// Guruhda ochilgan stol: avval bo'sh, odamlar havola orqali o'tiradi.
const host = (kind, size, chat) => make(null, kind, size, false, chat);
const setMessage = (t, msg) => {
  t.chat.msg = msg;
  return db.run('UPDATE oyin_parties SET chat = ? WHERE id = ?', `${t.chat.id}:${msg}`, t.id);
};
const inChat = (id) => [...tables.values()].filter((t) => t.chat?.id === id && t.status === 'open').length;

async function sit(t, userId) {
  t.seats.push(userId);
  byUser.set(userId, t);
  t.since = Date.now();
  await people(t);
  if (t.seats.length === t.size) await begin(t);
  else {
    await save(t);
    events.emit('update', t);
  }
  return t;
}

async function begin(t) {
  // Joylar tasodifiy: do'stlar doim yonma-yon tushmasin.
  t.seats = shuffle(`${t.id}:joy`, t.seats);
  await people(t);
  t.status = 'active';
  t.turnAt = Date.now();
  deal(t);
  await save(t);
  events.emit('update', t);
  events.emit('start', t);
  kick(t);
}

const clash = async (t, userId) => (await Promise.all(t.seats.filter(human).map((id) => db.blocked(id, userId)))).some(Boolean);

// Natija: { state: 'playing' | 'seated' | 'ok' | 'gone' | 'adult', table }
const enter = (fn) =>
  lobby.locked(async (userId, ...args) => {
    if (games.activeOf(userId)) return { state: 'playing' };
    const now = byUser.get(userId);
    if (now) return { state: 'seated', table: now };
    const table = await fn(userId, ...args);
    if (!table) return { state: 'gone' };
    if (table.state) return table;
    await db.run('DELETE FROM oyin_queue WHERE user_id = ?', userId);
    return { state: 'ok', table };
  });

// Yangi ochiq stol odam kutyapti.
function wait(t, userId) {
  if (t.open) events.emit('wait', t, userId);
  return t;
}
// Stol hali odam kutyaptimi? more - jonli odamdan javob kutilyapti, robotlar shuncha kechroq keladi.
function hold(t, more = 0) {
  if (t.status !== 'open') return false;
  t.since += more;
  events.emit('update', t);
  return true;
}

// Ochiq stolga o'tirish (bo'lmasa yangisi ochiladi).
const find = enter(async (userId, kind, size) => {
  if (KINDS[kind].adult && !db.isAdult(await db.getUser(userId))) return { state: 'adult' };
  for (const t of tables.values()) {
    if (t.status === 'open' && t.open && t.kind === kind && t.size === size && !(await clash(t, userId))) return sit(t, userId);
  }
  return wait(await make(userId, kind, size, true), userId);
});
// Yangi odamning birinchi o'yini: odam kutayotgan stol bo'lsa o'shanga, bo'lmasa kutmasdan kompyuter bilan.
const quick = enter(async (userId, kind, size) => {
  if ((await db.getUser(userId))?.banned) return null;
  for (const t of tables.values()) {
    if (t.status === 'open' && t.open && t.kind === kind && t.size === size && t.seats.length && !(await clash(t, userId))) return sit(t, userId);
  }
  return make(userId, kind, size, false);
});
const create = enter((userId, kind, size) => make(userId, kind, size, false));
const join = enter(async (userId, id) => {
  const t = tables.get(id);
  return t?.status === 'open' && !(await clash(t, userId)) ? sit(t, userId) : null;
});

// Taklifga kechroq javob bergan odam: o'yin robot bilan boshlangan bo'lsa, robotning joyiga o'tiradi.
// Sahifani ochguncha o'rniga hali kompyuter yuradi (t.coming), o'yin to'xtab qolmaydi.
const replace = enter(async (userId, id) => {
  const t = tables.get(id);
  const me = await db.getUser(userId);
  if (t?.status !== 'active' || !t.open || t.rules.artist || !me || me.banned || (t.rules.adult && !db.isAdult(me)) || (await clash(t, userId))) return null;
  const i = t.seats.findIndex((x) => !human(x));
  if (t.status !== 'active' || i < 0 || !t.seats.some((x) => human(x) && !t.left?.has(x))) return null;
  (t.coming ||= new Set()).add(userId);
  t.seats[i] = userId;
  t.users[i] = me;
  t.freeChat = t.users.every((u) => u.id < 0 || db.isAdult(u));
  t.auto.add(i);
  byUser.set(userId, t);
  save(t);
  return t;
});

// Robotlar bilan yolg'iz o'ynayotgan odam jonli raqibga rozi bo'ldi (src/swap.js): stoli jim yopiladi, o'zi kutayotgan stolga o'tiradi.
const alone = (t) => t.status === 'active' && !t.chat && !t.rules.team && !t.coming?.size && present(t).length === 1
  && (!t.rules.adult || db.isAdult(t.users[seatOf(t, present(t)[0])])); // 18+ oʻyinda begona bilan faqat kattalar
const joinHost = lobby.locked(async (t, other) => {
  if (!alone(t) || other.status !== 'open' || !other.seats.length || other.seats.length >= other.size) return false;
  const [id] = present(t);
  if (other.seats.includes(id) || (await clash(other, id))) return false;
  close(t);
  await save(t);
  await sit(other, id);
  return true;
});
async function merge(t, other) {
  if (!(await joinHost(t, other))) return false;
  await fill(other); // 3-4 kishilik stolda qolgan joylarga robotlar: ikkalasi kutib qolmasin
  return true;
}

// Ikkalasi ham robotlar bilan o'ynayotgan edi va ikkalasi rozi bo'ldi: yangi stolga o'tishadi.
const joinBoth = lobby.locked(async (a, b) => {
  if (!alone(a) || !alone(b)) return null;
  const [x, y] = [present(a)[0], present(b)[0]];
  if (await db.blocked(x, y)) return null;
  for (const t of [a, b]) {
    close(t);
    await save(t);
  }
  const t = await make(x, a.kind, Math.min(a.size, b.size), false);
  events.emit('made', t);
  return sit(t, y);
});
// Har xil oʻyinda robot bilan oʻynayotgan ikki kishi (doska yoki stol): ikkalasi goal oʻyiniga oʻtadi. Natija: yangi doska yoki stol.
const lone = (r) => (r.seats ? alone(r) && present(r)[0] : r.robot && !r.tour && ['waiting', 'active'].includes(r.status) && Object.values(r.players).find(human)) || null;
const joinAcross = lobby.locked(async (goal, other) => {
  const [x, y] = [lone(goal), lone(other)];
  if (!x || !y || (await db.blocked(x, y)) || lone(goal) !== x || lone(other) !== y) return null;
  for (const r of [goal, other]) {
    if (r.seats) {
      close(r);
      await save(r);
    } else await games.drop(r);
  }
  if (!goal.seats) {
    await lobby.begin(goal.kind, x, y);
    return games.activeOf(x);
  }
  const t = await make(x, goal.kind, goal.size, false);
  events.emit('made', t);
  return sit(t, y);
});
async function across(goal, other) {
  const r = await joinAcross(goal, other);
  if (r?.seats) await fill(r);
  return r;
}
async function unite(a, b) {
  const t = await joinBoth(a, b);
  if (t) await fill(t);
  return t;
}

// Tugagan stoldan keyin yana o'ynash: birinchi bosgan yangi stol ochadi, qolganlar o'shanga o'tiradi.
const again = enter(async (userId, old) => {
  if ((await db.getUser(userId))?.banned) return null;
  const next = tables.get(old.next);
  if (next?.status === 'open' && !(await clash(next, userId))) return sit(next, userId);
  const t = await make(userId, old.kind, old.size, old.open);
  old.next = t.id;
  return wait(t, userId);
});

const fill = lobby.locked(async (t) => {
  if (t.status !== 'open' || !t.seats.length) return;
  const free = shuffle(`${t.id}:robot`, robot.seats());
  while (t.seats.length < t.size) t.seats.push(free.pop());
  await begin(t);
});

const leave = lobby.locked(async (userId) => {
  const t = byUser.get(userId);
  if (!t) return;
  byUser.delete(userId);
  if (t.status === 'open') {
    t.seats = t.seats.filter((id) => id !== userId);
    await people(t);
    if (!t.seats.length && !t.chat) close(t);
    await save(t);
  } else if (t.status === 'active') {
    const i = seatOf(t, userId);
    (t.left ||= new Set()).add(userId);
    events.emit('quit', t, userId);
    const rest = t.seats.filter((id) => human(id) && !t.left.has(id));
    if (!rest.length) {
      close(t);
      await save(t);
    } else if (t.coming?.has(userId)) kick(t); // hali ochmagan edi: robotning joyi robotda qoladi
    else if (rest.length === 1) await forfeit(t, rest[0]);
    else {
      putOut(t, i);
      t.moves.push(`${i}:!`);
      if (t.engine.over) await finish(t);
      else {
        await save(t);
        kick(t);
      }
    }
  }
  events.emit('update', t);
});

// Raqiblar chiqib ketdi, bitta odam qoldi: robot bilan davom ettirilmaydi, u yutadi. Oʻyini endi boshlangan boʻlsa, tanga yoʻq.
async function forfeit(t, id) {
  const i = seatOf(t, id);
  close(t);
  await save(t);
  if (t.rules.team || isAway(t, id) || t.idle?.has(id)) return void events.emit('won', t, id, null); // jamoa oʻyini yoki u ham ketgan: hech kim yutmadi
  t.win = { id, reward: null };
  const rivals = t.seats.filter((x) => human(x) && x !== id);
  if (Date.now() - t.startedAt > WIN_MS && !t.auto.has(i) && !(await rewards.oftenTogether(id, rivals.at(-1)))) {
    t.win.reward = await rewards.pay(id, t.size === 2 ? rewards.PAY.win : PAY.first).catch((e) => console.error('Mukofot berilmadi:', e.message));
  }
  events.emit('won', t, id, t.win.reward);
}

function close(t) {
  t.status = 'cancelled';
  halt(t);
  for (const id of t.seats) if (byUser.get(id) === t) byUser.delete(id);
  tables.delete(t.id);
}

// ---------- O'yin ----------

const isRobot = (t, i) => !human(t.seats[i]) || Boolean(t.coming?.has(t.seats[i]));
const isOut = (t, i) => Boolean(t.engine?.gone?.includes(i));
// Hozir o'zi o'ynayotgan odamlar.
const present = (t) => t.seats.filter((id) => human(id) && !t.left?.has(id) && !t.coming?.has(id));
const limitOf = (t) => (t.rules.limit?.(t.engine) ?? t.rules.ms) * SPEED;

// Robotlar ataylab sekin va kuchsiz oʻynaydi: policy(engine, i, true) va engine.easy.
// Vaqt boʻyicha oʻzi yuradigan oʻyinlarda (rules.steady) va jamoa oʻyinlarida kechikish oʻzgarmaydi.
const DUMB = 0.6; // yurishlari sanoqli oʻyinlarda shuncha ulushi tasodifiy
function pace(t) {
  const { rules, engine } = t;
  const ms = rules.delay?.(engine) ?? ROBOT_MS;
  if (rules.steady || rules.team) return ms * SPEED;
  return Math.min((ms + Math.min(5000, 400 + ms * 0.5)) * SPEED, limitOf(t) * 0.8);
}
function choose(t, i) {
  const { rules, engine } = t;
  const list = rules.blunder && Math.random() < DUMB ? rules.legal(engine, i) : [];
  return list.length ? list[Math.floor(Math.random() * list.length)] : rules.policy(engine, i, true);
}

function halt(t) {
  clearTimeout(t.timer);
  for (const timer of t.robots?.values() || []) clearTimeout(timer);
  t.robots = new Map();
}
function later(t, i, ms, fn) {
  clearTimeout(t.robots.get(i));
  const timer = setTimeout(() => {
    t.robots.delete(i);
    fn();
  }, ms);
  timer.unref();
  t.robots.set(i, timer);
}

// Yangi bosqich bo'lsa vaqtni boshidan sanaydi; kompyuterlarni o'z vaqtida yurgizadi.
function kick(t) {
  if (t.status !== 'active') return halt(t);
  const { rules, engine } = t;
  const step = rules.step(engine);
  const waiting = rules.waiting(engine);
  if (t.step !== step) {
    halt(t);
    t.step = step;
    t.paused = false;
    t.turnAt = Date.now();
    t.timer = setTimeout(() => expire(t), limitOf(t));
    t.timer.unref();
    for (const i of waiting) if (!isRobot(t, i)) events.emit('turn', t, i);
    paint(t);
  }
  for (const i of waiting) {
    if (t.robots.has(i)) continue;
    if (isOut(t, i)) later(t, i, 300, () => act(t, i, '-'));
    else if (isRobot(t, i)) later(t, i, pace(t), () => act(t, i, choose(t, i)));
    else if (t.auto.has(i) && !rules.soft?.(engine) && !isAway(t, t.seats[i])) later(t, i, limitOf(t) * AUTO, () => act(t, i, rules.policy(engine, i)));
  }
}

const SKIPS = ['-', 'yoq', 'tayyor']; // oʻrniga yurish emas, shunchaki oʻtkazib yuborish
// Bosqich vaqti tugadi: ulgurmaganlar uchun yuriladi.
function expire(t) {
  const { rules, engine } = t;
  const step = rules.step(engine);
  const late = rules.waiting(engine);
  if (!late.length) return act(t, -1, 'davom');
  // Sahifasini yopgan odam uchun yurilmaydi: qaytishi yoki stoldan chiqarilishi kutiladi (koʻpi bilan bir daqiqa).
  const absent = late.some((i) => isAway(t, t.seats[i]) && !SKIPS.includes(rules.late?.(engine, i)));
  if (absent || t.paused) {
    const change = absent !== Boolean(t.paused);
    t.paused = absent;
    if (!absent) t.turnAt = Date.now();
    t.timer = setTimeout(() => expire(t), absent ? 1000 : limitOf(t));
    t.timer.unref();
    if (change) events.emit('update', t);
    return undefined;
  }
  const soft = rules.soft?.(engine);
  for (const i of late) {
    if (t.status !== 'active' || rules.step(engine) !== step) return;
    if (!soft && !isRobot(t, i)) {
      t.missed[i] = (t.missed[i] || 0) + 1;
      if (t.missed[i] >= 2) {
        // Ikki marta kechikdi: oʻrniga kompyuter yurmaydi, stoldan chiqariladi.
        const id = t.seats[i];
        (t.idle ||= new Set()).add(id);
        leave(id).then(() => events.emit('idle', t, id)).catch((e) => {
          console.error('Kechikkan odam chiqarilmadi:', e.message);
          kick(t);
        });
        continue;
      }
      events.emit('late', t, i);
    }
    act(t, i, (rules.late || rules.policy)(engine, i));
  }
}

function act(t, i, id) {
  if (t.status !== 'active') return;
  const { live } = t.rules;
  if (live) {
    t.engine.bots = t.seats.map((_, k) => k).filter((k) => isRobot(t, k));
    t.engine.easy = true;
  }
  // Javob tezligi yurish bilan birga saqlanadi: restartdan keyin ham ochko o'zgarmaydi.
  const note = t.rules.stamp && i >= 0 && id !== '-' ? t.rules.stamp(t.engine, id, (Date.now() - t.turnAt) / SPEED) : id;
  apply(t, i, note);
  if (!live) t.moves.push(`${i}:${note}`);
  if (t.engine.over) {
    finish(t).catch((e) => console.error('Stol yakunlanmadi:', e.message));
    return;
  }
  if (!live) save(t);
  kick(t);
  events.emit(live ? 'frame' : 'update', t);
}

function move(t, i, id) {
  const { rules, engine } = t;
  if (t.status !== 'active' || typeof id !== 'string' || id.length > (rules.max || 200) || !(rules.live || rules.waiting(engine).includes(i))) return false;
  if (rules.clean) id = rules.clean(engine, id);
  if (!(rules.ok ? rules.ok(engine, i, id) : rules.legal(engine, i).includes(id))) return false;
  awake(t, i);
  if (rules.live) rules.steer(engine, i, id);
  else act(t, i, id);
  return true;
}

// ---------- Rasm chizish (Krokodil) ----------

// t.ink - hozirgi rasm: [[rang, qalinlik, x, y, ...], ...]. Bazaga yozilmaydi: restartda chizuvchi o'zinikini qayta yuboradi.
const MAX_LINES = 400;
const MAX_POINTS = 30000;
const dots = (list) => Array.isArray(list) && list.length >= 2 && list.length <= 400 && list.length % 2 === 0 && list.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000);

// op: ['+', rang, qalinlik, ...nuqtalar] | ['.', ...nuqtalar] | ['u'] | ['x']
function draw(t, i, op) {
  if (t.status !== 'active' || !t.rules.artist || t.rules.artist(t.engine) !== i || isRobot(t, i) || !Array.isArray(op)) return false;
  const [what, ...rest] = op;
  t.ink ||= [];
  const size = t.ink.reduce((n, line) => n + line.length, 0);
  if (what === 'x') t.ink = [];
  else if (what === 'u') t.ink.pop();
  else if (what === '+' && t.ink.length < MAX_LINES && size < MAX_POINTS && Number.isInteger(rest[0]) && rest[0] >= 0 && rest[0] < 8 && [0, 1, 2].includes(rest[1]) && dots(rest.slice(2))) t.ink.push(rest);
  else if (what === '.' && t.ink.length && size < MAX_POINTS && dots(rest)) t.ink.at(-1).push(...rest);
  else return false;
  events.emit('ink', t, i, op);
  return true;
}

// Chizish bosqichi boshlandi: varaq toza, kompyuter bo'lsa o'zi sekin chizadi.
function paint(t) {
  const { rules, engine } = t;
  if (!rules.artist) return;
  const who = rules.artist(engine);
  if (who < 0) return; // natija ko'rinayotganda rasm turaveradi
  t.ink = [];
  events.emit('ink', t, who, ['x']);
  if (!isRobot(t, who)) return;
  const lines = rules.sketch(engine).flatMap(([color, w, ...p]) => {
    // Uzun chiziq bo'lib-bo'lib boradi, qo'lda chizilganga o'xshaydi.
    const parts = [];
    for (let k = 0; k < p.length; k += 12) parts.push(k ? ['.', ...p.slice(k, k + 12)] : ['+', color, w, ...p.slice(0, 12)]);
    return parts;
  });
  const step = Math.min(900, (limitOf(t) * 0.5) / Math.max(1, lines.length));
  lines.forEach((op, k) => {
    const timer = setTimeout(() => {
      if (op[0] === '+') t.ink.push(op.slice(1));
      else t.ink.at(-1)?.push(...op.slice(1));
      events.emit('ink', t, who, op);
    }, step * (k + 1));
    timer.unref();
    t.robots.set(`chiziq${k}`, timer); // bosqich tugasa halt() to'xtatadi
  });
}

function awake(t, i) {
  t.missed[i] = 0;
  if (!t.auto.delete(i)) return;
  clearTimeout(t.robots?.get(i));
  t.robots?.delete(i);
}

// Odam qaytdi: endi o'zi yuradi.
function back(t, i) {
  t.here.add(i);
  if (t.status === 'open') events.emit('here', t);
  awake(t, i);
  if (t.coming?.delete(t.seats[i]) && t.status === 'active') {
    // Shu paytgacha bitta odam robotlar bilan o'ynayotgan bo'lsa, odam bilan o'yin 0 dan boshlanadi.
    // Stolda ikki va undan ko'p odam o'ynayotgan bo'lsa, ularning o'yini buzilmaydi.
    const reset = present(t).length <= 2;
    if (reset) {
      halt(t);
      t.round = (t.round || 0) + 1;
      const gone = t.engine.gone || [];
      deal(t);
      for (const k of gone) {
        putOut(t, k);
        t.moves.push(`${k}:!`);
      }
      t.step = undefined;
      t.missed = {};
      save(t);
    }
    kick(t); // endi navbati kelsa, kompyuter emas, o'zi yuradi
    events.emit('joined', t, i, reset);
  }
}

async function finish(t) {
  t.status = 'done';
  halt(t);
  for (const id of t.seats) if (byUser.get(id) === t) byUser.delete(id);
  setTimeout(() => tables.delete(t.id), KEEP_MS).unref();
  events.emit('update', t);
  await save(t);
  const hows = t.rules.result(t.engine);
  const real = t.seats.filter((id, i) => human(id) && !t.auto.has(i));
  await rewards.sat(t);
  const often = real.length === 2 && (await rewards.oftenTogether(...real));
  for (const [i, id] of t.seats.entries()) {
    if (!real.includes(id) || often) continue;
    const how = { first: 'win', safe: t.size === 2 ? 'draw' : 'win', loser: 'loss' }[hows[i]];
    const pay = real.length < 2 ? rewards.ROBOT_PAY[how] : t.size === 2 ? rewards.PAY[how] : PAY[hows[i]];
    t.rewards[i] = await rewards.pay(id, pay).catch((e) => console.error('Mukofot berilmadi:', e.message));
  }
  const { played } = require('./daily'); // aylanma bog'lanish: daily do'stlar orqali shu faylga tayanadi
  t.quests = await played(t.kind, real.map((id) => ({ id, win: ['first', ...(t.kind === 'durak' ? ['safe'] : [])].includes(hows[seatOf(t, id)]) })), true)
    .catch((e) => console.error('Topshiriq yozilmadi:', e.message));
  events.emit('update', t);
  events.emit('end', t);
}

async function react(t, i, emoji) {
  if (!games.reactions(t).includes(emoji)) return null;
  if (!(await taps.take(t, i, emoji))) return 'limit';
  events.emit('react', t, i, emoji);
  return 'ok';
}
// O'yin davomida obuna olsa, cheklov shu zahoti olinadi.
games.events.on('user', (u) => {
  const t = byUser.get(u.id);
  if (!t) return;
  t.users[seatOf(t, u.id)] = u;
  events.emit('update', t);
});

// Erkin gap faqat hamma 18+ bo'lsa va o'yin ruxsat bersa (mafiyada kunduzi).
function say(t, i, text) {
  text = cut(String(text ?? '').replace(/\s+/g, ' ').trim(), 200);
  if (!text || !t.freeChat || t.status !== 'active' || !t.rules.chat?.(t.engine, i)) return false;
  events.emit('say', t, i, text);
  return true;
}

let linkOf = () => null;

function view(t, me) {
  const s = t.engine;
  return {
    id: t.id, kind: t.kind, name: t.rules.name, icon: t.rules.icon, about: t.rules.about,
    size: t.size, status: t.status, open: t.open, me, host: me === 0,
    visit: t.visitor || t.mate ? (t.yes ? 'wait' : true) : false, visitTo: t.visitTo || null, link: t.status === 'open' ? linkOf(t.id) : null, fillIn: t.status === 'open' && t.open ? Math.max(0, fillMs(t) - (Date.now() - t.since)) : null,
    seats: t.seats.map((id, i) => ({ name: t.users[i].name, ...games.look(t.users[i], id), ...avatar.view(t, i), ...seat(t, i, me) })),
    felt: rewards.wearing(t.users[me], 'felt'), reactions: games.reactions(t), left: taps.left(t, me, games.reactions(t)), reward: t.rewards[me] || null,
    ...(t.status === 'done' && { next: next.after(t.kind), bonus: t.quests?.[t.seats[me]]?.find((q) => q.say)?.say || null }),
    chat: Boolean(t.rules.chat && t.freeChat),
    ...(s && moving(t, me)),
  };
}
const seat = (t, i, me) => ({ auto: human(t.seats[i]) && t.auto.has(i) && !isOut(t, i), quit: isOut(t, i), away: Boolean(t.paused && isAway(t, t.seats[i])), ...(t.engine && t.rules.seat(t.engine, i, t.status === 'done', me)) });
function moving(t, me) {
  const s = t.engine;
  const mine = t.status === 'active' && t.rules.waiting(s).includes(me);
  return {
    ...t.rules.view(s, me), mine,
    // Faqat navbati kelganga: boshqaga yuborilsa, qo'lidagi kartasi bilinib qoladi.
    moves: mine ? t.rules.legal(s, me).map((id) => ({ id })) : [],
    time: Math.max(0, limitOf(t) - (Date.now() - t.turnAt)), limit: limitOf(t),
  };
}
// Jonli o'yin qadami: ism, rasm kabi o'zgarmaydigan narsalarsiz, internet kam ketsin.
const frame = (t, me) => ({ ...moving(t, me), seats: t.seats.map((_, i) => seat(t, i, me)) });

async function sweep(now = Date.now()) {
  for (const t of [...tables.values()]) {
    if (t.status !== 'open') continue;
    if (t.open && now - t.since > fillMs(t)) await fill(t);
    else if (!t.open && now - t.since > OPEN_MS) {
      close(t);
      await save(t);
      events.emit('update', t);
    }
  }
}

module.exports = {
  KINDS, events, hold, alone, merge, unite, across, clash, active: () => [...tables.values()], present, restore, find, create, host, setMessage, inChat, join, replace, fill, leave, move, back, react, say, draw, view, frame, sweep, seatOf, human,
  again, quick, setAway: (fn) => (isAway = fn), setWait: (fn) => (extraWait = fn), get: (id) => tables.get(id), activeOf: (id) => byUser.get(id) || null, setLink: (fn) => (linkOf = fn),
};
