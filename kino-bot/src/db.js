const path = require('path');
const { createClient } = require('@libsql/client');

const url =
  process.env.TURSO_DATABASE_URL || `file:${process.env.DB_PATH || path.join(__dirname, '..', 'kino.db')}`;
const authToken = process.env.TURSO_AUTH_TOKEN;

const client = createClient(authToken ? { url, authToken } : { url });

const ready = (async () => {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS movies (
      code INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      title_norm TEXT NOT NULL,
      year INTEGER,
      caption TEXT,
      file_id TEXT NOT NULL,
      file_type TEXT NOT NULL,
      channel_id INTEGER,
      message_id INTEGER,
      views INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(channel_id, message_id)
    )
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      first_name TEXT,
      username TEXT,
      blocked INTEGER NOT NULL DEFAULT 0,
      joined_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  // Eski bazalarda "info" ustuni bo'lmasligi mumkin.
  try {
    await client.execute('ALTER TABLE movies ADD COLUMN info TEXT');
  } catch (e) {
    // ustun allaqachon bor
  }
})();

// Kirill -> lotin (o'zbekcha), shunda "Гладиатор" va "gladiator" bir xil topiladi.
const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
  ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[а-яёўқғҳ]/g, (ch) => CYR[ch] ?? ch)
    .replace(/[`'‘’ʻʼ"«»]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function nextCode() {
  const res = await client.execute('SELECT COALESCE(MAX(code), 0) + 1 AS c FROM movies');
  return Number(res.rows[0].c);
}

async function getByCode(code) {
  const res = await client.execute({ sql: 'SELECT * FROM movies WHERE code = ?', args: [code] });
  return res.rows[0] || null;
}

async function getByPost(channelId, messageId) {
  const res = await client.execute({
    sql: 'SELECT * FROM movies WHERE channel_id = ? AND message_id = ?',
    args: [channelId, messageId],
  });
  return res.rows[0] || null;
}

// Yangi kino qo'shadi yoki shu post allaqachon bo'lsa yangilaydi. Kodni qaytaradi.
async function upsertMovie(m) {
  const existing = m.channelId != null ? await getByPost(m.channelId, m.messageId) : null;
  if (existing) {
    await client.execute({
      sql: `UPDATE movies SET title = ?, title_norm = ?, year = ?, caption = ?, file_id = ?, file_type = ?
            WHERE code = ?`,
      args: [m.title, normalize(m.title), m.year, m.caption, m.fileId, m.fileType, existing.code],
    });
    return { code: Number(existing.code), isNew: false, prevTitle: existing.title };
  }
  let code = m.code;
  if (!code || (await getByCode(code))) code = await nextCode();
  await client.execute({
    sql: `INSERT INTO movies (code, title, title_norm, year, caption, file_id, file_type, channel_id, message_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [code, m.title, normalize(m.title), m.year, m.caption, m.fileId, m.fileType, m.channelId, m.messageId],
  });
  return { code, isNew: true };
}

// AI aniqlagandan keyin nom, yil va qo'shimcha ma'lumotni (JSON) yangilaydi.
async function updateMeta(code, { title, year, info }) {
  await client.execute({
    sql: 'UPDATE movies SET title = ?, title_norm = ?, year = ?, info = ? WHERE code = ?',
    args: [title, normalize(title), year ?? null, info ? JSON.stringify(info) : null, code],
  });
}

async function search(query, limit = 10) {
  const words = normalize(query).split(' ').filter(Boolean).slice(0, 6);
  if (words.length === 0) return [];
  const where = words.map(() => 'title_norm LIKE ?').join(' AND ');
  const res = await client.execute({
    sql: `SELECT code, title, year FROM movies WHERE ${where} ORDER BY views DESC, code DESC LIMIT ?`,
    args: [...words.map((w) => `%${w}%`), limit],
  });
  return res.rows;
}

async function addView(code) {
  await client.execute({ sql: 'UPDATE movies SET views = views + 1 WHERE code = ?', args: [code] });
}

async function deleteMovie(code) {
  const res = await client.execute({ sql: 'DELETE FROM movies WHERE code = ?', args: [code] });
  return res.rowsAffected > 0;
}

async function topMovies(limit = 10) {
  const res = await client.execute({
    sql: 'SELECT code, title, year, views FROM movies ORDER BY views DESC LIMIT ?',
    args: [limit],
  });
  return res.rows;
}

async function latestMovies(limit = 10) {
  const res = await client.execute({
    sql: 'SELECT code, title, year FROM movies ORDER BY created_at DESC, code DESC LIMIT ?',
    args: [limit],
  });
  return res.rows;
}

async function saveUser(from) {
  await client.execute({
    sql: `INSERT INTO users (id, first_name, username) VALUES (?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET first_name = excluded.first_name, username = excluded.username, blocked = 0`,
    args: [from.id, from.first_name || null, from.username || null],
  });
}

async function markBlocked(id) {
  await client.execute({ sql: 'UPDATE users SET blocked = 1 WHERE id = ?', args: [id] });
}

async function activeUserIds() {
  const res = await client.execute('SELECT id FROM users WHERE blocked = 0');
  return res.rows.map((r) => Number(r.id));
}

async function stats() {
  const res = await client.execute(`
    SELECT
      (SELECT COUNT(*) FROM movies) AS movies,
      (SELECT COALESCE(SUM(views), 0) FROM movies) AS views,
      (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM users WHERE blocked = 0) AS active,
      (SELECT COUNT(*) FROM users WHERE joined_at >= datetime('now', '-1 day')) AS today
  `);
  return res.rows[0];
}

module.exports = {
  ready,
  normalize,
  getByCode,
  upsertMovie,
  updateMeta,
  search,
  addView,
  deleteMovie,
  topMovies,
  latestMovies,
  saveUser,
  markBlocked,
  activeUserIds,
  stats,
};
