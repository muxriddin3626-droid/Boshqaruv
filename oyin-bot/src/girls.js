// Qizlar uchun: anketa va rasm uchun sovgʻa, dugona uchun sovgʻa va bir martalik xabar.
const db = require('./db');
const { dayOf } = require('./rewards');

const GIFT = { coins: 200, frame: 'rose', friend: 100, friends: 10 };
const SAID = 'girls_said';

// Anketasi toʻliq, rasmi bor qizga bir marta. Avval "yigit" boʻlgan hisob ✓ tekshiruvidan oʻtgan boʻlishi kerak.
const deserves = (u) => u.id > 0 && u.gender === 'f' && u.photo && u.visible && !u.girl_gift && db.isAdult(u) && (!u.was_m || u.verified);

// Natija: null yoki { host } - dugonasi uchun sovgʻa olgan qiz (boʻlsa).
async function reward(u) {
  if (!deserves(u)) return null;
  const tag = `frame:${GIFT.frame}|`;
  const [got] = await db.all(
    `UPDATE oyin_users SET girl_gift = ?1, coins = coins + ?2, skin_frame = COALESCE(skin_frame, ?3),
       items = CASE WHEN instr('|' || COALESCE(items, ''), '|' || ?4) > 0 THEN items ELSE COALESCE(items, '') || ?4 END
     WHERE id = ?5 AND girl_gift = 0 RETURNING ref_by`,
    Date.now(), GIFT.coins, GIFT.frame, tag, u.id
  );
  if (!got) return null;
  const host = got.ref_by && (await db.getUser(got.ref_by));
  if (!host || host.gender !== 'f' || host.banned) return { host: null };
  const { n } = await db.one('SELECT COUNT(*) AS n FROM oyin_users WHERE ref_by = ? AND girl_gift > 0', host.id);
  if (n > GIFT.friends) return { host: null };
  await db.run('UPDATE oyin_users SET coins = coins + ? WHERE id = ?', GIFT.friend, host.id);
  return { host };
}

// Botdagi qizlarga bir martalik xabar (kunduzi). Har kimga koʻpi bilan bir marta, qayta ishga tushsa davom etadi.
// Natija: nechta qizga yetgani; vaqti emas yoki allaqachon yuborilgan boʻlsa null.
async function tell(say, now = Date.now(), pause = 150) {
  const hour = new Date(now + 5 * 3600e3).getUTCHours();
  if (hour < 10 || hour >= 21 || (await db.one('SELECT 1 FROM oyin_settings WHERE key = ?', SAID))) return null;
  const rows = await db.all(
    `SELECT * FROM oyin_users WHERE id > 0 AND gender = 'f' AND girl_said = 0 AND banned = 0 AND gone = 0 AND call_off = 0
       AND (age IS NULL OR adult_from <= ?) AND (was_m = 0 OR verified = 1)`, now
  );
  let n = 0;
  for (const u of rows) {
    if (!(await db.all('UPDATE oyin_users SET girl_said = 1 WHERE id = ? AND girl_said = 0 RETURNING id', u.id)).length) continue;
    if (await say(u)) n++;
    await new Promise((r) => setTimeout(r, pause));
  }
  await db.run('INSERT OR REPLACE INTO oyin_settings (key, value) VALUES (?, ?)', SAID, `${dayOf(now)} ${n}`);
  return n;
}

module.exports = { GIFT, reward, tell };
