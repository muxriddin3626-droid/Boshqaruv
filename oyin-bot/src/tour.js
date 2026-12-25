// Kechki turnir: belgilangan vaqt davomida bo'sh qatnashchilar uzluksiz
// juftlanadi. G'alaba 2 ochko, durang 1. Odam chiqmasa kompyuter raqib qo'shiladi,
// uni yutish 1 ochko (odam bilan o'ynash foydaliroq bo'lsin). Ochkolar o'yinlar jadvalidan
// hisoblanadi, shuning uchun server qayta ishga tushsa ham yo'qolmaydi.
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const robot = require('./robot');

const START = /^\d\d:\d\d$/.test(process.env.TOUR_START || '') ? process.env.TOUR_START : '21:00';
const MINUTES = Number(process.env.TOUR_MINUTES) || 45;
const REMIND_MS = 15 * 60 * 1000;
const CLOCK_MS = 3 * 60 * 1000;
const AGAIN_MS = 20 * 1000; // shu vaqt ichida boshqa raqib chiqmasa, o'sha odam bilan yana
const ROBOT_MS = 30 * 1000; // hech kim o'ynamayotgan bo'lsa
const ROBOT_BUSY_MS = 90 * 1000; // kimdir o'ynayapti - bo'shashini biroz ko'proq kutamiz
const DAY_MS = 24 * 60 * 60 * 1000;
const TASHKENT_MS = 5 * 60 * 60 * 1000;

const lastGame = new Map(); // id -> { rival, at }

const freeSince = new Map(); // id -> raqib kuta boshlagan vaqti

const dayOf = (ms) => new Date(ms + TASHKENT_MS).toISOString().slice(0, 10);
const startOf = (day) => Date.parse(`${day}T${START}:00+05:00`);
const endOf = (day) => startOf(day) + MINUTES * 60 * 1000;
const kindOf = (day) => (Math.round(Date.parse(day) / DAY_MS) % 2 ? 'checkers' : 'chess');

// Hozir ketayotgan yoki eng yaqin turnir kuni.
function currentDay(now = Date.now()) {
  const today = dayOf(now);
  return now < endOf(today) ? today : dayOf(now + DAY_MS);
}

// Turnir ayni paytda ketayotgan bo'lsa, uning kuni.
const liveDay = (now = Date.now()) => (now >= startOf(dayOf(now)) && now < endOf(dayOf(now)) ? dayOf(now) : null);

let ensured = null;
async function ensure(day) {
  if (ensured === day) return;
  await db.run('INSERT OR IGNORE INTO oyin_tours (day, kind) VALUES (?, ?)', day, kindOf(day));
  ensured = day;
}

async function info(userId, now = Date.now()) {
  const day = currentDay(now);
  await ensure(day);
  const me = await db.one('SELECT active FROM oyin_tour_players WHERE day = ? AND user_id = ?', day, userId);
  const { n } = await db.one('SELECT COUNT(*) AS n FROM oyin_tour_players WHERE day = ?', day);
  return { day, kind: kindOf(day), live: now >= startOf(day), today: day === dayOf(now), joined: Boolean(me?.active), count: n };
}

async function join(userId, now = Date.now()) {
  const day = currentDay(now);
  await ensure(day);
  await db.run(
    `INSERT INTO oyin_tour_players (day, user_id) VALUES (?, ?)
     ON CONFLICT(day, user_id) DO UPDATE SET active = 1`,
    day, userId
  );
  return info(userId, now);
}

const pause = (day, userId) =>
  db.run('UPDATE oyin_tour_players SET active = 0 WHERE day = ? AND user_id = ?', day, userId);

const leave = (userId, now = Date.now()) => pause(currentDay(now), userId);

const table = (day) =>
  db.all(
    `SELECT u.id, u.name, p.active,
       COALESCE(SUM(CASE WHEN g.id IS NULL THEN 0
         WHEN min(g.white, g.black) < 0 THEN g.winner IS NOT NULL AND (g.winner = 'w') = (g.white = u.id)
         WHEN g.winner IS NULL THEN 1
         WHEN (g.winner = 'w') = (g.white = u.id) THEN 2 ELSE 0 END), 0) AS points,
       COALESCE(SUM(min(g.white, g.black) > 0 AND g.winner IS NOT NULL AND (g.winner = 'w') = (g.white = u.id)), 0) AS wins,
       COALESCE(SUM(min(g.white, g.black) > 0), 0) AS humans,
       COUNT(g.id) AS games
     FROM oyin_tour_players p JOIN oyin_users u ON u.id = p.user_id AND u.banned = 0
     LEFT JOIN oyin_games g ON g.tour = p.day AND g.status = 'done' AND (g.white = u.id OR g.black = u.id)
     WHERE p.day = ? GROUP BY u.id ORDER BY points DESC, wins DESC, games ASC, u.id`,
    day
  );

const pair = lobby.locked(async (day, now) => {
  const players = (await table(day)).filter((p) => p.active);
  const free = players.filter((p) => !games.activeOf(p.id));
  const waiting = new Set(free.map((p) => p.id));
  for (const id of freeSince.keys()) if (!waiting.has(id)) freeSince.delete(id);
  for (const id of waiting) if (!freeSince.has(id)) freeSince.set(id, now);

  const options = { tour: day, clockMs: CLOCK_MS };
  while (free.length > 1) {
    const a = free.shift();
    for (let i = 0; i < free.length; i++) {
      const b = free[i];
      const last = lastGame.get(a.id);
      if (last?.rival === b.id && Date.now() - last.at < AGAIN_MS) continue;
      if (await db.blocked(a.id, b.id)) continue;
      free.splice(i, 1);
      await lobby.begin(kindOf(day), a.id, b.id, options);
      break;
    }
  }

  const limit = players.some((p) => games.activeOf(p.id)) ? ROBOT_BUSY_MS : ROBOT_MS;
  for (const id of waiting) {
    if (games.activeOf(id)) {
      freeSince.delete(id); // hozirgina o'yin topdi
      continue;
    }
    if (now - freeSince.get(id) < limit) continue;
    const user = await db.getUser(id);
    await lobby.begin(kindOf(day), id, robot.forRating(user[kindOf(day)]), options);
    freeSince.delete(id);
  }
});

games.events.on('end', (g) => {
  if (!g.tour) return;
  const { w, b } = g.players;
  lastGame.set(w, { rival: b, at: Date.now() });
  lastGame.set(b, { rival: w, at: Date.now() });
});

const setStatus = (day, status, champion = null) =>
  db.run('UPDATE oyin_tours SET status = ?, champion = ? WHERE day = ?', status, champion, day);

// say: { remind(t, ids), start(t, ids), final(t, table, champion) } - xabarlarni bot yuboradi.
async function tick(say, now = Date.now()) {
  await ensure(currentDay(now));
  for (const t of await db.all("SELECT * FROM oyin_tours WHERE status != 'done' ORDER BY day")) {
    const start = startOf(t.day);
    const joined = async () =>
      (await db.all('SELECT user_id FROM oyin_tour_players WHERE day = ? AND active = 1', t.day)).map((r) => r.user_id);

    if (now >= endOf(t.day)) {
      if (games.tourBusy(t.day)) continue; // oxirgi o'yinlar tugashini kutamiz
      const rows = await table(t.day);
      // Faqat kompyuter bilan o'ynalgan kunda chempion bo'lmaydi.
      const champion = rows.some((r) => r.humans) && rows[0].points > 0 ? rows[0] : null;
      await setStatus(t.day, 'done', champion?.id ?? null);
      lastGame.clear();
      freeSince.clear();
      if (rows.length) await say.final(t, rows, champion);
    } else if (now >= start) {
      if (t.status !== 'live') {
        await setStatus(t.day, 'live');
        await say.start(t, await joined());
      }
      await pair(t.day, now);
    } else if (t.status === 'open' && now >= start - REMIND_MS) {
      await setStatus(t.day, 'reminded');
      const ids = new Set(await joined());
      const fans = await db.all('SELECT id FROM oyin_users WHERE tour_notify = 1 AND banned = 0 AND gone = 0');
      await say.remind(t, [...ids], fans.map((r) => r.id).filter((id) => !ids.has(id)));
    }
  }
}

const crowns = async (userId) => (await db.one('SELECT COUNT(*) AS n FROM oyin_tours WHERE champion = ?', userId)).n;

module.exports = { START, MINUTES, info, join, pause, leave, table, tick, crowns, currentDay, liveDay };
