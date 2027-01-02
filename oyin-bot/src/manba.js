// Odam qaysi video yoki reklamadan keldi: har biriga alohida havola (t.me/bot?start=v_42).
const db = require('./db');

const VIDEOS = { bio: 'Bio havolasi', 40: 'Izohga OYIN yoz', 41: 'Zerikdingizmi? (reklama)', 42: 'Shaxmat: kim yutadi?', 43: 'Shashka: kim yutadi?', 44: 'Gap topolmay qolganda', 45: 'Juftlik sinovi (TEST)' };
const KEY = 'manba';
const FRESH_MS = 2 * 60 * 1000; // hisobi hozirgina ochilgan - yangi odam
const DAY_MS = 24 * 3600e3;

const added = async () => JSON.parse((await db.one('SELECT value FROM oyin_settings WHERE key = ?', KEY))?.value || '{}');
const list = async () => ({ ...VIDEOS, ...(await added()) });

async function add(name) {
  const mine = await added();
  const id = `x${Object.keys(mine).length + 1}`; // raqamlar - videolarniki
  mine[id] = name;
  await db.run('INSERT OR REPLACE INTO oyin_settings (key, value) VALUES (?, ?)', KEY, JSON.stringify(mine));
  return id;
}

// Roʻyxatda yoʻq raqam yozilmaydi: havolani har kim oʻzgartirib yuborishi mumkin.
async function came(user, id, now = Date.now()) {
  if (!Object.hasOwn(await list(), id)) return false;
  await db.run('INSERT OR IGNORE INTO oyin_manba (src, user_id, at, fresh) VALUES (?, ?, ?, ?)', id, user.id, now, user.created_at > now - FRESH_MS ? 1 : 0);
  return true;
}

async function stats() {
  const rows = await db.all(
    `SELECT m.src, COUNT(*) AS n, SUM(m.fresh) AS fresh, SUM(m.fresh = 1 AND u.starts >= 1) AS played, SUM(m.fresh = 1 AND u.starts >= 3) AS three,
       SUM(m.fresh = 1 AND u.last_seen >= m.at + ?) AS back, SUM(m.fresh = 1 AND u.gone > 0) AS gone
     FROM oyin_manba m JOIN oyin_users u ON u.id = m.user_id GROUP BY m.src`, DAY_MS);
  const by = new Map(rows.map((r) => [r.src, r]));
  const zero = { n: 0, fresh: 0, played: 0, three: 0, back: 0, gone: 0 };
  return Object.entries(await list()).map(([id, name]) => ({ ...zero, ...by.get(id), id, name })).sort((a, b) => b.fresh - a.fresh || b.n - a.n || (Number(b.id) || 0) - (Number(a.id) || 0));
}

module.exports = { VIDEOS, list, add, came, stats };
