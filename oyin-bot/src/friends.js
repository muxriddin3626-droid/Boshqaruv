// Do'stlar: so'rov, ro'yxat, o'yinga chaqirish va taklif havolasi uchun sovg'a.
// oyin_friends: from_id -> to_id, ok = 1 (so'ragan), 0 (rad etilgan). Ikki tomonda ham 1 bo'lsa - do'st.
const { EventEmitter } = require('events');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const party = require('./party');
const rewards = require('./rewards');
const { KINDS } = require('./rules');
const { figure } = require('./gender');
const { seal, unseal } = require('./secret');

const MAX = 200;
const ONLINE_MS = 5 * 60 * 1000;
const NEW_MS = 10 * 60 * 1000; // shu vaqt ichida yaratilgan hisob "yangi kelgan" sanaladi
const CALL_MS = 60 * 1000; // bitta do'stni qayta chaqirish oralig'i
const REF = { host: 100, guest: 50, daily: 10 }; // kuniga shuncha do'st uchun sovg'a beriladi

const events = new EventEmitter(); // 'call' (id), 'ref' (mehmon, mezbon, mezbonga berilgan tanga)
const seen = new Map();
const calls = new Map();

const saved = new Map(); // bazaga soatiga bir marta yoziladi
function touch(id) {
  const now = Date.now();
  seen.set(id, now);
  if (now - (saved.get(id) || 0) < 60 * 60 * 1000) return;
  saved.set(id, now);
  db.run('UPDATE oyin_users SET last_seen = ?, gather_miss = 0 WHERE id = ?', now, id).catch((e) => console.error('Kirgan vaqti yozilmadi:', e.message));
}
const forget = (id) => seen.delete(id);
const online = (id) => Date.now() - (seen.get(id) || 0) < ONLINE_MS;
const recent = (ms) => [...seen].filter(([, at]) => Date.now() - at < ms).map(([id]) => id);
const playing = (id) => Boolean(games.activeOf(id) || party.activeOf(id));

const PAIR = `oyin_friends a JOIN oyin_friends b ON b.from_id = a.to_id AND b.to_id = a.from_id AND b.ok = 1
  JOIN oyin_users u ON u.id = a.to_id AND u.banned = 0
  WHERE a.from_id = ?1 AND a.ok = 1 AND NOT EXISTS (SELECT 1 FROM oyin_blocks x
    WHERE (x.from_id = ?1 AND x.to_id = u.id) OR (x.from_id = u.id AND x.to_id = ?1))`;

const list = (id) => db.all(`SELECT u.* FROM ${PAIR} ORDER BY u.name COLLATE NOCASE LIMIT ${MAX}`, id);
const are = async (a, b) => Boolean(await db.one(`SELECT 1 FROM ${PAIR} AND u.id = ?2`, a, b));
const requests = (id) =>
  db.all(
    `SELECT u.* FROM oyin_friends a JOIN oyin_users u ON u.id = a.from_id AND u.banned = 0
     WHERE a.to_id = ?1 AND a.ok = 1 AND NOT EXISTS (SELECT 1 FROM oyin_friends b WHERE b.from_id = ?1 AND b.to_id = a.from_id)
       AND NOT EXISTS (SELECT 1 FROM oyin_blocks x WHERE (x.from_id = ?1 AND x.to_id = u.id) OR (x.from_id = u.id AND x.to_id = ?1))
     ORDER BY a.created_at DESC LIMIT 30`,
    id
  );

const put = (from, to, ok) => ({
  sql: 'INSERT INTO oyin_friends (from_id, to_id, ok, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(from_id, to_id) DO UPDATE SET ok = ?3',
  args: [from, to, ok, Date.now()],
});

// Natija: 'friends' | 'sent' (yangi so'rov, xabar berish kerak) | 'already' | 'full' | 'gone'
async function add(from, to) {
  const user = to > 0 && to !== from && (await db.getUser(to));
  if (!user || user.banned || (await db.blocked(from, to))) return 'gone';
  if (await are(from, to)) return 'already';
  const { n } = await db.one('SELECT COUNT(*) AS n FROM oyin_friends WHERE from_id = ? AND ok = 1', from);
  if (n >= MAX) return 'full';
  const theirs = await db.one('SELECT ok FROM oyin_friends WHERE from_id = ? AND to_id = ?', to, from);
  if (theirs) {
    // So'ragan edi yoki men rad etgan edim - endi o'zim qo'shyapman.
    if (theirs.ok) {
      await db.batch([put(from, to, 1)]);
      return 'friends';
    }
  }
  const [mine] = await db.all('INSERT INTO oyin_friends (from_id, to_id, ok, created_at) VALUES (?, ?, 1, ?) ON CONFLICT DO NOTHING RETURNING ok', from, to, Date.now());
  // Rad etgan odamga qayta so'rov ketmaydi, buni so'ragan odam bilmaydi.
  return mine ? 'sent' : 'already';
}

const asked = async (from, to) => Boolean(await db.one('SELECT 1 FROM oyin_friends WHERE from_id = ? AND to_id = ? AND ok = 1', from, to));

async function accept(me, from) {
  if (!(await asked(from, me)) || (await db.blocked(me, from))) return false;
  await db.batch([put(me, from, 1)]);
  return true;
}
// Rad etish yoki o'chirish: u menga qayta so'rov yubora olmaydi, men unga - ha.
const drop = (me, other) =>
  db.batch([
    { sql: 'DELETE FROM oyin_friends WHERE from_id = ? AND to_id = ?', args: [me, other] },
    { sql: 'UPDATE oyin_friends SET ok = 0 WHERE from_id = ? AND to_id = ?', args: [other, me] },
  ]);

// ---------- Taklif havolasi ----------

// Yangi odam havola orqali kirdi. Eski foydalanuvchi va o'z havolasi hisobga olinmaydi.
async function invited(user, hostId, close = false) {
  const host = hostId && hostId !== user.id && (await db.getUser(hostId));
  if (!host || host.banned || user.ref_by || user.created_at < Date.now() - NEW_MS) return null;
  const done = await db.all('UPDATE oyin_users SET ref_by = ? WHERE id = ? AND ref_by IS NULL RETURNING id', hostId, user.id);
  if (!done.length) return null;
  if (close) await db.batch([put(user.id, hostId, 1), put(hostId, user.id, 1)]);
  return host;
}

// Birinchi to'liq o'yindan keyin ikkalasiga tanga (soxta hisob ochib yig'ishga qarshi).
async function settle(id) {
  const day = rewards.dayOf();
  const [u] = await db.all('UPDATE oyin_users SET ref_day = ?, coins = coins + ? WHERE id = ? AND ref_by IS NOT NULL AND ref_day IS NULL RETURNING ref_by', day, REF.guest, id);
  if (!u) return;
  const { n } = await db.one('SELECT COUNT(*) AS n FROM oyin_users WHERE ref_by = ? AND ref_day = ?', u.ref_by, day);
  const coins = n > REF.daily ? 0 : REF.host;
  if (coins) await db.run('UPDATE oyin_users SET coins = coins + ? WHERE id = ?', coins, u.ref_by);
  events.emit('ref', id, u.ref_by, coins);
}

// ---------- Ilova uchun API ----------

function methods(fail, social) {
  const person = (u) => ({ id: seal(u.id), name: u.name, icon: rewards.level(u.xp).icon, figure: figure(u), frame: rewards.wearing(u, 'frame') });
  const state = (id) => (playing(id) ? 'play' : online(id) ? 'on' : 'off');
  async function all(me) {
    const [mine, asks] = [await list(me.id), await requests(me.id)];
    const { n } = await db.one('SELECT COUNT(*) AS n FROM oyin_users WHERE ref_by = ? AND ref_day IS NOT NULL', me.id);
    const t = party.activeOf(me.id);
    return {
      list: mine.map((u) => ({ ...person(u), state: state(u.id) })).sort((a, b) => 'on play off'.indexOf(a.state) - 'on play off'.indexOf(b.state)),
      asks: asks.map(person), link: social.link(`r_${seal(me.id)}`), invited: n, ref: REF,
      kinds: Object.keys(KINDS),
      tables: Object.entries(party.KINDS).map(([kind, { name, icon, sizes, usual }]) => ({ kind, name, icon, sizes, size: usual ?? sizes.at(-1) })),
      open: t?.status === 'open' ? { id: t.id, name: t.rules.name, icon: t.rules.icon } : null,
    };
  }
  const friend = async (me, { id }) => {
    const other = unseal(id);
    if (!other || !(await are(me.id, other))) fail('Bu odam doʻstlaringiz orasida yoʻq.');
    return other;
  };
  return {
    friends: all,
    async answer(me, { id, yes }) {
      const from = unseal(id);
      if (!from) fail('Topilmadi.');
      if (!yes) await drop(me.id, from);
      else if (await accept(me.id, from)) social.friendsNow(me, from);
      else fail('Bu soʻrov eskirgan.');
      return all(me);
    },
    async unfriend(me, body) {
      await drop(me.id, await friend(me, body));
      return all(me);
    },
    async challenge(me, body) {
      const id = await friend(me, body);
      const key = `${me.id}:${id}`;
      if (Date.now() - (calls.get(key) || 0) < CALL_MS) fail('Hozirgina chaqirdingiz. Bir daqiqadan keyin qayta urining.');
      if (games.activeOf(me.id)) fail("Avval boshlangan o'yiningizni tugating.");
      let t = party.activeOf(me.id);
      if (t?.status === 'active') fail("Avval boshlangan o'yiningizni tugating.");
      if (!t && Object.hasOwn(party.KINDS, body.table || '')) {
        if (!party.KINDS[body.table].sizes.includes(body.size)) fail('Necha kishilik stol?');
        t = (await party.create(me.id, body.table, body.size)).table;
      }
      if (!t && !Object.hasOwn(KINDS, body.kind || '')) fail("O'yinni tanlang.");
      if (calls.size > 5000) calls.clear();
      calls.set(key, Date.now());
      const sent = await (t ? social.callToTable(me, id, t) : social.callToGame(me, id, body.kind, await lobby.invite(me.id, body.kind)));
      if (!sent) fail('Xabar yetib bormadi: doʻstingiz botni toʻxtatgan.');
      events.emit('call', me.id);
      return { table: t?.id || null };
    },
  };
}

module.exports = { ONLINE_MS, events, REF, touch, forget, online, recent, playing, list, requests, are, add, accept, drop, invited, settle, methods };
