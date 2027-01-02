// Jonli o'yinlar: holat xotirada turadi, har bir yurishdan keyin bazaga yoziladi
// va server qayta ishga tushganda yurishlar bo'yicha tiklanadi.
const { EventEmitter } = require('events');
const crypto = require('crypto');
const rules = require('./rules');
const db = require('./db');
const { cut } = require('./text');
const avatar = require('./avatar');
const subs = require('./subs');
const taps = require('./taps');
const { isGirl } = require('./gender');
const rewards = require('./rewards');
const next = require('./next');

const CLOCK_MS = {
  chess: 10 * 60 * 1000, checkers: 10 * 60 * 1000, four: 3 * 60 * 1000, nardi: 10 * 60 * 1000,
  durak: 7 * 60 * 1000, domino: 5 * 60 * 1000, sea: 5 * 60 * 1000, gomoku: 5 * 60 * 1000,
};
const JOIN_MS = 5 * 60 * 1000;
const TOUR_JOIN_MS = 90 * 1000;
const KEEP_MS = 10 * 60 * 1000;

const events = new EventEmitter(); // 'start', 'update', 'turn', 'react', 'end'
const games = new Map();
const byUser = new Map();

const emit = (name, ...args) => events.emit(name, ...args);

const isRobot = (id) => id < 0;

function register(g) {
  games.set(g.id, g);
  // Robot bir vaqtda ko'p o'yinda qatnashadi.
  for (const id of Object.values(g.players)) if (!isRobot(id)) byUser.set(id, g);
}

function save(g) {
  const args = [g.status, g.moves.join(' '), g.clock.w, g.clock.b, g.winner, g.reason, g.id];
  g.saving = g.saving
    .then(() =>
      db.run(
        'UPDATE oyin_games SET status = ?, moves = ?, white_ms = ?, black_ms = ?, winner = ?, reason = ? WHERE id = ?',
        ...args
      )
    )
    .catch((e) => console.error('O‘yin saqlanmadi:', g.id, e.message));
  return g.saving;
}

function build(row, users) {
  const g = {
    id: row.id,
    kind: row.kind,
    status: row.status,
    players: { w: row.white, b: row.black },
    users,
    // Erkin matnli chat faqat ikkalasi ham 18+ bo'lsa ochiq, aks holda tayyor iboralar.
    freeChat: bothAdult(users),
    engine: rules.create(row.kind, row.id),
    moves: [],
    clock: { w: row.white_ms, b: row.black_ms },
    turnAt: Date.now(),
    createdAt: row.created_at,
    tour: row.tour || null,
    fault: [], // o'yin bekor bo'lishiga sababchi tomonlar
    robot: isRobot(row.white) || isRobot(row.black),
    joined: new Set(['w', 'b'].filter((c) => isRobot(c === 'w' ? row.white : row.black))),
    chat: [], allow: {}, held: {},
    drawFrom: null,
    winner: null,
    reason: null,
    saving: Promise.resolve(),
  };
  for (const id of (row.moves || '').split(' ').filter(Boolean)) {
    if (g.engine.play(id)) g.moves.push(id);
  }
  return g;
}

async function create(kind, a, b, { auto = false, tour = null, clockMs = CLOCK_MS[kind] } = {}) {
  const [white, black] = crypto.randomInt(2) ? [a, b] : [b, a];
  const row = {
    id: crypto.randomBytes(8).toString('hex'),
    kind, white, black, status: 'waiting',
    white_ms: clockMs, black_ms: clockMs, tour, created_at: Date.now(),
  };
  const users = { w: await db.getUser(white), b: await db.getUser(black) };
  await db.run(
    'INSERT INTO oyin_games (id, kind, white, black, status, white_ms, black_ms, tour, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    row.id, kind, white, black, row.status, clockMs, clockMs, tour, row.created_at
  );
  const g = build(row, users);
  g.auto = auto; // odam topilmagani uchun robot qo'shildi
  register(g);
  emit('start', g);
  return g;
}

async function restore() {
  for (const row of await db.all("SELECT * FROM oyin_games WHERE status IN ('waiting', 'active')")) {
    const g = build(row, { w: await db.getUser(row.white), b: await db.getUser(row.black) });
    g.createdAt = Date.now(); // kirish muddati restartdan keyin qaytadan boshlanadi
    register(g);
    const over = g.engine.over();
    if (over) await finish(g, over.winner, over.reason);
    else emit('update', g); // navbat robotda bo'lsa davom etsin
  }
}

const colorOf = (g, userId) => (g.players.w === userId ? 'w' : g.players.b === userId ? 'b' : null);

function clocks(g) {
  const c = { ...g.clock };
  if (g.status === 'active') c[g.engine.turn] = Math.max(0, c[g.engine.turn] - (Date.now() - g.turnAt));
  return c;
}

function join(g, color) {
  if (g.status !== 'waiting') return;
  g.joined.add(color);
  if (g.joined.size === 2) {
    g.status = 'active';
    g.turnAt = Date.now();
    save(g);
  }
  emit('update', g);
}

async function applyRatings(g) {
  const w = await db.getUser(g.players.w);
  const b = await db.getUser(g.players.b);
  const score = g.winner === 'w' ? 1 : g.winner === 'b' ? 0 : 0.5;
  const expected = 1 / (1 + 10 ** ((b[g.kind] - w[g.kind]) / 400));
  const delta = Math.round(32 * (score - expected));
  const field = (s) => (s === 1 ? 'wins' : s === 0 ? 'losses' : 'draws');
  for (const [u, d, s] of [[w, delta, score], [b, -delta, 1 - score]]) {
    const f = field(s);
    await db.run(
      `UPDATE oyin_users SET ${g.kind} = ${g.kind} + ?, ${f} = ${f} + 1 WHERE id = ?`,
      d, u.id
    );
  }
  g.delta = { w: delta, b: -delta };
}

async function finish(g, winner, reason) {
  if (g.status === 'done' || g.status === 'cancelled') return;
  g.clock = clocks(g);
  // Ikkala tomon ham yurib ulgurmagan bo'lsa, o'yin hisobga olinmaydi.
  const counts = g.status === 'active' && g.moves.length >= 2;
  g.status = counts ? 'done' : 'cancelled';
  g.winner = counts ? winner : null;
  g.reason = reason;
  if (!counts) g.fault = reason === 'kelmadi' ? ['w', 'b'].filter((c) => !g.joined.has(c)) : winner ? [rules.other(winner)] : [];
  g.drawFrom = null;
  for (const id of Object.values(g.players)) if (byUser.get(id) === g) byUser.delete(id);
  setTimeout(() => games.delete(g.id), KEEP_MS).unref();
  emit('update', g);
  await save(g);
  if (counts) {
    if (!g.robot) await applyRatings(g).catch((e) => console.error('Reyting yangilanmadi:', e.message));
    g.reward = await rewards.game(g).catch((e) => console.error('Mukofot berilmadi:', e.message));
    if (g.robot) g.step = await require('./ustoz').ended(g).catch((e) => console.error('Ustoz bosqichi yozilmadi:', e.message)); // aylanma bogʻlanish
    // Juda qisqa o'yin (topshiriq uchun ataylab taslim bo'lish) sanalmaydi.
    if (g.moves.length >= rewards.MIN_MOVES) {
      const { played } = require('./daily'); // aylanma bog'lanish: daily do'stlar orqali shu faylga tayanadi
      g.quests = await played(g.kind, ['w', 'b'].filter((c) => !isRobot(g.players[c])).map((c) => ({ id: g.players[c], win: g.winner === c })))
        .catch((e) => console.error('Topshiriq yozilmadi:', e.message));
    }
    emit('update', g);
  }
  emit('end', g);
}

function move(g, color, id) {
  if (g.status !== 'active' || g.engine.turn !== color) return false;
  const left = clocks(g)[color];
  if (left <= 0) {
    flag(g);
    return false;
  }
  if (!g.engine.play(id)) return false;
  g.moves.push(id);
  g.clock[color] = left;
  g.turnAt = Date.now();
  if (g.drawFrom !== color) g.drawFrom = null;
  const over = g.engine.over();
  if (over) {
    finish(g, over.winner, over.reason);
  } else {
    save(g);
    emit('update', g);
    emit('turn', g);
  }
  return true;
}

function flag(g) {
  const winner = rules.other(g.engine.turn);
  return finish(g, g.engine.canWin(winner) ? winner : null, 'vaqt');
}

// Robot o'yini jonli raqib uchun yopiladi: natija ham, xabar ham yo'q.
function drop(g) {
  g.status = 'cancelled';
  g.reason = 'almashdi';
  emit('dropped', g); // tomoshabinlar uchun
  for (const id of Object.values(g.players)) if (byUser.get(id) === g) byUser.delete(id);
  setTimeout(() => games.delete(g.id), KEEP_MS).unref();
  return save(g);
}

// Oynani yopib ketdi va qaytmadi.
const quit = (g, color) => finish(g, rules.other(color), 'ketdi');

function resign(g, color) {
  return finish(g, rules.other(color), 'taslim');
}

function offerDraw(g, color) {
  if (g.status !== 'active' || g.robot) return;
  if (g.drawFrom === rules.other(color)) {
    finish(g, null, 'kelishuv');
    return;
  }
  g.drawFrom = color;
  emit('update', g);
}

const PHRASES = ['Salom! 👋', 'Omad! 🍀', "Zo'r yurish! 👏", "Rahmat, yaxshi o'yin 🤝"];

// ❤️ va 🌹 faqat ikkala o'yinchi ham 18+ bo'lsa.
const REACTIONS = ['😂', '👏', '😱', '😡', '🔥'];
const WARM = ['❤️', '🌹'];
const reactions = (g) => [...(g.freeChat ? WARM : []), ...REACTIONS];

// Natija: 'limit' - bepul bosishlar tugagan.
async function react(g, color, emoji) {
  if (g.status === 'cancelled' || !reactions(g).includes(emoji)) return null;
  if (!(await taps.take(g, color, emoji))) return 'limit';
  emit('react', g, color, emoji);
  // Kompyuter raqib ham ba'zan javob qaytaradi.
  if (g.robot && Math.random() < 0.6) {
    const back = REACTIONS[crypto.randomInt(REACTIONS.length)];
    setTimeout(() => emit('react', g, rules.other(color), back), 1500).unref();
  }
  return 'ok';
}

// Yigit qizga yozsa, birinchi xabar qiz ruxsat berguncha kutadi. g.allow[yozuvchi]: undefined | 'asked' | true | false
const needsLeave = (g, color) => !g.robot && isGirl(g.users[rules.other(color)]) && !isGirl(g.users[color]) && g.allow[color] !== true;

async function say(g, color, text) {
  if (typeof text !== 'string') return null;
  const clean = cut(text.trim(), 200);
  if (!clean) return null;
  const phrase = PHRASES.includes(clean);
  if (!phrase && !g.freeChat) return null;
  if (needsLeave(g, color)) {
    if (g.allow[color] === false) return null;
    if (phrase ? taps.left(g, color, [clean])?.[clean] === 0 : !subs.canWrite(g.users[color], g.users[rules.other(color)])) return phrase ? 'limit' : null;
    g.allow[color] = 'asked';
    g.held[color] = clean; // ruxsat berilsa shu yetib boradi, hisobga ham o'shanda olinadi
    emit('update', g);
    return 'held';
  }
  if (phrase) {
    if (!(await taps.take(g, color, clean))) return 'limit';
  } else {
    // Erkin matn - 18+ va obuna (yoki bepul xabar) bilan.
    if (!(await subs.useMsg(g.players[color], g.users[rules.other(color)]))) return null;
    g.users[color] = await db.getUser(g.players[color]);
  }
  g.allow[rules.other(color)] = true; // o'zi yozgan odam javobga ham rozi
  g.chat.push({ from: color, text: clean });
  if (g.chat.length > 50) g.chat.shift();
  emit('update', g);
  return 'ok';
}

// Qizning javobi: color - javob berayotgan tomon.
async function permit(g, color, yes) {
  const from = rules.other(color);
  if (g.allow[from] !== 'asked') return;
  g.allow[from] = Boolean(yes);
  const text = g.held[from];
  delete g.held[from];
  if (yes && text) await say(g, from, text);
  emit('update', g);
}

const bothAdult = (users) => db.isAdult(users.w) && db.isAdult(users.b);

// Yosh yoki obuna o'zgarsa, ketayotgan o'yinda chat darhol ochiladi (yopiladi).
async function refresh(userId) {
  const user = await db.getUser(userId);
  if (user) emit('user', user); // davra stollari ham bilsin
  const g = byUser.get(userId);
  if (!g || !user) return;
  g.users[colorOf(g, userId)] = user;
  g.freeChat = bothAdult(g.users);
  emit('update', g);
}

// Raqib yozmoqchi: yosh savoli ochiq doskada chiqadi. Hech qaysi doska ochiq bo'lmasa false.
function askAge(g, color) {
  const seen = { n: 0 };
  emit('age', g, color, seen);
  return seen.n > 0;
}

// O'yinchining darajasi va do'kondan olgan bezaklari.
const look = (u, id) => ({ level: isRobot(id) ? '' : rewards.level(u.xp).icon, frame: rewards.wearing(u, 'frame'), back: rewards.wearing(u, 'back') });

function view(g, color) {
  const mine = g.status === 'active' && g.engine.turn === color;
  const person = (c) => ({ name: g.users[c].name, rating: isRobot(g.players[c]) ? '' : g.users[c][g.kind], here: g.joined.has(c), ...avatar.view(g, c), ...look(g.users[c], g.players[c]) });
  return {
    id: g.id, kind: g.kind, status: g.status, me: color,
    turn: g.engine.turn, board: g.engine.board(), last: g.engine.last, check: g.engine.check(),
    extra: g.engine.extra?.(color, g.status === 'done'), moves: mine ? g.engine.moves() : [],
    clock: clocks(g),
    players: { w: person('w'), b: person('b') },
    drawFrom: g.drawFrom, winner: g.winner, reason: g.reason, delta: g.delta || null, reward: g.reward?.[color] || null, felt: rewards.wearing(g.users[color], 'felt'),
    robot: g.robot, tour: Boolean(g.tour), chat: g.chat, freeChat: g.freeChat, canWrite: g.freeChat && subs.canWrite(g.users[color], g.users[rules.other(color)]), subscribed: subs.canWrite(g.users[color], g.users[rules.other(color)]),
    freeMsgs: subs.writesFree(g.users[color]) ? null : subs.msgsLeft(g.users[color], g.users[rules.other(color)]), price: subs.FROM, phrases: PHRASES, reactions: reactions(g),
    left: taps.left(g, color, [...reactions(g), ...PHRASES]),
    visit: g.visitor || g.mate ? (g.yes ? 'wait' : true) : false, visitTo: g.visitTo || null, asks: g.allow[rules.other(color)] === 'asked', held: g.held[color] || null, refused: g.allow[color] === false,
    ladder: g.robot && Object.values(g.players).some((id) => id <= -21), step: g.step || null,
    ...(g.status === 'done' && !g.tour && { next: next.after(g.kind), bonus: g.quests?.[g.players[color]]?.find((q) => q.say)?.say || null }),
  };
}

// Vaqti tugagan va raqib kirmagan o'yinlarni yakunlaydi.
function sweep() {
  for (const g of games.values()) {
    if (g.status === 'active' && clocks(g)[g.engine.turn] <= 0) flag(g);
    if (g.status === 'waiting' && Date.now() - g.createdAt > (g.tour ? TOUR_JOIN_MS : JOIN_MS)) finish(g, null, 'kelmadi');
  }
}

// Shu odam ilovada "Qayta o'ynash"ni bosib kutib turibdimi? (web.js javob beradi)
let watching = () => false;

module.exports = {
  PHRASES, events, create, restore, join, move, resign, drop, offerDraw, say, permit, react, reactions, askAge, look, view, sweep, colorOf, finish, isRobot, refresh,
  quit,
  open: () => [...games.values()].filter((g) => ['waiting', 'active'].includes(g.status)),
  running: () => [...games.values()].filter((g) => g.status === 'active'),
  get: (id) => games.get(id), watching: (...args) => watching(...args), setWatching: (fn) => (watching = fn),
  // Shu turnirning tugamagan o'yini bormi?
  tourBusy: (day) => [...games.values()].some((g) => g.tour === day && (g.status === 'waiting' || g.status === 'active')),
  activeOf: (userId) => byUser.get(userId) || null,
};
