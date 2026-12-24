// Ko'p kishilik durak stollari: joy olish, robot bilan to'ldirish, navbat vaqti, saqlash.
const crypto = require('crypto');
const { EventEmitter } = require('events');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const avatar = require('./avatar');
const rewards = require('./rewards');
const ring = require('./ring');
const { ALL } = require('./durak');
const { shuffle } = require('./dice');

const TURN_MS = Number(process.env.PARTY_TURN_MS) || 40 * 1000;
const AUTO_MS = TURN_MS * 0.3; // o'zi yurmayotgan o'yinchi ortiqcha kuttirmasin
const FILL_MS = Number(process.env.PARTY_FILL_MS) || 40 * 1000; // ochiq stolda odam kutish
const OPEN_MS = 30 * 60 * 1000; // do'stlar stoli
const KEEP_MS = 10 * 60 * 1000;
const ROBOT_MS = 1000;
const ROBOTS = [-1, -2, -3, -4, -5, -6];
const PAY = {
  first: { coins: 25, xp: 25, points: 3 }, safe: { coins: 12, xp: 12, points: 1 }, loser: { coins: 3, xp: 5, points: 0 },
};

const events = new EventEmitter(); // 'start', 'update', 'turn', 'react', 'end'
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

async function build(row) {
  const t = {
    id: row.id, size: row.size, open: Boolean(row.open), status: row.status, seats: JSON.parse(row.seats),
    users: [], moves: [], engine: null, since: Date.now(), turnAt: Date.now(), missed: {}, auto: new Set(),
    here: new Set(), rewards: {}, saving: Promise.resolve(), freeChat: false,
  };
  await people(t);
  if (t.status === 'active') {
    deal(t);
    for (const id of row.moves.split(' ').filter(Boolean)) {
      ring.apply(t.engine, id);
      t.moves.push(id);
    }
  }
  tables.set(t.id, t);
  for (const id of t.seats) if (human(id)) byUser.set(id, t);
  return t;
}

async function people(t) {
  t.users = await Promise.all(t.seats.map((id) => db.getUser(id)));
  // Rasm va iliq reaksiyalar faqat hamma 18+ bo'lsa.
  t.freeChat = t.users.every((u) => u.id < 0 || db.isAdult(u));
}

const deal = (t) => (t.engine = ring.start(shuffle(t.id, ALL), t.size));

async function restore() {
  for (const row of await db.all("SELECT * FROM oyin_parties WHERE status IN ('open', 'active')")) {
    const t = await build(row);
    if (t.engine?.over) await finish(t);
    else if (t.engine) kick(t);
  }
}

async function make(userId, size, open) {
  const row = { id: crypto.randomBytes(8).toString('hex'), size, open: open ? 1 : 0, status: 'open', seats: JSON.stringify([userId]), moves: '' };
  await db.run('INSERT INTO oyin_parties (id, size, open, status, seats, created_at) VALUES (?, ?, ?, ?, ?, ?)', row.id, size, row.open, 'open', row.seats, Date.now());
  return build(row);
}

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

// Natija: { state: 'playing' | 'seated' | 'ok' | 'gone', table }
const enter = (fn) =>
  lobby.locked(async (userId, ...args) => {
    if (games.activeOf(userId)) return { state: 'playing' };
    const now = byUser.get(userId);
    if (now) return { state: 'seated', table: now };
    const table = await fn(userId, ...args);
    if (!table) return { state: 'gone' };
    await db.run('DELETE FROM oyin_queue WHERE user_id = ?', userId);
    return { state: 'ok', table };
  });

// Ochiq stolga o'tirish (bo'lmasa yangisi ochiladi).
const find = enter(async (userId, size) => {
  for (const t of tables.values()) {
    if (t.status === 'open' && t.open && t.size === size && !(await clash(t, userId))) return sit(t, userId);
  }
  return make(userId, size, true);
});
const create = enter((userId, size) => make(userId, size, false));
const join = enter(async (userId, id) => {
  const t = tables.get(id);
  return t?.status === 'open' && !(await clash(t, userId)) ? sit(t, userId) : null;
});

const fill = lobby.locked(async (t) => {
  if (t.status !== 'open') return;
  const free = shuffle(`${t.id}:robot`, ROBOTS);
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
    if (!t.seats.length) close(t);
    await save(t);
  } else if (t.status === 'active') {
    // O'rniga kompyuter yuradi, qolganlar davom etadi.
    t.left ||= new Set();
    t.left.add(userId);
    t.auto.add(seatOf(t, userId));
    if (!t.seats.some((id) => human(id) && !t.left.has(id))) {
      close(t);
      await save(t);
    } else kick(t);
  }
  events.emit('update', t);
});

function close(t) {
  t.status = 'cancelled';
  clearTimeout(t.timer);
  for (const id of t.seats) if (byUser.get(id) === t) byUser.delete(id);
  tables.delete(t.id);
}

// ---------- O'yin ----------

const limitOf = (t) => (t.auto.has(t.engine.turn) ? AUTO_MS : TURN_MS);

// Navbatdagi kompyuter bo'lsa yurgizadi, odam bo'lsa vaqtini belgilaydi.
function kick(t) {
  clearTimeout(t.timer);
  if (t.status !== 'active') return;
  const i = t.engine.turn;
  const id = t.seats[i];
  t.turnAt = Date.now();
  const robot = !human(id) || t.left?.has(id);
  t.timer = setTimeout(() => {
    if (!robot) {
      t.missed[i] = (t.missed[i] || 0) + 1;
      if (t.missed[i] >= 2) t.auto.add(i);
    }
    play(t, ring.policy(t.engine));
  }, robot ? ROBOT_MS : limitOf(t));
  t.timer.unref();
  if (!robot) events.emit('turn', t, i);
}

function play(t, id) {
  ring.apply(t.engine, id);
  t.moves.push(id);
  if (t.engine.over) {
    finish(t).catch((e) => console.error('Stol yakunlanmadi:', e.message));
    return;
  }
  save(t);
  kick(t);
  events.emit('update', t);
}

function move(t, i, id) {
  if (t.status !== 'active' || t.engine.turn !== i || !ring.legal(t.engine).includes(id)) return false;
  t.missed[i] = 0;
  t.auto.delete(i);
  play(t, id);
  return true;
}

// Odam qaytdi: endi o'zi yuradi.
function back(t, i) {
  t.here.add(i);
  t.missed[i] = 0;
  if (!t.auto.delete(i) || t.status !== 'active' || t.engine.turn !== i) return;
  kick(t);
}

async function finish(t) {
  t.status = 'done';
  clearTimeout(t.timer);
  for (const id of t.seats) if (byUser.get(id) === t) byUser.delete(id);
  setTimeout(() => tables.delete(t.id), KEEP_MS).unref();
  events.emit('update', t);
  await save(t);
  const { loser } = t.engine.over;
  const real = t.seats.filter((id, i) => human(id) && !t.auto.has(i));
  for (const [i, id] of t.seats.entries()) {
    if (!real.includes(id)) continue;
    const how = i === loser ? 'loser' : t.engine.places[0] === i ? 'first' : 'safe';
    const pay = real.length > 1 ? PAY[how] : rewards.ROBOT_PAY[how === 'loser' ? 'loss' : 'win'];
    t.rewards[i] = await rewards.pay(id, pay).catch((e) => console.error('Mukofot berilmadi:', e.message));
  }
  events.emit('update', t);
  events.emit('end', t);
}

function react(t, i, emoji) {
  if (games.reactions(t).includes(emoji)) events.emit('react', t, i, emoji);
}

let linkOf = () => null;

function view(t, me) {
  const s = t.engine;
  const done = t.status === 'done';
  return {
    id: t.id, size: t.size, status: t.status, open: t.open, me, host: me === 0,
    link: t.status === 'open' ? linkOf(t.id) : null, fillIn: t.status === 'open' && t.open ? Math.max(0, FILL_MS - (Date.now() - t.since)) : null,
    seats: t.seats.map((id, i) => ({
      name: t.users[i].name, ...games.look(t.users[i], id), ...avatar.view(t, i),
      auto: human(id) && t.auto.has(i), count: s ? s.hands[i].length : 0, place: s ? s.places.indexOf(i) + 1 : 0,
      hand: done ? s.hands[i] : null,
    })),
    felt: rewards.wearing(t.users[me], 'felt'), reactions: games.reactions(t), reward: t.rewards[me] || null,
    ...(s && {
      hand: s.hands[me], moves: t.status === 'active' && s.turn === me ? ring.legal(s).map((id) => ({ id })) : [],
      turn: s.turn, attacker: s.attacker, defender: s.defender, table: s.table, taking: s.taking, prev: s.prev,
      trump: s.trump, trumpCard: s.trumpCard, deck: s.deck.length, out: s.out, loser: s.over?.loser ?? null,
      time: Math.max(0, limitOf(t) - (Date.now() - t.turnAt)), limit: TURN_MS,
    }),
  };
}

async function sweep(now = Date.now()) {
  for (const t of [...tables.values()]) {
    if (t.status !== 'open') continue;
    if (t.open && now - t.since > FILL_MS) await fill(t);
    else if (!t.open && now - t.since > OPEN_MS) {
      close(t);
      await save(t);
      events.emit('update', t);
    }
  }
}

module.exports = {
  events, restore, find, create, join, fill, leave, move, back, react, view, sweep, seatOf, human,
  get: (id) => tables.get(id), activeOf: (id) => byUser.get(id) || null, setLink: (fn) => (linkOf = fn),
};
