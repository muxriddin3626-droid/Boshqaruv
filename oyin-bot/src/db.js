const path = require('path');
const region = require('./region');
const { createClient } = require('@libsql/client');
const nazorat = require('./nazorat');
const { whole, cut } = require('./text');

const url =
  process.env.TURSO_DATABASE_URL || `file:${process.env.DB_PATH || path.join(__dirname, '..', 'oyin.db')}`;
const authToken = process.env.TURSO_AUTH_TOKEN;
const client = createClient(authToken ? { url, authToken, fetch: nazorat.listen } : { url });

// Jadval nomlari "oyin_" bilan boshlanadi - boshqa botlar bilan bitta bazada
// turganda ham to'qnashmaydi.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS oyin_users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    username TEXT,
    chess INTEGER NOT NULL DEFAULT 1200,
    checkers INTEGER NOT NULL DEFAULT 1200,
    four INTEGER NOT NULL DEFAULT 1200,
    nardi INTEGER NOT NULL DEFAULT 1200,
    durak INTEGER NOT NULL DEFAULT 1200,
    domino INTEGER NOT NULL DEFAULT 1200,
    sea INTEGER NOT NULL DEFAULT 1200,
    gomoku INTEGER NOT NULL DEFAULT 1200,
    wins INTEGER NOT NULL DEFAULT 0,
    losses INTEGER NOT NULL DEFAULT 0,
    draws INTEGER NOT NULL DEFAULT 0,
    age INTEGER,
    adult_from INTEGER,
    gender TEXT,
    want TEXT,
    city TEXT,
    about TEXT,
    photo TEXT,
    avatar TEXT,
    figure TEXT,
    goal TEXT,
    interests TEXT,
    f_min INTEGER,
    f_max INTEGER,
    f_city INTEGER NOT NULL DEFAULT 0,
    sub_until INTEGER NOT NULL DEFAULT 0,
    likes_used INTEGER NOT NULL DEFAULT 0,
    msgs_used INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 0,
    step TEXT,
    tour_notify INTEGER NOT NULL DEFAULT 0,
    coins INTEGER NOT NULL DEFAULT 0,
    xp INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    best_streak INTEGER NOT NULL DEFAULT 0,
    gift_day TEXT,
    paid_day TEXT,
    paid_games INTEGER NOT NULL DEFAULT 0,
    items TEXT,
    skin_back TEXT,
    skin_felt TEXT,
    skin_frame TEXT,
    banned INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS oyin_games (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    white INTEGER NOT NULL,
    black INTEGER NOT NULL,
    status TEXT NOT NULL,
    moves TEXT NOT NULL DEFAULT '',
    white_ms INTEGER NOT NULL,
    black_ms INTEGER NOT NULL,
    winner TEXT,
    reason TEXT,
    tour TEXT,
    created_at INTEGER NOT NULL
  )`,
  'CREATE TABLE IF NOT EXISTS oyin_tastes (user_id INTEGER NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (kind, user_id))',
  'CREATE INDEX IF NOT EXISTS oyin_tastes_user ON oyin_tastes (user_id)',
  'CREATE TABLE IF NOT EXISTS oyin_queue (user_id INTEGER PRIMARY KEY, kind TEXT NOT NULL, since INTEGER NOT NULL)',
  "CREATE TABLE IF NOT EXISTS oyin_tours (day TEXT PRIMARY KEY, kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', champion INTEGER)",
  'CREATE TABLE IF NOT EXISTS oyin_tour_players (day TEXT NOT NULL, user_id INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (day, user_id))',
  'CREATE INDEX IF NOT EXISTS oyin_games_pair ON oyin_games (white, black)',
  'CREATE TABLE IF NOT EXISTS oyin_league (week TEXT NOT NULL, user_id INTEGER NOT NULL, points INTEGER NOT NULL, updated INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (week, user_id))',
  "CREATE TABLE IF NOT EXISTS oyin_parties (id TEXT PRIMARY KEY, size INTEGER NOT NULL, open INTEGER NOT NULL, status TEXT NOT NULL, seats TEXT NOT NULL, moves TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL)",
  'CREATE TABLE IF NOT EXISTS oyin_friends (from_id INTEGER NOT NULL, to_id INTEGER NOT NULL, ok INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, PRIMARY KEY (from_id, to_id))',
  'CREATE INDEX IF NOT EXISTS oyin_friends_to ON oyin_friends (to_id)',
  'CREATE TABLE IF NOT EXISTS oyin_pairs (user_id INTEGER NOT NULL, day TEXT NOT NULL, peer_id INTEGER NOT NULL, PRIMARY KEY (user_id, day))',
  'CREATE TABLE IF NOT EXISTS oyin_supers (from_id INTEGER NOT NULL, to_id INTEGER NOT NULL, day TEXT NOT NULL, PRIMARY KEY (from_id, to_id))',
  'CREATE TABLE IF NOT EXISTS oyin_checks (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, pose TEXT NOT NULL, status TEXT NOT NULL, file_id TEXT, created_at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS oyin_checks_user ON oyin_checks (user_id)',
  'CREATE TABLE IF NOT EXISTS oyin_daily (user_id INTEGER NOT NULL, day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (user_id, day, what))',
  "CREATE TABLE IF NOT EXISTS oyin_quests (user_id INTEGER NOT NULL, day TEXT NOT NULL, keys TEXT NOT NULL, claimed TEXT NOT NULL DEFAULT '', PRIMARY KEY (user_id, day))",
  'CREATE TABLE IF NOT EXISTS oyin_puzzles (user_id INTEGER NOT NULL, day TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, solved INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day))',
  'CREATE TABLE IF NOT EXISTS oyin_savol (user_id INTEGER NOT NULL, id INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, solved INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, id))', // videodagi savollar
  'CREATE TABLE IF NOT EXISTS oyin_manba (src TEXT NOT NULL, user_id INTEGER NOT NULL, at INTEGER NOT NULL, fresh INTEGER NOT NULL, PRIMARY KEY (src, user_id))', // qaysi videodan keldi
  'CREATE INDEX IF NOT EXISTS oyin_puzzles_day ON oyin_puzzles (day, solved)',
  // Bir kishilik o'yinlar: level - yutilgan bosqichlar, best - rekord, data - mushukcha yoki bo'yalgan rasmlar.
  'CREATE TABLE IF NOT EXISTS oyin_solo (user_id INTEGER NOT NULL, kind TEXT NOT NULL, level INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, data TEXT, updated INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, kind))',
  // Kunlik oʻyin: black = 0 - raqib kutilmoqda, turn_at - oxirgi yurish vaqti (src/kunlik.js).
  "CREATE TABLE IF NOT EXISTS oyin_kunlik (id TEXT PRIMARY KEY, kind TEXT NOT NULL, white INTEGER NOT NULL, black INTEGER NOT NULL, status TEXT NOT NULL, moves TEXT NOT NULL DEFAULT '', turn_at INTEGER NOT NULL, warned INTEGER NOT NULL DEFAULT 0, winner TEXT, reason TEXT, created_at INTEGER NOT NULL)",
  'CREATE INDEX IF NOT EXISTS oyin_kunlik_status ON oyin_kunlik (status, turn_at)',
  'CREATE INDEX IF NOT EXISTS oyin_kunlik_white ON oyin_kunlik (white)',
  'CREATE INDEX IF NOT EXISTS oyin_kunlik_black ON oyin_kunlik (black)',
  'CREATE TABLE IF NOT EXISTS oyin_ustoz (user_id INTEGER NOT NULL, kind TEXT NOT NULL, step INTEGER NOT NULL, PRIMARY KEY (user_id, kind))', // oʻtilgan bosqichlar
  'CREATE TABLE IF NOT EXISTS oyin_jang (week TEXT NOT NULL, user_id INTEGER NOT NULL, region TEXT NOT NULL, points INTEGER NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (week, user_id, region))', // viloyatlar jangi
  'CREATE INDEX IF NOT EXISTS oyin_jang_user ON oyin_jang (user_id)',
  'CREATE TABLE IF NOT EXISTS oyin_jang_weeks (week TEXT PRIMARY KEY, region TEXT)',
  'CREATE TABLE IF NOT EXISTS oyin_weeks (week TEXT PRIMARY KEY, winner INTEGER)',
  'CREATE TABLE IF NOT EXISTS oyin_drafts (code TEXT PRIMARY KEY, name TEXT NOT NULL, age INTEGER NOT NULL, gender TEXT NOT NULL, city TEXT NOT NULL, region TEXT NOT NULL, about TEXT NOT NULL, photo TEXT, owner INTEGER, created_at INTEGER NOT NULL)',
  // Sevishganlar: umumiy uy va daraxt (src/juftlik.js). ended - ajralgan vaqti.
  'CREATE TABLE IF NOT EXISTS oyin_couples (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL, b INTEGER NOT NULL, created_at INTEGER NOT NULL, ended INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS oyin_couples_a ON oyin_couples (a, ended)',
  'CREATE INDEX IF NOT EXISTS oyin_couples_b ON oyin_couples (b, ended)',
  'CREATE TABLE IF NOT EXISTS oyin_house (couple INTEGER NOT NULL, user_id INTEGER NOT NULL, day TEXT NOT NULL, item TEXT NOT NULL, color INTEGER NOT NULL, PRIMARY KEY (couple, user_id, day), UNIQUE (couple, item))',
  'CREATE TABLE IF NOT EXISTS oyin_tree (couple INTEGER NOT NULL, user_id INTEGER NOT NULL, day TEXT NOT NULL, text TEXT NOT NULL, PRIMARY KEY (couple, user_id, day))',
  'CREATE TABLE IF NOT EXISTS oyin_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
  `CREATE TABLE IF NOT EXISTS oyin_receipts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    file_id TEXT NOT NULL,
    unique_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    reused INTEGER NOT NULL DEFAULT 0,
    gift TEXT,
    peer_id INTEGER,
    days INTEGER,
    created_at INTEGER NOT NULL
  )`,
  'CREATE TABLE IF NOT EXISTS oyin_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL, b INTEGER NOT NULL, from_id INTEGER NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, created_at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS oyin_messages_pair ON oyin_messages (a, b, id)',
  'CREATE TABLE IF NOT EXISTS oyin_reads (user_id INTEGER NOT NULL, peer_id INTEGER NOT NULL, last_id INTEGER NOT NULL, PRIMARY KEY (user_id, peer_id))',
  // Yoqishganidan keyin suhbatga ruxsat: ikkala tomonning qatori boʻlsa, yozishish ochiladi.
  'CREATE TABLE IF NOT EXISTS oyin_allows (user_id INTEGER NOT NULL, peer_id INTEGER NOT NULL, PRIMARY KEY (user_id, peer_id))',
  'CREATE TABLE IF NOT EXISTS oyin_live (user_id INTEGER PRIMARY KEY, partner INTEGER)',
  'CREATE TABLE IF NOT EXISTS oyin_invites (code TEXT PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT NOT NULL, created_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS oyin_likes (from_id INTEGER NOT NULL, to_id INTEGER NOT NULL, val INTEGER NOT NULL, PRIMARY KEY (from_id, to_id))',
  'CREATE INDEX IF NOT EXISTS oyin_likes_to ON oyin_likes (to_id)',
  'CREATE TABLE IF NOT EXISTS oyin_blocks (from_id INTEGER NOT NULL, to_id INTEGER NOT NULL, PRIMARY KEY (from_id, to_id))',
  'CREATE TABLE IF NOT EXISTS oyin_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, from_id INTEGER NOT NULL, to_id INTEGER NOT NULL, note TEXT, created_at INTEGER NOT NULL)',
];

// Eski bazalarga keyin qo'shilgan ustunlar.
const ADDED = [
  ['oyin_users', 'gone', 'INTEGER NOT NULL DEFAULT 0'], // botni bloklagan payti (src/gone.js)
  ['oyin_users', 'gone_why', 'TEXT'], // ketishdan oldin bot yuborgan oxirgi xabar turi
  ['oyin_users', 'why', 'TEXT'], // "Nima yoqmadi?" javobi, '' - soʻralgan, javob yoʻq (src/why.js)
  ['oyin_users', 'why_kind', 'TEXT'], // qaysi oʻyindan keyin soʻralgan
  ['oyin_users', 'starts', 'INTEGER NOT NULL DEFAULT 0'], // yangi odam nechta oʻyin tugatdi (src/starter.js)
  ['oyin_users', 'last_seen', 'INTEGER NOT NULL DEFAULT 0'], // oxirgi kirgan payti (src/friends.js)
  ['oyin_users', 'back_at', 'INTEGER NOT NULL DEFAULT 0'], // "sizsiz zerikdik" yuborilgan payt, -1 - sovgʻasi olingan
  ['oyin_users', 'gather_miss', 'INTEGER NOT NULL DEFAULT 0'], // "Birga oʻynaymiz" xabariga necha marta javob bermagan
  ['oyin_users', 'call_off', 'INTEGER NOT NULL DEFAULT 0'], // "o'ynaysizmi?" takliflari kelmasin
  ['oyin_users', 'menu_v', 'INTEGER NOT NULL DEFAULT 0'], // qaysi menyu yuborilgan
  ['oyin_reports', 'seen', 'INTEGER NOT NULL DEFAULT 0'], // admin ko'rib chiqqan
  ['oyin_users', 'no_live_until', 'INTEGER NOT NULL DEFAULT 0'], // shikoyatlardan keyin efir yopilgan muddat
  ['oyin_users', 'quiz', 'TEXT'],
  ['oyin_users', 'verified', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_messages', 'react_a', 'TEXT'], // a va b ning shu xabarga reaksiyasi
  ['oyin_messages', 'react_b', 'TEXT'],
  ['oyin_messages', 'reply', 'INTEGER'], // qaysi xabarga javob
  ['oyin_messages', 'gone', 'INTEGER NOT NULL DEFAULT 0'], // egasi oʻchirgan: suhbatda koʻrinmaydi, shikoyat uchun qoladi
  ['oyin_parties', 'chat', 'TEXT'], // guruhda ochilgan stol: "guruh:xabar"
  ['oyin_users', 'created_at', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'ref_by', 'INTEGER'],
  ['oyin_users', 'ref_day', 'TEXT'], // taklif sovg'asi berilgan kun
  ['oyin_parties', 'kind', "TEXT NOT NULL DEFAULT 'durak'"],
  ['oyin_games', 'tour', 'TEXT'],
  ['oyin_users', 'four', 'INTEGER NOT NULL DEFAULT 1200'],
  ['oyin_users', 'nardi', 'INTEGER NOT NULL DEFAULT 1200'],
  ['oyin_users', 'durak', 'INTEGER NOT NULL DEFAULT 1200'],
  ['oyin_users', 'domino', 'INTEGER NOT NULL DEFAULT 1200'],
  ['oyin_users', 'sea', 'INTEGER NOT NULL DEFAULT 1200'],
  ['oyin_users', 'gomoku', 'INTEGER NOT NULL DEFAULT 1200'],
  ['oyin_users', 'avatar', 'TEXT'],
  ['oyin_users', 'figure', 'TEXT'],
  ['oyin_users', 'sub_until', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'likes_used', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'msgs_used', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_receipts', 'gift', 'TEXT'],
  ['oyin_receipts', 'peer_id', 'INTEGER'],
  ['oyin_receipts', 'days', 'INTEGER'],
  ['oyin_receipts', 'top', 'INTEGER NOT NULL DEFAULT 0'], // 1 - "Birinchi chiqish" cheki, obuna emas
  ['oyin_users', 'top_until', 'INTEGER NOT NULL DEFAULT 0'], // shu paytgacha anketasi birinchi chiqadi
  ['oyin_users', 'top_said', 'INTEGER NOT NULL DEFAULT 0'], // "Birinchi chiqish" xabari yuborilgan
  ['oyin_users', 'goal', 'TEXT'],
  ['oyin_users', 'interests', 'TEXT'],
  ['oyin_users', 'f_min', 'INTEGER'],
  ['oyin_users', 'f_max', 'INTEGER'],
  ['oyin_users', 'f_city', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'tour_notify', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'coins', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'xp', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'streak', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'best_streak', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'gift_day', 'TEXT'],
  ['oyin_users', 'paid_day', 'TEXT'],
  ['oyin_users', 'paid_games', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'items', 'TEXT'],
  ['oyin_users', 'skin_back', 'TEXT'],
  ['oyin_users', 'skin_felt', 'TEXT'],
  ['oyin_users', 'skin_frame', 'TEXT'],
  ['oyin_users', 'call_quiet', 'INTEGER NOT NULL DEFAULT 0'], // shu paytgacha o'yin taklifi bormaydi
  ['oyin_users', 'named', 'INTEGER NOT NULL DEFAULT 0'], // 1 - ismini oʻzi tanlagan, Telegramdagisi yozilmaydi
  ['oyin_users', 'region', 'TEXT'], // viloyat (region.js), city - odam yozgani
  ['oyin_users', 'area', 'TEXT'], // viloyatlar jangida oʻzi tanlagani (src/viloyat.js)
  ['oyin_users', 'f_region', 'TEXT'], // filtr: faqat shu viloyat
  ['oyin_users', 'girl_gift', 'INTEGER NOT NULL DEFAULT 0'], // anketa sovg'asi berilgan payt
  ['oyin_users', 'girl_said', 'INTEGER NOT NULL DEFAULT 0'],
  ['oyin_users', 'was_m', 'INTEGER NOT NULL DEFAULT 0'], // anketada "yigit" bo'lganmi (qizlarga yozish bepul)
];

const ready = (async () => {
  await client.batch(SCHEMA, 'write');
  for (const [table, column, type] of ADDED) {
    const { rows } = await client.execute(`PRAGMA table_info(${table})`);
    if (!rows.some((r) => r.name === column)) await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_games_tour ON oyin_games (tour)');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_users_ref ON oyin_users (ref_by)');
  // Shularsiz tez-tez keladigan soʻrovlar butun jadvalni oʻqiydi, Turso esa oʻqilgan har qatorni limitdan ayiradi.
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_parties_at ON oyin_parties (created_at)');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_games_black ON oyin_games (black)');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_users_visible ON oyin_users (visible, gender)');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_users_top ON oyin_users (top_until) WHERE top_until > 0');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_users_banned ON oyin_users (banned) WHERE banned = 1');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_likes_to_val ON oyin_likes (to_id, val)');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_supers_to ON oyin_supers (to_id)');
  await client.execute('CREATE INDEX IF NOT EXISTS oyin_league_place ON oyin_league (week, points DESC, updated, user_id)');
  await client.execute("UPDATE oyin_users SET was_m = 1 WHERE gender = 'm' AND was_m = 0");
  // Ismini oʻzi yozganlarning eski 👧/👦 tanlovi bir marta tozalanadi: odamcha endi ismiga qaraydi.
  const once = await client.execute("INSERT OR IGNORE INTO oyin_settings (key, value) VALUES ('figure_by_name', '1')");
  if (once.rowsAffected) await client.execute('UPDATE oyin_users SET figure = NULL WHERE named = 1');
  // Ruxsat qoʻshilishidan oldin yozishib yurganlar qayta soʻralmaydi (bir marta).
  const old = (x, y) => `INSERT OR IGNORE INTO oyin_allows SELECT DISTINCT ${x}, ${y} FROM oyin_messages
    WHERE NOT EXISTS (SELECT 1 FROM oyin_settings WHERE key = 'allow_old')`;
  await client.batch([old('a', 'b'), old('b', 'a'), "INSERT OR IGNORE INTO oyin_settings (key, value) VALUES ('allow_old', '1')"], 'write');
  const { rows: places } = await client.execute('SELECT DISTINCT city FROM oyin_users WHERE region IS NULL AND city IS NOT NULL');
  const known = places.map((r) => [region.find(r.city), r.city]).filter(([where]) => where);
  if (known.length) await client.batch(known.map((args) => ({ sql: 'UPDATE oyin_users SET region = ? WHERE city = ? AND region IS NULL', args })), 'write');
})();

const clean = (args) => args.map((v) => (typeof v === 'string' ? whole(v) : v));
const batch = (statements) => client.batch(statements.map((s) => (s.args ? { ...s, args: clean(s.args) } : s)), 'write');
const run = (sql, ...args) => client.execute({ sql, args: clean(args) });
const all = async (sql, ...args) => (await run(sql, ...args)).rows;
const one = async (sql, ...args) => (await all(sql, ...args))[0] || null;

const getUser = (id) => one('SELECT * FROM oyin_users WHERE id = ?', id);

async function touchUser(from) {
  // Ismga yozilgan @username yoki havola bosiladigan bo'lib, profilni ochib qo'ymasin.
  const name = cut((from.first_name || '').replace(/(https?:\/\/|t\.me\/|telegram\.me\/)\S*|@\w*/gi, '').trim(), 40) || 'Oʻyinchi';
  return (
    await all(
      `INSERT INTO oyin_users (id, name, username, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = CASE WHEN named = 1 THEN name ELSE excluded.name END, username = excluded.username
       RETURNING *`,
      from.id,
      name,
      from.username || null,
      Date.now()
    )
  )[0];
}

// fields kalitlari faqat kod ichida beriladi (foydalanuvchidan kelmaydi).
function setUser(id, fields) {
  if (fields.gender === 'm') fields = { ...fields, was_m: 1 };
  if ('city' in fields && !('region' in fields)) fields = { ...fields, region: region.find(fields.city) };
  const keys = Object.keys(fields);
  return run(
    `UPDATE oyin_users SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`,
    ...keys.map((k) => fields[k]),
    id
  );
}

const isAdult = (user) => Boolean(user && user.age && user.adult_from <= Date.now());

async function blocked(a, b) {
  return Boolean(
    await one(
      'SELECT 1 FROM oyin_blocks WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)',
      a, b, b, a
    )
  );
}

const block = (from, to) => run('INSERT OR IGNORE INTO oyin_blocks VALUES (?, ?)', from, to);

// Yosh va 18 ga to'lish sanasi (o'smir uchun - kelajakda).
function ageFields(age) {
  const from = new Date();
  if (age < 18) from.setFullYear(from.getFullYear() + 18 - age);
  return { age, adult_from: from.getTime() };
}

// only - faqat shu odam hali mos keladimi (kun juftligi uchun).
function profiles(me, limit, only = 0) {
  const where = me.f_region || (me.f_city ? me.region : null);
  return all(
    `SELECT u.*, EXISTS (SELECT 1 FROM oyin_supers s WHERE s.from_id = u.id AND s.to_id = ?) AS sup FROM oyin_users u
     WHERE u.id != ? AND u.visible = 1 AND u.banned = 0 AND u.gone = 0
       AND (? = 'any' OR u.gender = ?)
       AND (u.want = 'any' OR u.want = ?)
       AND u.age >= ? AND u.age <= ?
       AND (? IS NULL OR u.region = ?)
       AND NOT EXISTS (SELECT 1 FROM oyin_likes l WHERE l.from_id = ? AND l.to_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM oyin_blocks b
         WHERE (b.from_id = ? AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?))
       ${only ? 'AND u.id = ?' : ''}
     ORDER BY sup DESC, u.top_until > ? DESC, random() LIMIT ?`,
    me.id, me.id, me.want, me.want, me.gender, me.f_min || 18, me.f_max || 99, where, where, me.id, me.id, me.id, ...(only ? [only] : []), Date.now(), limit
  );
}

// Botdagi kartalar: har kartada hamma anketa oʻqilmasin, birdan 10 tasi navbatga olinadi. Koʻrsatishdan oldin har biri hali mosligi tekshiriladi.
const LINE = 10;
const LINE_MS = 5 * 60 * 1000;
const lines = new Map(); // id -> { key, at, ids }
async function nextProfile(me, now = Date.now()) {
  const key = [me.want, me.gender, me.f_min, me.f_max, me.f_city, me.f_region, me.region].join('|');
  const line = lines.get(me.id);
  if (line && line.key === key && now - line.at < LINE_MS) {
    while (line.ids.length) {
      const [u] = await profiles(me, 1, line.ids.shift());
      if (u) return u;
    }
  }
  const [first, ...rest] = await profiles(me, LINE);
  if (lines.size > 1000) lines.clear();
  lines.set(me.id, { key, at: now, ids: rest.map((u) => u.id) });
  return first || null;
}

module.exports = { ready, batch, run, all, one, getUser, touchUser, setUser, isAdult, blocked, block, ageFields, profiles, nextProfile };
