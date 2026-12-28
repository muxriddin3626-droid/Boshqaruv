// Bir martalik xabar: tanlangan odamlarga kunduzi, har kimga koʻpi bilan bir marta. Bot qayta ishga tushsa davom etadi.
const db = require('./db');
const { dayOf } = require('./rewards');

// key - "yuborib boʻlindi" yozuvi, column - oyin_users dagi "shunga yuborilgan" belgisi, where - kimlarga.
// Natija: nechta odamga yetgani; vaqti emas yoki allaqachon yuborilgan boʻlsa null.
async function once({ key, column, where }, say, now = Date.now(), pause = 150) {
  const hour = new Date(now + 5 * 3600e3).getUTCHours();
  if (hour < 10 || hour >= 21 || (await db.one('SELECT 1 FROM oyin_settings WHERE key = ?', key))) return null;
  const rows = await db.all(
    `SELECT * FROM oyin_users WHERE id > 0 AND ${column} = 0 AND banned = 0 AND gone = 0 AND call_off = 0 AND ${where}`, now
  );
  let n = 0;
  for (const u of rows) {
    if (!(await db.all(`UPDATE oyin_users SET ${column} = 1 WHERE id = ? AND ${column} = 0 RETURNING id`, u.id)).length) continue;
    if (await say(u)) n++;
    await new Promise((r) => setTimeout(r, pause));
  }
  await db.run('INSERT OR REPLACE INTO oyin_settings (key, value) VALUES (?, ?)', key, `${dayOf(now)} ${n}`);
  return n;
}

// Yigitlarga: "Birinchi chiqish" xizmati haqida. 18 yoshga toʻlmaganlarga va xizmatni olganlarga bormaydi.
const TOP = { key: 'top_said', column: 'top_said', where: "gender = 'm' AND (age IS NULL OR adult_from <= ?1) AND top_until <= ?1" };

module.exports = { once, TOP };
