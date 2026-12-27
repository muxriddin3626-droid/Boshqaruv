// Yangi odamning dastlabki 3 oʻyini: birinchisiga sovgʻa, uchinchisiga sandiq. Har kimga bir marta.
const db = require('./db');

const NEED = 3;
const FIRST = 100;
const CHEST = 200;
const NEW_MS = 7 * 24 * 60 * 60 * 1000;

const isNew = (u, now = Date.now()) => u.starts < NEED && u.created_at > now - NEW_MS;

// Robot yengil oʻynaydigan odam: dastlabki 3 oʻyini yoki "qiyin" deb javob bergan.
const soft = (u) => Boolean(u) && (isNew(u) || u.why === 'qiyin');

// Tugagan oʻyin sanaladi. Natija: aytiladigan gap yoki null (yangi odam emas).
async function played(id, now = Date.now()) {
  const u = await db.getUser(id);
  if (!u || !isNew(u, now)) return null;
  // Bu sovgʻa chiqishidan oldin koʻp oʻynab boʻlgan odamga "birinchi oʻyin" deyilmaydi.
  if (!u.starts && ((await db.one('SELECT SUM(n) AS n FROM oyin_tastes WHERE user_id = ?', id)).n || 0) > NEED) {
    await db.setUser(id, { starts: NEED });
    return null;
  }
  const [row] = await db.all(
    'UPDATE oyin_users SET coins = coins + CASE starts WHEN 0 THEN ? WHEN ? THEN ? ELSE 0 END, starts = starts + 1 WHERE id = ? AND starts < ? RETURNING starts',
    FIRST, NEED - 1, CHEST, id, NEED
  );
  if (!row) return null;
  if (row.starts === 1) return `🎉 Birinchi oʻyin uchun +${FIRST} 🪙! Yana ${NEED - 1} ta oʻynang, sandiq ochiladi`;
  if (row.starts < NEED) return `🎁 Sandiqqa yana ${NEED - row.starts} ta oʻyin qoldi`;
  return `🎁 Sandiq ochildi: +${CHEST} 🪙!`;
}

module.exports = { NEED, FIRST, CHEST, isNew, soft, played };
