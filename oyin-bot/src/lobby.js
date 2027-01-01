// Raqib topish: navbat, do'stga havola va revansh. Hammasi bitta ketma-ket
// qulf ostida bajariladi - bir odam bir vaqtda ikki o'yinga tushib qolmaydi.
const crypto = require('crypto');
const { EventEmitter } = require('events');
const db = require('./db');
const games = require('./games');
const robot = require('./robot');

const ROBOT_WAIT_MS = 10 * 1000; // odam topilmasa, robot shundan keyin keladi
const INVITE_MS = 24 * 60 * 60 * 1000;

const events = new EventEmitter(); // 'wait' (id, kind) - navbatda qoldi, 'stop' (id)

let chain = Promise.resolve();
const locked = (fn) => (...args) => {
  const run = chain.then(() => fn(...args));
  chain = run.catch(() => {});
  return run;
};

const leaveQueue = (id) => db.run('DELETE FROM oyin_queue WHERE user_id = ?', id);

async function begin(kind, a, b, options) {
  await db.run('DELETE FROM oyin_queue WHERE user_id IN (?, ?)', a, b);
  return games.create(kind, a, b, options);
}

// Shu oʻyinni kutayotganlar, reytingi yaqini oldinda.
const rivalsOf = (me, kind) =>
  db.all(
    `SELECT u.id FROM oyin_queue q JOIN oyin_users u ON u.id = q.user_id
     WHERE q.kind = ? AND u.id != ? AND u.banned = 0
       AND NOT EXISTS (SELECT 1 FROM oyin_blocks b
         WHERE (b.from_id = ? AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?))
     ORDER BY abs(u.${kind} - ?), q.since LIMIT 1`,
    kind, me.id, me.id, me.id, me[kind]
  );

// Natija: 'playing' | 'waiting' | 'started'
const search = locked(async (userId, kind) => {
  if (games.activeOf(userId)) return 'playing';
  const me = await db.getUser(userId);
  const rivals = await rivalsOf(me, kind);
  if (rivals.length) {
    await begin(kind, userId, rivals[0].id);
    return 'started';
  }
  await db.run('INSERT OR REPLACE INTO oyin_queue VALUES (?, ?, ?)', userId, kind, Date.now());
  events.emit('wait', userId, kind);
  soon();
  return 'waiting';
});

const cancel = locked(async (id) => {
  await leaveQueue(id);
  events.emit('stop', id);
});

// Hali qidiryaptimi? more - jonli odamdan javob kutilyapti, robot shuncha kechroq keladi.
const hold = async (id, kind, more = 0) => {
  const waits = (await db.all('UPDATE oyin_queue SET since = since + ? WHERE user_id = ? AND kind = ? RETURNING user_id', more, id, kind)).length > 0;
  if (waits && more) soon(more);
  return waits;
};

// Taklifga rozi bo'lgan odamni aynan qidirgan odam bilan ulaydi. Natija: 'started' | 'playing' | 'late'
const meet = locked(async (userId, hostId, kind) => {
  if (games.activeOf(userId)) return 'playing';
  const waits = await db.one('SELECT 1 FROM oyin_queue WHERE user_id = ? AND kind = ?', hostId, kind);
  if (!waits || games.activeOf(hostId) || (await db.blocked(userId, hostId))) return 'late';
  await begin(kind, userId, hostId);
  return 'started';
});

// Robot bilan o'ynayotgan odam kelgan jonli raqibga rozi bo'ldi: robot o'yini yopiladi, yangisi 0 dan.
const swap = locked(async (g, guestId) => {
  const host = Object.values(g.players).find((id) => !games.isRobot(id));
  const waits = await db.one('SELECT 1 FROM oyin_queue WHERE user_id = ? AND kind = ?', guestId, g.kind);
  if (!waits || games.activeOf(guestId) || (await db.blocked(host, guestId)) || !['waiting', 'active'].includes(g.status) || games.activeOf(host) !== g) return false;
  await games.drop(g);
  await begin(g.kind, guestId, host);
  return true;
});

// Ikkalasi ham robot bilan o'ynayotgan edi va ikkalasi rozi bo'ldi.
const unite = locked(async (a, b) => {
  const [x, y] = [a, b].map((g) => Object.values(g.players).find((id) => !games.isRobot(id)));
  if ([[a, x], [b, y]].some(([g, id]) => !['waiting', 'active'].includes(g.status) || games.activeOf(id) !== g) || (await db.blocked(x, y))) return false;
  await games.drop(a);
  await games.drop(b);
  await begin(a.kind, x, y);
  return true;
});

// 10 soniyada odam topilmaganlarga robot qo'shadi.
const addRobots = locked(async () => {
  const rows = await db.all(
    'DELETE FROM oyin_queue WHERE since < ? RETURNING user_id, kind',
    Date.now() - ROBOT_WAIT_MS
  );
  for (const { user_id: id, kind } of rows) {
    if (games.activeOf(id)) continue;
    const user = await db.getUser(id);
    await games.create(kind, id, robot.forQueue(user[kind]), { auto: true });
  }
});

// Robot aynan vaqtida kelsin, navbat tekshiruvini (src/index.js) kutib qolmasin.
function soon(more = 0) {
  setTimeout(() => addRobots().catch((e) => console.error('Navbat xatosi:', e.message)), ROBOT_WAIT_MS + more + 50).unref();
}

// Natija: 'started' | 'playing'
const withRobot = locked(async (userId, kind, level) => {
  if (games.activeOf(userId)) return 'playing';
  await begin(kind, userId, robot.pick(level));
  return 'started';
});

// Aynan shu robot bilan (src/ustoz.js).
const against = locked(async (userId, kind, id) => {
  if (games.activeOf(userId)) return 'playing';
  await begin(kind, userId, id);
  return 'started';
});

// Yangi odam: raqib kutayotgan boʻlsa oʻsha bilan, boʻlmasa kutmasdan robot bilan. Natija: doskasi yoki null
const quick = locked(async (userId, kind) => {
  const now = games.activeOf(userId);
  const me = await db.getUser(userId);
  if (now || !me || me.banned) return now || null;
  const [rival] = await rivalsOf(me, kind);
  await begin(kind, userId, rival?.id ?? robot.pick('easy'));
  return games.activeOf(userId);
});

async function invite(userId, kind) {
  const code = crypto.randomBytes(8).toString('hex');
  await db.run('INSERT INTO oyin_invites VALUES (?, ?, ?, ?)', code, userId, kind, Date.now());
  return code;
}

// Natija: 'started' | 'expired' | 'own' | 'playing' | 'busy'
const accept = locked(async (userId, code) => {
  const inv = await db.one('SELECT * FROM oyin_invites WHERE code = ?', code);
  if (!inv || inv.created_at < Date.now() - INVITE_MS) return 'expired';
  if (inv.user_id === userId) return 'own';
  const host = await db.getUser(inv.user_id);
  if (!host || host.banned || (await db.blocked(userId, inv.user_id))) return 'expired';
  if (games.activeOf(userId)) return 'playing';
  if (games.activeOf(inv.user_id)) return 'busy';
  await db.run('DELETE FROM oyin_invites WHERE code = ?', code);
  await begin(inv.kind, userId, inv.user_id);
  return 'started';
});

// Efirdagi ikki suhbatdosh o'yini. Natija: 'started' | 'playing' | 'busy'
const duel = locked(async (userId, partnerId, kind) => {
  if (games.activeOf(userId)) return 'playing';
  if (games.activeOf(partnerId)) return 'busy';
  await begin(kind, userId, partnerId);
  return 'started';
});

const offers = new Map(); // tugagan o'yin id -> revansh so'ragan foydalanuvchi

async function rivalIn(gameId, userId) {
  const g = await db.one('SELECT * FROM oyin_games WHERE id = ?', gameId);
  if (!g || (g.white !== userId && g.black !== userId)) return null;
  return { kind: g.kind, id: g.white === userId ? g.black : g.white };
}

// Natija: 'offered' | 'started' | 'playing' | 'busy' | 'expired'
const rematch = locked(async (userId, gameId) => {
  const rival = await rivalIn(gameId, userId);
  const user = rival && (await db.getUser(rival.id));
  if (!user || user.banned || (await db.getUser(userId))?.banned || (await db.blocked(userId, rival.id))) return { state: 'expired' };
  if (games.activeOf(userId)) return { state: 'playing' };
  if (games.activeOf(rival.id)) return { state: 'busy' };
  if (games.isRobot(rival.id) || offers.get(gameId) === rival.id) {
    offers.delete(gameId);
    await begin(rival.kind, userId, rival.id);
    return { state: 'started' };
  }
  const repeat = offers.get(gameId) === userId;
  offers.set(gameId, userId);
  return { state: 'offered', rival: repeat ? null : rival.id };
});

module.exports = { events, hold, meet, swap, unite, locked, begin, search, cancel, addRobots, withRobot, against, quick, invite, accept, rematch, duel, rivalIn };
