// Raqib topish: navbat, do'stga havola va revansh. Hammasi bitta ketma-ket
// qulf ostida bajariladi - bir odam bir vaqtda ikki o'yinga tushib qolmaydi.
const crypto = require('crypto');
const db = require('./db');
const games = require('./games');
const robot = require('./robot');

const ROBOT_WAIT_MS = 30 * 1000;
const INVITE_MS = 24 * 60 * 60 * 1000;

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

// Natija: 'playing' | 'waiting' | 'started'
const search = locked(async (userId, kind) => {
  if (games.activeOf(userId)) return 'playing';
  const me = await db.getUser(userId);
  const rivals = await db.all(
    `SELECT u.id FROM oyin_queue q JOIN oyin_users u ON u.id = q.user_id
     WHERE q.kind = ? AND u.id != ? AND u.banned = 0
       AND NOT EXISTS (SELECT 1 FROM oyin_blocks b
         WHERE (b.from_id = ? AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?))
     ORDER BY abs(u.${kind} - ?), q.since LIMIT 1`,
    kind, userId, userId, userId, me[kind]
  );
  if (rivals.length) {
    await begin(kind, userId, rivals[0].id);
    return 'started';
  }
  await db.run('INSERT OR REPLACE INTO oyin_queue VALUES (?, ?, ?)', userId, kind, Date.now());
  return 'waiting';
});

const cancel = locked(leaveQueue);

// Yarim daqiqada odam topilmaganlarga robot qo'shadi.
const addRobots = locked(async () => {
  const rows = await db.all(
    'DELETE FROM oyin_queue WHERE since < ? RETURNING user_id, kind',
    Date.now() - ROBOT_WAIT_MS
  );
  for (const { user_id: id, kind } of rows) {
    if (games.activeOf(id)) continue;
    const user = await db.getUser(id);
    await games.create(kind, id, robot.forRating(user[kind]), { auto: true });
  }
});

// Natija: 'started' | 'playing'
const withRobot = locked(async (userId, kind, level) => {
  if (games.activeOf(userId)) return 'playing';
  await begin(kind, userId, robot.pick(level));
  return 'started';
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

module.exports = { locked, begin, search, cancel, addRobots, withRobot, invite, accept, rematch, duel, rivalIn };
