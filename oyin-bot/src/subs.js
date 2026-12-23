// Xabar yozish obunasi. To'lov - Telegram Stars (XTR).
const db = require('./db');

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS = 30;
const STARS = Math.floor(Number(process.env.SUB_STARS)) || 60;
const PRICE = process.env.SUB_PRICE || '15 000 soʻm';
const PAYLOAD = 'obuna-30';

const active = (user) => Boolean(user && user.sub_until > Date.now());

// Mavjud muddat ustiga qo'shiladi (manfiy kun - qaytarilganda ayiriladi).
async function extend(userId, days) {
  const rows = await db.all(
    'UPDATE oyin_users SET sub_until = max(sub_until, ?) + ? WHERE id = ? RETURNING sub_until',
    Date.now(), days * DAY_MS, userId
  );
  return rows[0]?.sub_until ?? null;
}

// To'lovni yozish va muddatni uzaytirish bitta tranzaksiyada: Telegram xabarni
// ikki marta yuborsa ham obuna bir marta qo'shiladi.
async function record(userId, chargeId, stars) {
  await db.batch([
    {
      sql: `UPDATE oyin_users SET sub_until = max(sub_until, ?) + ?
            WHERE id = ? AND NOT EXISTS (SELECT 1 FROM oyin_payments WHERE charge_id = ?)`,
      args: [Date.now(), DAYS * DAY_MS, userId, chargeId],
    },
    {
      sql: 'INSERT OR IGNORE INTO oyin_payments (charge_id, user_id, stars, created_at) VALUES (?, ?, ?, ?)',
      args: [chargeId, userId, stars, Date.now()],
    },
  ]);
  return (await db.getUser(userId)).sub_until;
}

const payment = (chargeId) => db.one('SELECT * FROM oyin_payments WHERE charge_id = ?', chargeId);
const payments = (userId) =>
  db.all('SELECT * FROM oyin_payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 5', userId);

async function markRefunded(p) {
  await db.run('UPDATE oyin_payments SET refunded = 1 WHERE charge_id = ?', p.charge_id);
  const rows = await db.all(
    'UPDATE oyin_users SET sub_until = sub_until - ? WHERE id = ? RETURNING sub_until',
    DAYS * DAY_MS, p.user_id
  );
  return rows[0]?.sub_until ?? 0;
}

const invoice = () => ({
  title: `Xabar yozish: ${DAYS} kun`,
  description: `Efirda va doskada erkin xabar yozish, ${DAYS} kun. Oʻzi qayta yechib olinmaydi.`,
  payload: PAYLOAD,
  provider_token: '', // Stars uchun bo'sh
  currency: 'XTR',
  prices: [{ label: `${DAYS} kunlik obuna`, amount: STARS }],
});

module.exports = { DAYS, STARS, PRICE, PAYLOAD, active, extend, record, payment, payments, markRefunded, invoice };
