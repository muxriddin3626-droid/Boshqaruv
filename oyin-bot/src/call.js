// Kimdir raqib qidirsa, shu o'yinni yoqtiradigan onlayn odamlarga "o'ynaysizmi?" degan taklif boradi.
// Kim nimani yoqtirishi oyin_tastes da: har bir boshlangan o'yin bitta qo'shiladi. Davra o'yinlari "p:" bilan yoziladi.
const crypto = require('crypto');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const party = require('./party');
const friends = require('./friends');
const live = require('./live');
const tour = require('./tour');

const ONLINE_MS = 15 * 60 * 1000; // botda yoki ilovada oxirgi marta ko'ringan vaqti
const GAP_MS = 30 * 60 * 1000; // bitta odamga takliflar orasi
const REST_MS = 60 * 60 * 1000; // "Hozir emas" degan odamga shuncha vaqt yozilmaydi
const MAX = 10;

const calls = new Map(); // kod -> { code, host, kind, table, sent: Map(id -> xabar), closed }
const quietUntil = new Map(); // bazada ham turadi: bot qayta ishga tushsa odam yana bezovta qilinmasin
function hush(id, ms) {
  const until = Date.now() + ms;
  quietUntil.set(id, until);
  db.setUser(id, { call_quiet: until }).catch((e) => console.error('Taklif vaqti saqlanmadi:', e.message));
}
let say = { ask: async () => null, over: () => {} };

async function init() {
  for (const u of await db.all('SELECT id, call_quiet FROM oyin_users WHERE call_quiet > ?', Date.now())) quietUntil.set(u.id, u.call_quiet);
  if (!(await db.one('SELECT 1 FROM oyin_tastes LIMIT 1'))) {
    // Birinchi ishga tushish: shu paytgacha o'ynalgan o'yinlardan.
    await db.run(`INSERT INTO oyin_tastes (user_id, kind, n)
      SELECT id, kind, COUNT(*) FROM (
        SELECT white AS id, kind FROM oyin_games UNION ALL SELECT black, kind FROM oyin_games
        UNION ALL SELECT j.value, 'p:' || p.kind FROM oyin_parties p, json_each(p.seats) j
      ) WHERE id > 0 GROUP BY id, kind`);
  }
}

const played = (ids, kind) => {
  const list = ids.filter((id) => id > 0).map((id) => ({
    sql: 'INSERT INTO oyin_tastes (user_id, kind, n) VALUES (?, ?, 1) ON CONFLICT(user_id, kind) DO UPDATE SET n = n + 1', args: [id, kind],
  }));
  if (list.length) db.batch(list).catch((e) => console.error('Qiziqish saqlanmadi:', e.message));
};

const busy = (id) => friends.playing(id) || Boolean(live.partnerOf(id));

// Taklif boradigan odamlar: shu o'yinni ko'p o'ynaganlar oldinda, keyin hali hech narsa o'ynamagan yangilar.
async function fans(host, kind, adult, now = Date.now()) {
  const ids = friends.recent(ONLINE_MS).filter((id) => id !== host && !busy(id) && (quietUntil.get(id) || 0) <= now);
  if (!ids.length) return [];
  const rows = await db.all(
    `SELECT u.* FROM oyin_users u LEFT JOIN oyin_tastes t ON t.user_id = u.id AND t.kind = ?1
     WHERE (t.n IS NOT NULL OR NOT EXISTS (SELECT 1 FROM oyin_tastes x WHERE x.user_id = u.id)) AND u.banned = 0 AND u.gone = 0 AND u.call_off = 0 AND u.step IS NULL
       AND u.id IN (SELECT value FROM json_each(?2))
       AND NOT EXISTS (SELECT 1 FROM oyin_queue q WHERE q.user_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM oyin_tour_players p WHERE p.day = ?4 AND p.user_id = u.id AND p.active = 1)
       AND NOT EXISTS (SELECT 1 FROM oyin_blocks b WHERE (b.from_id = ?3 AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?3))
     ORDER BY COALESCE(t.n, 0) DESC LIMIT 50`,
    kind, JSON.stringify(ids), host, tour.liveDay(now) || ''
  );
  return rows.filter((u) => !adult || db.isAdult(u)).slice(0, MAX);
}

async function seek(host, kind, table = null) {
  const list = await fans(host, table ? `p:${kind}` : kind, table?.rules.adult);
  const me = list.length && (await db.getUser(host));
  if (!me || me.banned) return;
  // Shu orada raqib topilgan yoki qidiruv to'xtatilgan bo'lishi mumkin. Javob berishga ulgursin deb robot kechroq keladi.
  if (!(await (table ? party.hold(table) : lobby.hold(host, kind)))) return;
  const c = { code: crypto.randomBytes(8).toString('hex'), host, kind, table, sent: new Map(), closed: false };
  calls.set(c.code, c);
  await Promise.all(list.map(async (u) => {
    if ((quietUntil.get(u.id) || 0) > Date.now()) return; // boshqa taklif ayni paytda ketdi
    hush(u.id, GAP_MS);
    c.sent.set(u.id, null);
    const m = await say.ask(u.id, c);
    if (!m) return c.sent.delete(u.id);
    if (c.closed) say.over(u.id, m.message_id, c);
    else if (c.sent.has(u.id)) c.sent.set(u.id, m.message_id);
  }));
}
const start = (...args) => seek(...args).catch((e) => console.error('Taklif yuborilmadi:', e.message));

// Qidiruv tugadi: javob bermaganlarning xabaridagi tugmalar eskirib qolmasin.
function close(match) {
  for (const c of [...calls.values()]) {
    if (!match(c)) continue;
    c.closed = true;
    calls.delete(c.code);
    for (const [id, message] of c.sent) if (message) say.over(id, message, c);
  }
}

// Taklifga javob. Natija: taklif yoki null (eskirgan yoki bu odamga yuborilmagan).
function take(id, code) {
  const c = calls.get(code);
  return c?.sent.delete(id) ? c : null;
}
const rest = (id) => hush(id, REST_MS);

lobby.events.on('wait', (id, kind) => start(id, kind));
lobby.events.on('stop', (id) => close((c) => c.host === id && !c.table));
games.events.on('start', (g) => {
  const ids = Object.values(g.players);
  if (!g.tour) played(ids, g.kind);
  close((c) => !c.table && ids.includes(c.host));
});
party.events.on('wait', (t, id) => start(id, t.kind, t));
party.events.on('update', (t) => t.status !== 'open' && calls.size && close((c) => c.table === t));
party.events.on('start', (t) => played(t.seats, `p:${t.kind}`));

module.exports = { init, take, rest, fans, setSay: (x) => (say = x) };
