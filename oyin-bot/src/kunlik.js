// Kunlik oʻyin: har yurishga bir kun vaqt. Raqib hozir onlayn boʻlmasa ham jonli odam bilan oʻynaladi,
// navbati kelganda bot yozadi. Holat toʻliq bazada: bot qayta ishga tushsa ham oʻyin davom etadi.
const crypto = require('crypto');
const { EventEmitter } = require('events');
const db = require('./db');
const avatar = require('./gender');
const rewards = require('./rewards');
const rules = require('./rules');

const KINDS = { chess: ['♟', 'Shaxmat'], checkers: ['⚫', 'Shashka'] };
const HOUR = 3600e3;
const TURN_MS = 24 * HOUR;
const WARN_MS = 12 * HOUR; // shundan keyingi birinchi kunduzi eslatiladi
const OPEN_MS = 7 * 24 * HOUR; // raqib topilmagan stol shuncha turadi
const MOST = 5; // bir odamning bir vaqtdagi kunlik oʻyinlari
const PAIR = 3; // bitta raqib bilan bir kunda shuncha oʻyinga mukofot (kelishib yutishga qarshi)

let online = () => false; // oʻyin sahifasi hozir ochiqmi (web.js javob beradi)
const events = new EventEmitter(); // 'start' (row), 'turn' (row), 'end' (row, { w, b }), 'warn' (row), 'change' (row)
const colorOf = (r, id) => (r.white === id ? 'w' : r.black === id ? 'b' : null);
const idOf = (r, c) => (c === 'w' ? r.white : r.black);

function engine(r) {
  const e = rules.create(r.kind, r.id);
  for (const m of r.moves.split(' ').filter(Boolean)) e.play(m);
  return e;
}
const count = (r) => r.moves.split(' ').filter(Boolean).length;
const turnOf = (r) => engine(r).turn;
const get = (id) => db.one('SELECT * FROM oyin_kunlik WHERE id = ?', String(id));

// Bir odam ikki marta bosib yuborsa ham ikkita stol ochilmasin.
let chain = Promise.resolve();
const locked = (fn) => (...args) => {
  const run = chain.then(() => fn(...args));
  chain = run.catch(() => {});
  return run;
};

// Natija: { state: 'started' | 'waiting' | 'full', id }
const find = locked(async (me, kind, now = Date.now()) => {
  const mine = await db.all("SELECT * FROM oyin_kunlik WHERE status IN ('open', 'active') AND (white = ?1 OR black = ?1)", me.id);
  const open = mine.find((r) => r.status === 'open' && r.kind === kind);
  if (open) return { state: 'waiting', id: open.id };
  if (mine.length >= MOST) return { state: 'full', id: null };
  // Shu oʻyinda hozir birga oʻynayotgan raqib yana berilmaydi: har xil odamlar bilan tanishsin.
  const host = await db.one(
    `SELECT k.* FROM oyin_kunlik k JOIN oyin_users u ON u.id = k.white AND u.banned = 0 AND u.gone = 0
     WHERE k.status = 'open' AND k.kind = ?2 AND k.white != ?1
       AND NOT EXISTS (SELECT 1 FROM oyin_blocks b WHERE (b.from_id = ?1 AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?1))
       AND NOT EXISTS (SELECT 1 FROM oyin_kunlik x WHERE x.status = 'active' AND x.kind = ?2 AND ((x.white = ?1 AND x.black = u.id) OR (x.white = u.id AND x.black = ?1)))
     ORDER BY k.created_at LIMIT 1`, me.id, kind
  );
  if (host) {
    const [white, black] = crypto.randomInt(2) ? [me.id, host.white] : [host.white, me.id];
    const [row] = await db.all("UPDATE oyin_kunlik SET status = 'active', white = ?, black = ?, turn_at = ? WHERE id = ? AND status = 'open' RETURNING *", white, black, now, host.id);
    if (row) {
      events.emit('start', row);
      return { state: 'started', id: row.id };
    }
  }
  const id = crypto.randomBytes(8).toString('hex');
  await db.run("INSERT INTO oyin_kunlik (id, kind, white, black, status, turn_at, created_at) VALUES (?, ?, ?, 0, 'open', ?, ?)", id, kind, me.id, now, now);
  return { state: 'waiting', id };
});

// Raqib topilmagan stoldan voz kechish.
const stop = async (userId, id) =>
  (await db.all("DELETE FROM oyin_kunlik WHERE id = ? AND white = ? AND status = 'open' RETURNING id", String(id), userId)).length > 0;

async function pay(r) {
  if (count(r) < rewards.MIN_MOVES) return {};
  const { n } = await db.one(
    `SELECT COUNT(*) AS n FROM oyin_kunlik WHERE status = 'done' AND turn_at >= ?1 AND ((white = ?2 AND black = ?3) OR (white = ?3 AND black = ?2))`,
    r.turn_at - 24 * HOUR, r.white, r.black
  );
  if (n > PAIR) return {};
  const res = {};
  for (const c of ['w', 'b']) res[c] = await rewards.pay(idOf(r, c), rewards.PAY[!r.winner ? 'draw' : r.winner === c ? 'win' : 'loss']);
  return res;
}

// moves - kutilgan holat: shu orada raqib yurib ulgurgan boʻlsa, tugatilmaydi.
async function finish(r, moves, winner, reason, now = Date.now()) {
  const short = count({ moves }) < 2; // biri umuman yurmagan: hisobga olinmaydi
  const [row] = await db.all(
    "UPDATE oyin_kunlik SET status = ?, moves = ?, winner = ?, reason = ?, turn_at = ? WHERE id = ? AND status = 'active' AND moves = ? RETURNING *",
    short ? 'cancelled' : 'done', moves, short ? null : winner, reason, now, r.id, r.moves
  );
  if (!row) return null;
  const got = short ? {} : await pay(row).catch((e) => console.error('Kunlik oʻyin mukofoti berilmadi:', e.message)) || {};
  events.emit('change', row, got);
  events.emit('end', row, got);
  return row;
}

// Natija: true - yurildi
async function move(userId, id, step, now = Date.now()) {
  const r = await get(id);
  const c = r && r.status === 'active' && colorOf(r, userId);
  if (!c) return false;
  const e = engine(r);
  if (e.turn !== c) return false;
  if (now - r.turn_at >= TURN_MS) {
    await finish(r, r.moves, rules.other(c), 'vaqt', now);
    return false;
  }
  if (!e.play(step)) return false;
  const moves = `${r.moves} ${step}`.trim();
  const over = e.over();
  if (over) return Boolean(await finish(r, moves, over.winner, over.reason, now));
  const [row] = await db.all("UPDATE oyin_kunlik SET moves = ?, turn_at = ?, warned = 0 WHERE id = ? AND status = 'active' AND moves = ? RETURNING *", moves, now, r.id, r.moves);
  if (!row) return false;
  events.emit('change', row);
  events.emit('turn', row);
  return true;
}

async function resign(userId, id) {
  const r = await get(id);
  const c = r && r.status === 'active' && colorOf(r, userId);
  return Boolean(c && (await finish(r, r.moves, rules.other(c), 'taslim')));
}

const daytime = (now) => {
  const h = new Date(now + 5 * HOUR).getUTCHours();
  return h >= 9 && h < 22;
};
async function tick(now = Date.now()) {
  for (const r of await db.all("SELECT * FROM oyin_kunlik WHERE status = 'active' AND turn_at <= ?", now - TURN_MS)) {
    await finish(r, r.moves, rules.other(turnOf(r)), 'vaqt', now);
  }
  await db.run("DELETE FROM oyin_kunlik WHERE status = 'open' AND created_at < ?", now - OPEN_MS);
  if (!daytime(now)) return;
  for (const r of await db.all("UPDATE oyin_kunlik SET warned = 1 WHERE status = 'active' AND warned = 0 AND turn_at <= ? RETURNING *", now - WARN_MS)) events.emit('warn', r);
}

const person = (u) => ({
  name: u.name, figure: avatar.figure(u), photo: null, level: rewards.level(u.xp).icon, rating: '', frame: rewards.wearing(u, 'frame'), back: rewards.wearing(u, 'back'), here: true,
});
async function view(r, userId, got) {
  const c = colorOf(r, userId);
  const e = engine(r);
  const [w, b] = [await db.getUser(r.white), await db.getUser(r.black)];
  const mine = r.status === 'active' && e.turn === c;
  return {
    kunlik: true, id: r.id, kind: r.kind, status: r.status, me: c, turn: e.turn, board: e.board(), last: e.last, check: e.check(), moves: mine ? e.moves() : [],
    until: r.turn_at + TURN_MS, players: { w: person(w), b: person(b) }, winner: r.winner, reason: r.reason, reward: got?.[c] || null,
  };
}

// Oʻyinlarim: avval navbati menda, keyin raqibda, kutayotganlar va yaqinda tugaganlar.
async function list(userId, now = Date.now()) {
  const rows = await db.all(
    `SELECT k.*, u.name FROM oyin_kunlik k LEFT JOIN oyin_users u ON u.id = CASE WHEN k.white = ?1 THEN k.black ELSE k.white END
     WHERE (k.white = ?1 OR k.black = ?1) AND (k.status IN ('open', 'active') OR (k.status = 'done' AND k.turn_at > ?2)) ORDER BY k.turn_at`,
    userId, now - 3 * 24 * HOUR
  );
  const order = { mine: 0, rival: 1, open: 2, done: 3 };
  return rows.map((r) => {
    const c = colorOf(r, userId);
    const state = r.status !== 'active' ? r.status : turnOf(r) === c ? 'mine' : 'rival';
    return {
      id: r.id, icon: KINDS[r.kind][0], game: KINDS[r.kind][1], rival: r.status === 'open' ? null : r.name, state, n: count(r), left: Math.max(0, r.turn_at + TURN_MS - now),
      how: r.status !== 'done' ? null : !r.winner ? 'draw' : r.winner === c ? 'win' : 'loss',
    };
  }).sort((a, b) => order[a.state] - order[b.state]);
}
// Bot menyusi uchun: nechtasida navbat menda.
const waitingMe = async (userId) => (await list(userId)).filter((g) => g.state === 'mine').length;

function methods(fail) {
  const all = async (me) => ({ games: await list(me.id), most: MOST, kinds: KINDS });
  return {
    kunlik: all,
    async kunlikplay(me, { kind }) {
      if (!Object.hasOwn(KINDS, kind)) fail('Oʻyinni tanlang.');
      const { state, id } = await find(me, kind);
      if (state === 'full') fail(`Birdaniga ${MOST} ta kunlik oʻyin boʻladi. Avval bittasini tugating.`);
      return { state, id, ...(await all(me)) };
    },
    async kunlikstop(me, { id }) {
      await stop(me.id, id);
      return all(me);
    },
  };
}

module.exports = { online: (...args) => online(...args), setOnline: (fn) => (online = fn), KINDS, TURN_MS, WARN_MS, MOST, PAIR, events, get, find, stop, move, resign, tick, view, list, waitingMe, colorOf, idOf, turnOf, methods };
