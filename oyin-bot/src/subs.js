// Obuna (cheksiz ❤️ va xabar) va sovg'a cheklari. To'lov kartaga, chekni admin tasdiqlaydi.
const db = require('./db');

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS = 30;
const PRICE = process.env.SUB_PRICE || '15 000 soʻm';

// Obunasiz bir martalik bepul imkoniyat.
const limit = (value, fallback) => (Number.isInteger(Number(value || NaN)) ? Number(value) : fallback);
const FREE_LIKES = limit(process.env.FREE_LIKES, 3);
const FREE_MSGS = limit(process.env.FREE_MSGS, 5);

const active = (user) => Boolean(user && user.sub_until > Date.now());

const likesLeft = (u) => Math.max(0, FREE_LIKES - u.likes_used);
const msgsLeft = (u) => Math.max(0, FREE_MSGS - u.msgs_used);
// Qizlarga yozish bepul. Avval "yigit" bo'lib, keyin jinsini almashtirgan odam
// "Haqiqiy odam" ✓ tekshiruvidan o'tmaguncha bu imtiyozni olmaydi.
const girl = (u) => Boolean(u && u.gender === 'f' && (!u.was_m || u.verified));
const writesFree = (u) => active(u) || girl(u);
const canWrite = (u) => writesFree(u) || msgsLeft(u) > 0;

// free(odam) - obuna yoki qizlar imtiyozi. Obuna bo'lsa bepul, bo'lmasa bitta bepul imkoniyatni sarflaydi. Qolmagan bo'lsa false.
const spend = (column, max, free) => async (userId) => {
  const user = await db.getUser(userId);
  if (free(user)) return true;
  const rows = await db.all(`UPDATE oyin_users SET ${column} = ${column} + 1 WHERE id = ? AND ${column} < ? RETURNING id`, userId, max);
  return rows.length > 0;
};
const useLike = spend('likes_used', FREE_LIKES, active);
const useMsg = spend('msgs_used', FREE_MSGS, writesFree);
// Xabar yetib bormagan bo'lsa, imkoniyat qaytariladi.
const refundMsg = (userId) => db.run('UPDATE oyin_users SET msgs_used = max(0, msgs_used - 1) WHERE id = ?', userId);

// Mavjud muddat ustiga qo'shiladi; 0 kun - obunani bekor qilish.
async function extend(userId, days) {
  const rows = days
    ? await db.all(
        'UPDATE oyin_users SET sub_until = max(sub_until, ?) + ? WHERE id = ? RETURNING sub_until',
        Date.now(), days * DAY_MS, userId
      )
    : await db.all('UPDATE oyin_users SET sub_until = 0 WHERE id = ? RETURNING sub_until', userId);
  return rows[0]?.sub_until ?? null;
}

async function card() {
  const row = await db.one("SELECT value FROM oyin_settings WHERE key = 'card'");
  return row && JSON.parse(row.value); // { number, owner }
}

const setCard = (value) =>
  db.run("INSERT OR REPLACE INTO oyin_settings (key, value) VALUES ('card', ?)", JSON.stringify(value));

const pendingOf = (userId) => db.one("SELECT id FROM oyin_receipts WHERE user_id = ? AND status = 'pending'", userId);
const pending = () => db.all("SELECT * FROM oyin_receipts WHERE status = 'pending' ORDER BY id LIMIT 10");
const receipt = (id) => db.one('SELECT * FROM oyin_receipts WHERE id = ?', id);

// reused - aynan shu fayl avval ham yuborilgan (eski chekni qayta ishlatish).
async function addReceipt(userId, { fileId, uniqueId, kind, gift = null, peerId = null }) {
  const reused = await db.one("SELECT 1 FROM oyin_receipts WHERE unique_id = ? AND status != 'rejected'", uniqueId);
  const [row] = await db.all(
    'INSERT INTO oyin_receipts (user_id, file_id, unique_id, kind, reused, gift, peer_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *',
    userId, fileId, uniqueId, kind, reused ? 1 : 0, gift, peerId, Date.now()
  );
  return row;
}

// Bitta chek faqat bir marta hal qilinadi (ikki admin birdan bossa ham).
// Natija: false - allaqachon ko'rilgan, aks holda true. Sovg'a suhbatga xabar bo'lib tushadi.
async function decide(id, approved) {
  const statements = [
    { sql: "UPDATE oyin_receipts SET status = ? WHERE id = ? AND status = 'pending'", args: [approved ? 'approved' : 'rejected', id] },
  ];
  if (approved) {
    statements.unshift(
      {
        sql: `UPDATE oyin_users SET sub_until = max(sub_until, ?) + ?
              WHERE id = (SELECT user_id FROM oyin_receipts WHERE id = ? AND status = 'pending' AND gift IS NULL)`,
        args: [Date.now(), DAYS * DAY_MS, id],
      },
      {
        sql: `INSERT INTO oyin_messages (a, b, from_id, kind, text, created_at)
              SELECT min(user_id, peer_id), max(user_id, peer_id), user_id, 'gift', gift, ?
              FROM oyin_receipts WHERE id = ? AND status = 'pending' AND gift IS NOT NULL`,
        args: [Date.now(), id],
      }
    );
  }
  return (await db.batch(statements)).at(-1).rowsAffected > 0;
}

// Kimga qaysi sovg'adan nechta kelgan.
const received = (userId) =>
  db.all("SELECT gift, COUNT(*) AS n FROM oyin_receipts WHERE peer_id = ? AND status = 'approved' GROUP BY gift", userId);

module.exports = {
  DAYS, PRICE, FREE_LIKES, FREE_MSGS, likesLeft, msgsLeft, girl, writesFree, canWrite, useLike, useMsg, refundMsg, received,
  active, extend, card, setCard, pendingOf, pending, receipt, addReceipt, decide,
};
