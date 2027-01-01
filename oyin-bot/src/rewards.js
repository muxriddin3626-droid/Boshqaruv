// Tanga, tajriba (daraja), kunlik sovg'a, do'kon, haftalik liga va nishonlar.
// Tanga faqat o'yin ichida: pulga sotilmaydi va pulga almashmaydi.
const db = require('./db');
const ITEMS = require('./items');
const viloyat = require('./viloyat');

const DAY_MS = 24 * 3600e3;
const TASHKENT_MS = 5 * 3600e3;
const GIFT = [20, 30, 40, 50, 60, 70, 100]; // ketma-ket 1..7-kun, keyin doim oxirgisi
const CHEST = { 7: ['frame', 'yulduz'], 14: ['back', 'yulduz'], 21: ['felt', 'yulduz'] }; // ketma-ket shu kunlarda sandiqdan chiqadi
const DAILY_GAMES = 20; // kuniga shuncha o'yin uchun mukofot beriladi
const PAIR_GAMES = 5; // bitta raqib bilan (kelishib yutishga qarshi)
const MIN_MOVES = 7;
const PRIZES = [300, 200, 100]; // liganing dastlabki uch o'rni
const PAY = {
  win: { coins: 20, xp: 20, points: 3 },
  draw: { coins: 10, xp: 10, points: 1 },
  loss: { coins: 5, xp: 5, points: 0 },
};
const ROBOT_PAY = {
  win: { coins: 5, xp: 5, points: 0, area: 1 }, // viloyatiga baribir 1 ochko
  draw: { coins: 2, xp: 2, points: 0 },
  loss: { coins: 1, xp: 1, points: 0 },
};
const LEVELS = [
  [0, '🌱', 'Yangi'], [100, '🌿', 'Shogird'], [300, '⭐', 'Oʻyinchi'], [700, '🌟', 'Tajribali'],
  [1500, '💎', 'Usta'], [3000, '🔥', 'Katta usta'], [6000, '🦁', 'Grossmeyster'], [12000, '👑', 'Afsona'],
];

const dayOf = (ms = Date.now()) => new Date(ms + TASHKENT_MS).toISOString().slice(0, 10);
const dayStart = (day) => Date.parse(`${day}T00:00:00+05:00`);
// Hafta dushanbadan boshlanadi va shu kun bilan belgilanadi.
const weekOf = (ms = Date.now()) => {
  const weekday = (new Date(ms + TASHKENT_MS).getUTCDay() + 6) % 7;
  return dayOf(ms - weekday * DAY_MS);
};

function level(xp = 0) {
  const i = LEVELS.findLastIndex(([from]) => xp >= from);
  const [from, icon, name] = LEVELS[i];
  return { n: i + 1, icon, name, xp, from, to: LEVELS[i + 1]?.[0] ?? null };
}

// ---------- O'yin uchun mukofot ----------

async function pay(id, { coins, xp, points, area = points }, now = Date.now()) {
  const day = dayOf(now);
  const [u] = await db.all(
    `UPDATE oyin_users SET paid_games = CASE WHEN paid_day = ?1 THEN paid_games + 1 ELSE 1 END, paid_day = ?1,
       coins = coins + CASE WHEN paid_day = ?1 AND paid_games >= ?2 THEN 0 ELSE ?3 END,
       xp = xp + CASE WHEN paid_day = ?1 AND paid_games >= ?2 THEN 0 ELSE ?4 END
     WHERE id = ?5 RETURNING id, paid_games, xp, area, region`,
    day, DAILY_GAMES, coins, xp, id
  );
  if (!u || u.paid_games > DAILY_GAMES) return null;
  if (points) {
    await db.run(
      `INSERT INTO oyin_league (week, user_id, points, updated) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(week, user_id) DO UPDATE SET points = points + ?3, updated = ?4`,
      weekOf(now), id, points, now
    );
  }
  if (area) await viloyat.add(u, weekOf(now), area, now);
  const [was, is] = [level(u.xp - xp), level(u.xp)];
  return { coins, xp, points, up: is.n > was.n ? `${is.icon} ${is.name}` : null };
}

// Ikki odam bugun davra stolida ham juda ko'p birga o'ynaganmi (kelishib yutishga qarshi).
// Bugungi juftlar xotirada turadi: bazadan kuniga bir marta olinadi, keyin har tugagan stol qoʻshib boriladi.
let met = null; // { day, pairs: Promise<Map "a:b" -> Set(stol)> }
const pairKey = (seats) => {
  const people = seats.filter((id) => id > 0);
  return people.length === 2 ? people.sort((a, b) => a - b).join(':') : null;
};
const mark = (pairs, id, seats) => {
  const key = pairKey(seats);
  if (key) pairs.set(key, (pairs.get(key) || new Set()).add(id));
};
function today() {
  const day = dayOf();
  if (met?.day !== day) {
    const mine = { day };
    mine.pairs = db.all("SELECT id, seats FROM oyin_parties WHERE status = 'done' AND created_at >= ?", dayStart(day)).then((rows) => {
      const pairs = new Map();
      for (const r of rows) mark(pairs, r.id, JSON.parse(r.seats));
      return pairs;
    });
    mine.pairs.catch(() => met === mine && (met = null));
    met = mine;
  }
  return met.pairs;
}
// Stol tugadi (party.js).
async function sat(t) {
  const pairs = await today();
  if (t.born >= dayStart(dayOf())) mark(pairs, t.id, t.seats);
}
const oftenTogether = async (a, b) => ((await today()).get(pairKey([a, b]))?.size || 0) > PAIR_GAMES;

// Tugagan o'yin (games.js) uchun. Natija: { w, b } - har kimga berilgani.
async function game(g) {
  if (g.moves.length < MIN_MOVES) return {};
  if (!g.robot) {
    const { n } = await db.one(
      `SELECT COUNT(*) AS n FROM oyin_games WHERE status = 'done' AND created_at >= ?1
         AND ((white = ?2 AND black = ?3) OR (white = ?3 AND black = ?2))`,
      dayStart(dayOf()), g.players.w, g.players.b
    );
    if (n > PAIR_GAMES) return {};
  }
  const res = {};
  for (const c of ['w', 'b']) {
    if (g.players[c] < 0) continue;
    const how = !g.winner ? 'draw' : g.winner === c ? 'win' : 'loss';
    res[c] = await pay(g.players[c], (g.robot ? ROBOT_PAY : PAY)[how]);
  }
  return res;
}

const text = (r) =>
  r ? `\n+${r.coins} 🪙 · +${r.xp} tajriba${r.points ? ` · liga +${r.points}` : ''}${r.up ? `\n🎉 Yangi daraja: <b>${r.up}</b>!` : ''}` : '';

// ---------- Kunlik sovg'a ----------

// Hozir olsa ketma-ketlik nechanchi kun bo'ladi (0 - bugun olingan).
function nextStreak(u, now = Date.now()) {
  if (u.gift_day === dayOf(now)) return 0;
  return u.gift_day === dayOf(now - DAY_MS) ? u.streak + 1 : 1;
}
const giftFor = (streak) => GIFT[Math.min(streak, GIFT.length) - 1];

// Natija: { coins, streak } yoki null (bugun olingan).
async function claim(id, now = Date.now()) {
  const u = await db.getUser(id);
  const streak = nextStreak(u, now);
  if (!streak) return null;
  const coins = giftFor(streak);
  const done = await db.all(
    `UPDATE oyin_users SET coins = coins + ?, streak = ?, best_streak = max(best_streak, ?), gift_day = ?
     WHERE id = ? AND gift_day IS NOT ? RETURNING id`,
    coins, streak, streak, dayOf(now), id, dayOf(now)
  );
  if (!done.length) return null;
  const item = CHEST[streak] && (await give(id, ...CHEST[streak])) ? CHEST[streak] : null;
  return { coins, streak, ...(item && { item: nameOf(...item) }) };
}
// Keyingi sandiqgacha: { day, item } yoki null (hammasi olingan).
const chestAfter = (streak) => {
  const day = Object.keys(CHEST).map(Number).find((d) => d > streak);
  return day ? { day, item: nameOf(...CHEST[day]), type: CHEST[day][0], key: CHEST[day][1] } : null;
};

// ---------- Do'kon ----------

const known = (type, key) => Object.hasOwn(ITEMS, type) && Object.hasOwn(ITEMS[type].list, key);
const owns = (u, type, key) => ITEMS[type].list[key][1] === 0 || (u.items || '').split('|').includes(`${type}:${key}`);
const wearing = (u, type) => u[`skin_${type}`] || Object.keys(ITEMS[type].list)[0];

const NOUN = { frame: 'ramkasi', back: 'karta orqasi', felt: 'karta stoli' };
const nameOf = (type, key) => `«${ITEMS[type].list[key][0]}» ${NOUN[type]}`;
// Sovgʻa bezak: darrov taqib ham qoʻyiladi. Oldin olgan boʻlsa false.
async function give(id, type, key) {
  const tag = `${type}:${key}|`;
  return (await db.all(
    `UPDATE oyin_users SET items = COALESCE(items, '') || ?1, skin_${type} = ?2 WHERE id = ?3 AND instr('|' || COALESCE(items, ''), '|' || ?1) = 0 RETURNING id`, tag, key, id
  )).length > 0;
}

// Natija: 'ok' | 'own' | 'poor' | 'rare' (sotilmaydi) | 'unknown'
async function buy(id, type, key) {
  if (!known(type, key)) return 'unknown';
  if (owns(await db.getUser(id), type, key)) return 'own';
  const price = ITEMS[type].list[key][1];
  if (price === null) return 'rare';
  const tag = `${type}:${key}|`;
  const done = await db.all(
    `UPDATE oyin_users SET coins = coins - ?1, items = COALESCE(items, '') || ?2, skin_${type} = ?3
     WHERE id = ?4 AND coins >= ?1 AND instr('|' || COALESCE(items, ''), '|' || ?2) = 0 RETURNING id`,
    price, tag, key, id
  );
  return done.length ? 'ok' : 'poor';
}

async function wear(id, type, key) {
  if (!known(type, key) || !owns(await db.getUser(id), type, key)) return false;
  await db.setUser(id, { [`skin_${type}`]: key });
  return true;
}

// ---------- Haftalik liga ----------

const board = (week, limit = 10) =>
  db.all(
    `SELECT u.id, u.name, u.xp, l.points FROM oyin_league l JOIN oyin_users u ON u.id = l.user_id AND u.banned = 0
     WHERE l.week = ? ORDER BY l.points DESC, l.updated, u.id LIMIT ?`,
    week, limit
  );

async function league(id, now = Date.now()) {
  const week = weekOf(now);
  const [rows, mine] = await Promise.all([board(week), db.one('SELECT points, updated FROM oyin_league WHERE week = ? AND user_id = ?', week, id)]);
  // Oʻrnim: mendan oldingilar soni. Butun jadval oʻqilmaydi.
  const above = mine && (await db.one(
    `SELECT COUNT(*) AS n FROM oyin_league WHERE week = ?1 AND points >= ?2
       AND (points > ?2 OR updated < ?3 OR (updated = ?3 AND user_id < ?4)) AND user_id NOT IN (SELECT id FROM oyin_users WHERE banned = 1)`,
    week, mine.points, mine.updated, id
  )).n;
  return {
    rows: rows.map((r, i) => ({ place: i + 1, name: r.name, icon: level(r.xp).icon, points: r.points, me: r.id === id })),
    mine: mine ? { place: above + 1, points: mine.points } : null,
    ends: dayStart(week) + 7 * DAY_MS, prizes: PRIZES,
  };
}

// Tugagan haftalarni yakunlaydi: sovrin va e'lon. Bitta tranzaksiya - ikki marta berilmaydi.
async function closeWeeks(announce, now = Date.now()) {
  const weeks = await db.all(
    'SELECT DISTINCT week FROM oyin_league WHERE week < ? AND week NOT IN (SELECT week FROM oyin_weeks) ORDER BY week',
    weekOf(now)
  );
  for (const { week } of weeks) {
    const rows = await board(week);
    await db.batch([
      { sql: 'INSERT INTO oyin_weeks (week, winner) VALUES (?, ?)', args: [week, rows[0]?.id ?? null] },
      ...rows.slice(0, PRIZES.length).map((r, i) => ({ sql: 'UPDATE oyin_users SET coins = coins + ? WHERE id = ?', args: [PRIZES[i], r.id] })),
    ]);
    if (rows.length) await announce(rows, PRIZES);
  }
}

// ---------- Nishonlar ----------

async function badges(u) {
  const { n: crowns } = await db.one('SELECT COUNT(*) AS n FROM oyin_tours WHERE champion = ?', u.id);
  const { n: cups } = await db.one('SELECT COUNT(*) AS n FROM oyin_weeks WHERE winner = ?', u.id);
  const { n: kinds } = await db.one(
    "SELECT COUNT(DISTINCT kind) AS n FROM oyin_games WHERE status = 'done' AND (white = ?1 OR black = ?1)", u.id
  );
  const { n: masters } = await db.one('SELECT COALESCE(MAX(step), 0) AS n FROM oyin_ustoz WHERE user_id = ?', u.id);
  return [
    ['🎯', 'Birinchi gʻalaba', u.wins, 1], ['🏅', '10 ta gʻalaba', u.wins, 10], ['🎖', '50 ta gʻalaba', u.wins, 50], ['💯', '100 ta gʻalaba', u.wins, 100],
    ['🔥', '7 kun ketma-ket kirish', u.best_streak, 7], ['🌋', '30 kun ketma-ket kirish', u.best_streak, 30],
    ['🎮', '5 xil oʻyin oʻynash', kinds, 5], ['👑', 'Kun chempioni', crowns, 1], ['🏆', 'Hafta gʻolibi', cups, 1],
    ['🗺', 'Gʻolib viloyat safida', await viloyat.wins(u.id), 1], ['🧗', '10 ta ustozni yengish', masters, 10], ['🥋', '20 ta ustozni yengish', masters, 20],
  ].map(([icon, title, have, need]) => ({ icon, title, have: Math.min(have, need), need, got: have >= need }));
}

// ---------- Ilova uchun API ----------

function methods(fail) {
  const club = async (id) => {
    const u = await db.getUser(id);
    const next = nextStreak(u);
    return {
      coins: u.coins, level: level(u.xp), streak: next ? next - 1 : u.streak, claim: next > 0, gifts: GIFT, chest: chestAfter(next ? next - 1 : u.streak),
      shop: Object.entries(ITEMS).map(([type, { title, list }]) => ({
        type, title,
        list: Object.entries(list).map(([key, [name, price, from]]) => ({ key, name, price, from, own: owns(u, type, key), on: wearing(u, type) === key })),
      })),
      league: await league(id), badges: await badges(u), limits: { games: DAILY_GAMES, win: PAY.win, robot: ROBOT_PAY.win },
    };
  };
  return {
    club: (me) => club(me.id),
    async claim(me) {
      const got = (await claim(me.id)) || fail("Bugungi sovg'ani olgansiz. Ertaga yana keling!");
      return { got, club: await club(me.id) };
    },
    async buyskin(me, { type, key }) {
      const state = await buy(me.id, type, key);
      if (state === 'unknown') fail('Bunday buyum yoʻq.');
      if (state === 'rare') fail('Bu bezak sotilmaydi: uni yutib olasiz.');
      if (state === 'poor') fail('Tanga yetmaydi. Oʻynab yoki kunlik sovgʻadan yigʻing.');
      if (state === 'own') await wear(me.id, type, key);
      return { club: await club(me.id) };
    },
    async wear(me, { type, key }) {
      if (!(await wear(me.id, type, key))) fail('Avval sotib oling.');
      return { club: await club(me.id) };
    },
  };
}

module.exports = { CHEST, chestAfter, give, nameOf, dayStart, MIN_MOVES, oftenTogether, sat, DAY_MS, dayOf, weekOf, level, pay, game, text, claim, nextStreak, giftFor, buy, wear, wearing, board, league, closeWeeks, badges, methods, PAY, ROBOT_PAY };
