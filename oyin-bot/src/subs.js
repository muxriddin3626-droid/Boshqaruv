// Xabar yozish obunasi. To'lov kartaga, chekni admin tasdiqlaydi.
const db = require('./db');

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS = 30;
const PRICE = process.env.SUB_PRICE || '15 000 soʻm';

const active = (user) => Boolean(user && user.sub_until > Date.now());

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
async function addReceipt(userId, { fileId, uniqueId, kind }) {
  const reused = await db.one("SELECT 1 FROM oyin_receipts WHERE unique_id = ? AND status != 'rejected'", uniqueId);
  const [row] = await db.all(
    'INSERT INTO oyin_receipts (user_id, file_id, unique_id, kind, reused, created_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING *',
    userId, fileId, uniqueId, kind, reused ? 1 : 0, Date.now()
  );
  return row;
}

// Bitta chek faqat bir marta hal qilinadi (ikki admin birdan bossa ham).
// Natija: false - allaqachon ko'rilgan, aks holda true.
async function decide(id, approved) {
  const statements = [
    { sql: "UPDATE oyin_receipts SET status = ? WHERE id = ? AND status = 'pending'", args: [approved ? 'approved' : 'rejected', id] },
  ];
  if (approved) {
    statements.unshift({
      sql: `UPDATE oyin_users SET sub_until = max(sub_until, ?) + ?
            WHERE id = (SELECT user_id FROM oyin_receipts WHERE id = ? AND status = 'pending')`,
      args: [Date.now(), DAYS * DAY_MS, id],
    });
  }
  return (await db.batch(statements)).at(-1).rowsAffected > 0;
}

module.exports = { DAYS, PRICE, active, extend, card, setCard, pendingOf, pending, receipt, addReceipt, decide };
