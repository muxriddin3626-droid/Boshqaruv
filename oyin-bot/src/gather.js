// "Birga oʻynaymiz": har kuni bir vaqtda hamma bitta oʻyinga yigʻiladi, shunda jonli raqib koʻp boʻladi.
// Xabar kuniga bitta. Ketma-ket 3 kun javobsiz qolgan yoki takliflarni oʻchirgan odamga bormaydi.
const db = require('./db');
const call = require('./call');
const friends = require('./friends');
const live = require('./live');
const party = require('./party');
const rewards = require('./rewards');

const START = /^\d\d:\d\d$/.test(process.env.GATHER_START || '') ? process.env.GATHER_START : '20:00';
const LATE_MS = 10 * 60 * 1000; // bot shu paytda oʻchib yongan boʻlsa ham ulguradi
const LAST_MS = 30 * 60 * 1000;
const WAIT_MS = 60 * 1000; // shu vaqtda bugungi oʻyin stoli odamlarni uzoqroq kutadi
const MISSES = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
const SETTING = 'gather_day';
const GAMES = [['bomba', 4], ['shar', 8], ['tank', 4], ['kontra', 6], ['ilon', 4], ['kubik', 4], ['poyga', 4], ['avto', 4], ['meva', 4], ['kafe', 4], ['mushuk', 4], ['yashirin', 4], ['makiyaj', 4]];

const dayOf = (ms) => new Date(ms + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
const startOf = (day) => Date.parse(`${day}T${START}:00+05:00`);
const gameOf = (day) => GAMES[Math.round(Date.parse(day) / DAY_MS) % GAMES.length];

// Bugungi yigʻilish ketyaptimi? Boʻlsa, uning oʻyini.
function now(at = Date.now()) {
  const day = dayOf(at);
  return at >= startOf(day) && at < startOf(day) + LAST_MS ? gameOf(day) : null;
}
party.setWait((t) => {
  const today = now();
  return today && t.kind === today[0] && t.size === today[1] ? WAIT_MS : 0;
});

// Uzoq kirmagan odamga chaqiruv oʻrniga bitta "sizsiz zerikdik" boradi, umrida bir marta.
const AWAY_MS = 3 * DAY_MS;
const BACK = 50;
const away = (u, at) => u.last_seen > 0 && at - u.last_seen >= AWAY_MS && u.back_at === 0;
const list = async (at) =>
  (await db.all('SELECT * FROM oyin_users WHERE id > 0 AND banned = 0 AND gone = 0 AND call_off = 0 AND step IS NULL'))
    .filter((u) => u.gather_miss < MISSES || away(u, at));
// Bu ustundan oldingi odamlar bugun kirgan deb olinadi, hammaga birdan xabar ketmasin.
const init = () => db.run('UPDATE oyin_users SET last_seen = ? WHERE last_seen = 0', Date.now());

// Qaytgan odamning sovgʻasi. Natija: tanga yoki null (olingan).
const welcome = async (id) =>
  (await db.all('UPDATE oyin_users SET coins = coins + ?, back_at = -1 WHERE id = ? AND back_at > 0 RETURNING id', BACK, id)).length ? BACK : null;

// Olinmagan kunlik sovgʻa: { days - uzilmagan kunlar, coins }.
function gift(u, at) {
  const n = rewards.nextStreak(u, at);
  return n ? { days: n - 1, coins: rewards.giftFor(n) } : null;
}

// say(id, kind, size, { gift, back }) - xabarni bot yuboradi. Natija: nechta odamga yuborildi yoki null (hali vaqti emas).
async function tick(say, at = Date.now(), pause = 60) {
  const day = dayOf(at);
  if (at < startOf(day) || at >= startOf(day) + LATE_MS) return null;
  if ((await db.one('SELECT value FROM oyin_settings WHERE key = ?', SETTING))?.value === day) return null;
  await db.run('INSERT OR REPLACE INTO oyin_settings (key, value) VALUES (?, ?)', SETTING, day);
  const [kind, size] = gameOf(day);
  let n = 0;
  for (const u of await list(at)) {
    const { id } = u;
    const back = away(u, at);
    if (friends.playing(id) || live.partnerOf(id)) continue;
    call.rest(id); // shu soatda yana alohida "oʻynaysizmi?" bormasin
    await db.run('UPDATE oyin_users SET gather_miss = gather_miss + 1, back_at = CASE WHEN ? THEN ? ELSE back_at END WHERE id = ?', back ? 1 : 0, at, id);
    if (await say(id, kind, size, { gift: gift(u, at), back })) n++;
    await new Promise((r) => setTimeout(r, pause)); // Telegram cheklovi: soniyasiga 30 xabar
  }
  return n;
}

module.exports = { START, BACK, init, welcome, tick, now, gameOf };
