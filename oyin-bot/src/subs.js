// Obuna (cheksiz ❤️ va xabar) va sovg'a cheklari. To'lov kartaga: chek kelishi bilan ochiladi, admin keyin tekshiradi.
const db = require('./db');
const { isGirl, figure } = require('./gender');

const DAY_MS = 24 * 60 * 60 * 1000;
// Obuna turlari, arzonidan boshlab.
const PLANS = [
  { days: 7, price: '20 000 soʻm' },
  { days: 15, price: '30 000 soʻm' },
  { days: 30, price: '45 000 soʻm' },
];
// Shu vaqtgacha kelgan cheklar eski narxda toʻlangan: admin eski summani koʻradi.
const BEFORE = [
  [1798627700000, { 7: '15 000 soʻm', 15: '20 000 soʻm', 30: '40 000 soʻm' }],
  [1798788886000, { 15: '25 000 soʻm' }],
];
// Birinchi chiqish: obunadan alohida xizmat, anketa tanishuvda oldinda koʻrinadi.
const TOP = { days: 7, price: '15 000 soʻm' };
const onTop = (user) => Boolean(user && user.top_until > Date.now());
const FROM = `${PLANS[0].price}dan`; // "20 000 soʻmdan"
const LIST = PLANS.map((p) => `${p.days} kun - ${p.price}`).join('\n');
const plan = (days) => PLANS.find((p) => p.days === Number(days)) || null;
// Obuna turlari chiqishidan oldingi cheklarda muddat yozilmagan: ular 30 kunga, 15 000 soʻmdan edi.
const OLD = { days: 30, price: '15 000 soʻm' };
const planOf = (r) => {
  if (r.top) return TOP;
  if (!r.days) return OLD;
  const old = BEFORE.find(([until, prices]) => r.created_at < until && prices[r.days]);
  if (old) return { days: r.days, price: old[1][r.days] };
  return plan(r.days) || { days: r.days, price: '' };
};

// Obunasiz bir martalik bepul imkoniyat.
const limit = (value, fallback) => (Number.isInteger(Number(value || NaN)) ? Number(value) : fallback);
const FREE_LIKES = limit(process.env.FREE_LIKES, 3);
const FREE_MSGS = limit(process.env.FREE_MSGS, 5);

const active = (user) => Boolean(user && user.sub_until > Date.now());

const likesLeft = (u) => Math.max(0, FREE_LIKES - u.likes_used);
// Qizlarga yozish bepul. Avval "yigit" bo'lib, keyin jinsini almashtirgan odam
// "Haqiqiy odam" ✓ tekshiruvidan o'tmaguncha bu imtiyozni olmaydi.
const girl = (u) => Boolean(u && u.gender === 'f' && (!u.was_m || u.verified));
const writesFree = (u) => active(u) || girl(u);
// Yigit qizga faqat obuna bilan yozadi, bepul xabar unga oʻtmaydi. Qiz deb ekranda qizcha boʻlib koʻringan odam hisoblanadi.
const toGirl = (u, peer) => Boolean(peer && peer.id > 0 && (isGirl(peer) || figure(peer) === 'f') && !(isGirl(u) && (!u.was_m || u.verified)));
const msgsLeft = (u, peer) => (toGirl(u, peer) ? 0 : Math.max(0, FREE_MSGS - u.msgs_used));
const canWrite = (u, peer) => writesFree(u) || msgsLeft(u, peer) > 0;

// free(odam) - obuna yoki qizlar imtiyozi. Obuna bo'lsa bepul, bo'lmasa bitta bepul imkoniyatni sarflaydi. Qolmagan bo'lsa false.
const spend = (column, max, free) => async (userId, peer) => {
  const user = await db.getUser(userId);
  if (free(user)) return true;
  if (column === 'msgs_used' && toGirl(user, peer)) return false;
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

// To'lov kartalari: [{ number, owner, brand }]. Eski yozuvda bitta karta obyekt bo'lib turgan.
const MAX_CARDS = 4;
const brand = (number) =>
  /^(8600|5614|6262)/.test(number) ? 'Uzcard' : /^9860/.test(number) ? 'Humo' : /^4/.test(number) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(number) ? 'Mastercard' : 'Karta';
const groups = (number) => number.replace(/(\d{4})(?=\d)/g, '$1 ');

async function cards() {
  const row = await db.one("SELECT value FROM oyin_settings WHERE key = 'card'");
  return (row ? [].concat(JSON.parse(row.value)) : []).map(({ number, owner }) => ({ number, owner, brand: brand(number) }));
}

const saveCards = (list) =>
  db.run("INSERT OR REPLACE INTO oyin_settings (key, value) VALUES ('card', ?)", JSON.stringify(list.map(({ number, owner }) => ({ number, owner }))));

// Raqam terishda xato bo'lsa pul begonaga ketadi: Visa va Mastercard nazorat raqami bilan tekshiriladi.
const luhn = (number) => [...number].reverse().reduce((sum, d, i) => sum + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : Number(d)), 0) % 10 === 0;

// Shu raqam bor bo'lsa ismi yangilanadi. Natija: 'ok' | 'wrong' | 'full'
async function addCard({ number, owner }) {
  if (['Visa', 'Mastercard'].includes(brand(number)) && !luhn(number)) return 'wrong';
  const list = await cards();
  const same = list.find((c) => c.number === number);
  if (same) same.owner = owner;
  else if (list.length >= MAX_CARDS) return 'full';
  else list.push({ number, owner });
  await saveCards(list);
  return 'ok';
}

// Oxirgi karta o'chmaydi, aks holda to'lov to'xtab qoladi.
async function dropCard(number) {
  const list = await cards();
  const rest = list.filter((c) => c.number !== number);
  if (!rest.length) return false;
  await saveCards(rest);
  return true;
}

const pendingOf = (userId) => db.one("SELECT id FROM oyin_receipts WHERE user_id = ? AND status = 'pending'", userId);
// Admin ko'rishi kerak bo'lganlar: kutayotgan va darrov ochilgan cheklar.
const pending = () => db.all("SELECT * FROM oyin_receipts WHERE status IN ('pending', 'auto') ORDER BY id LIMIT 10");
const receipt = (id) => db.one('SELECT * FROM oyin_receipts WHERE id = ?', id);

// reused - aynan shu fayl avval ham yuborilgan (eski chekni qayta ishlatish).
async function addReceipt(userId, { fileId, uniqueId, kind, gift = null, peerId = null, days = null, top = false }) {
  const reused = await db.one("SELECT 1 FROM oyin_receipts WHERE unique_id = ? AND status != 'rejected'", uniqueId);
  const [row] = await db.all(
    'INSERT INTO oyin_receipts (user_id, file_id, unique_id, kind, reused, gift, peer_id, days, top, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *',
    userId, fileId, uniqueId, kind, reused ? 1 : 0, gift, peerId, top ? TOP.days : days, top ? 1 : 0, Date.now()
  );
  return row;
}

// Holatlar: pending - admin ruxsatini kutadi; auto - darrov ochilgan, admin hali tekshirmagan;
// approved - pul tushgan; rejected - ruxsat berilmagan; revoked - ochilgan, keyin bekor qilingan.

// Darrov ochsa bo'ladimi? Eski chek, avval bekor qilingan yoki tekshirilmagan cheki bor odam adminni kutadi.
const trusted = async (r) =>
  !r.reused && !(await db.one("SELECT 1 FROM oyin_receipts WHERE user_id = ? AND id != ? AND status IN ('auto', 'revoked', 'pending')", r.user_id, r.id));

// Kutayotgan chekni hal qiladi: obuna qo'shiladi yoki sovg'a suhbatga tushadi.
// Bir marta ishlaydi (ikki admin birdan bossa ham): false - allaqachon ko'rilgan.
async function settle(id, status) {
  const statements = [{ sql: "UPDATE oyin_receipts SET status = ? WHERE id = ? AND status = 'pending'", args: [status, id] }];
  if (status !== 'rejected') {
    statements.unshift(
      ...['sub_until', 'top_until'].map((column, top) => ({
        sql: `UPDATE oyin_users SET ${column} = max(${column}, ?) + ? * (SELECT COALESCE(days, ${OLD.days}) FROM oyin_receipts WHERE id = ?)
              WHERE id = (SELECT user_id FROM oyin_receipts WHERE id = ? AND status = 'pending' AND gift IS NULL AND top = ${top})`,
        args: [Date.now(), DAY_MS, id, id],
      })),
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
const decide = (id, approved) => settle(id, approved ? 'approved' : 'rejected');

// Darrov ochilgan chekni tekshirish. Pul tushmagan bo'lsa faqat shu chek bergan narsa qaytarib olinadi.
async function review(id, paid) {
  const statements = [{ sql: "UPDATE oyin_receipts SET status = ? WHERE id = ? AND status = 'auto'", args: [paid ? 'approved' : 'revoked', id] }];
  if (!paid) {
    statements.unshift(
      ...['sub_until', 'top_until'].map((column, top) => ({
        sql: `UPDATE oyin_users SET ${column} = max(0, ${column} - ? * (SELECT COALESCE(days, ${OLD.days}) FROM oyin_receipts WHERE id = ?))
              WHERE id = (SELECT user_id FROM oyin_receipts WHERE id = ? AND status = 'auto' AND gift IS NULL AND top = ${top})`,
        args: [DAY_MS, id, id],
      })),
      {
        sql: `DELETE FROM oyin_messages WHERE id = (
                SELECT min(m.id) FROM oyin_receipts r JOIN oyin_messages m
                  ON m.a = min(r.user_id, r.peer_id) AND m.b = max(r.user_id, r.peer_id) AND m.from_id = r.user_id
                 AND m.kind = 'gift' AND m.text = r.gift AND m.created_at >= r.created_at
                WHERE r.id = ? AND r.status = 'auto')`,
        args: [id],
      }
    );
  }
  return (await db.batch(statements)).at(-1).rowsAffected > 0;
}

// Kimga qaysi sovg'adan nechta kelgan.
const received = (userId) =>
  db.all("SELECT gift, COUNT(*) AS n FROM oyin_receipts WHERE peer_id = ? AND status IN ('approved', 'auto') GROUP BY gift", userId);

module.exports = {
  PLANS, TOP, onTop, FROM, LIST, plan, planOf, FREE_LIKES, FREE_MSGS, likesLeft, msgsLeft, toGirl, girl, writesFree, canWrite, useLike, useMsg, refundMsg, received,
  active, extend, cards, addCard, dropCard, groups, pendingOf, pending, receipt, addReceipt, decide, trusted, settle, review,
};
