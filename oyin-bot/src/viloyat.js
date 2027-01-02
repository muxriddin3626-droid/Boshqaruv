// Viloyatlar jangi: har kimning oʻyini viloyatiga ochko beradi, hafta oxirida eng koʻp yiqqan viloyat yutadi.
// Viloyat shu yerda alohida tanlanadi (area): tanishuv anketasiga va u yerdagi tartibga taʼsir qilmaydi.
const db = require('./db');
const region = require('./region');

const LIST = region.LIST.filter((x) => x !== 'Boshqa davlat');
const PRIZES = [300, 200, 100];
const REST = 50; // gʻolib viloyatdan 4-10-oʻrin
const LEAST = 3; // sovrin va nishon uchun kamida shuncha ochko

// Ochko anketadagi viloyatga ham boradi, lekin odamning ismi faqat oʻzi tanlasa roʻyxatda chiqadi.
const of = (u) => u.area || (LIST.includes(u.region) ? u.region : null);

async function add(u, week, points, now) {
  const where = of(u);
  if (!where) return;
  await db.run(
    `INSERT INTO oyin_jang (week, user_id, region, points, updated) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(week, user_id, region) DO UPDATE SET points = points + ?4, updated = ?5`, week, u.id, where, points, now
  );
}

// Jami ochko boʻyicha; teng boʻlsa, oldinroq yetgani yuqorida.
const totals = (week) =>
  db.all(
    `SELECT j.region, SUM(j.points) AS points, COUNT(*) AS people FROM oyin_jang j JOIN oyin_users u ON u.id = j.user_id AND u.banned = 0
     WHERE j.week = ? GROUP BY j.region ORDER BY points DESC, MAX(j.updated)`, week
  );
const heroes = (week, where, open) =>
  db.all(
    `SELECT u.id, u.name, u.xp, j.points FROM oyin_jang j JOIN oyin_users u ON u.id = j.user_id AND u.banned = 0
     WHERE j.week = ?1 AND j.region = ?2 ${open ? 'AND u.area IS NOT NULL' : ''} ORDER BY j.points DESC, j.updated LIMIT 10`, week, where
  );

async function view(me, now = Date.now()) {
  const { weekOf, dayStart, DAY_MS } = require('./rewards'); // aylanma bogʻlanish: rewards ochko uchun shu faylga tayanadi
  const week = weekOf(now);
  const mine = of(me);
  const rows = await totals(week);
  const board = [...rows, ...LIST.filter((x) => !rows.some((r) => r.region === x)).map((x) => ({ region: x, points: 0, people: 0 }))];
  const my = mine && (await db.one('SELECT points FROM oyin_jang WHERE week = ? AND user_id = ? AND region = ?', week, me.id, mine));
  const last = await db.one('SELECT week, region FROM oyin_jang_weeks WHERE region IS NOT NULL ORDER BY week DESC LIMIT 1');
  return {
    list: LIST, chosen: me.area || null, mine, ends: dayStart(week) + 7 * DAY_MS, prizes: [...PRIZES, REST], least: LEAST, last: last?.region || null, my: my?.points || 0,
    board: board.map(({ region: name, points, people }, i) => ({ place: i + 1, name, points, people })),
    heroes: mine ? (await heroes(week, mine, true)).slice(0, 5).map((r) => ({ name: r.name, points: r.points, me: r.id === me.id })) : [],
  };
}

async function choose(me, name) {
  if (!LIST.includes(name)) return false;
  await db.setUser(me.id, { area: name });
  return true;
}

// Tugagan haftalar: sovrin bir marta beriladi. say({ region, rows: [{id, prize, place}], top }) - eʼlon.
async function close(say, now = Date.now()) {
  const { weekOf } = require('./rewards');
  const weeks = await db.all('SELECT DISTINCT week FROM oyin_jang WHERE week < ? AND week NOT IN (SELECT week FROM oyin_jang_weeks) ORDER BY week', weekOf(now));
  for (const { week } of weeks) {
    const table = await totals(week);
    const first = table[0]?.region || null;
    const best = first ? (await heroes(week, first)).filter((r) => r.points >= LEAST) : [];
    const won = best.map((r, i) => ({ id: r.id, place: i + 1, prize: PRIZES[i] || REST }));
    await db.batch([
      { sql: 'INSERT INTO oyin_jang_weeks (week, region) VALUES (?, ?)', args: [week, first] },
      ...won.map((r) => ({ sql: 'UPDATE oyin_users SET coins = coins + ? WHERE id = ?', args: [r.prize, r.id] })),
    ]);
    if (!first) continue;
    const people = await db.all(
      `SELECT j.user_id AS id, j.region, SUM(j.points) AS points FROM oyin_jang j JOIN oyin_users u ON u.id = j.user_id AND u.banned = 0 AND u.gone = 0 AND u.call_off = 0
       WHERE j.week = ? GROUP BY j.user_id`, week
    );
    await say({ first, table, people: people.map((p) => ({ ...p, prize: won.find((w) => w.id === p.id)?.prize || 0, place: table.findIndex((t) => t.region === p.region) + 1 })) });
  }
}

// Nechta haftada gʻolib viloyat safida boʻlgan (nishon uchun).
const wins = async (userId) =>
  (await db.one('SELECT COUNT(*) AS n FROM oyin_jang j JOIN oyin_jang_weeks w ON w.week = j.week AND w.region = j.region WHERE j.user_id = ? AND j.points >= ?', userId, LEAST)).n;

const methods = (fail) => ({
  jang: (me) => view(me),
  async jangtanla(me, { name }) {
    if (!(await choose(me, name))) fail('Viloyatni roʻyxatdan tanlang.');
    return view(await db.getUser(me.id));
  },
});

module.exports = { LIST, PRIZES, REST, LEAST, of, add, totals, view, choose, close, wins, methods };
