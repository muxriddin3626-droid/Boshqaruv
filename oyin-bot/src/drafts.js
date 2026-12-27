// Admin haqiqiy tanishi uchun tayyorlagan anketa. Avval oʻsha odam havolani ochib rozi boʻladi, keyin admin ruxsat beradi.
// Ikkalasi boʻlmaguncha hech kimga koʻrinmaydi.
const crypto = require('crypto');
const db = require('./db');
const region = require('./region');

const KEEP_MS = 7 * 24 * 3600e3;

// "Malika, 22, qiz, Samarqand, oʻzi haqida" - vergul yoki yangi qator bilan. Xato boʻlsa { error }.
function parse(text) {
  const [name, years, sex, place, ...rest] = text.split(/\s*[,\n]\s*/).filter(Boolean);
  const age = Number((years || '').match(/^\d{1,2}/)?.[0]);
  if (!name || !age || !place) return { error: 'Hammasi yozilmagan.' };
  if (age < 18) return { error: 'Tanishuv 18 yoshdan ochiladi.' };
  const gender = /^(qiz|ayol)/i.test(sex) ? 'f' : /^(yigit|o.?g.?il|erkak|bola)/i.test(sex) ? 'm' : null;
  if (!gender) return { error: 'Uchinchi oʻringa «qiz» yoki «yigit» deb yozing.' };
  const where = region.find(place);
  if (!where) return { error: `«${place}» viloyati topilmadi.` };
  return { name: name.slice(0, 40), age, gender, city: place.slice(0, 40), region: where, about: rest.join(', ').slice(0, 300) };
}

async function add(d, photo) {
  const code = crypto.randomBytes(8).toString('hex');
  await db.run('DELETE FROM oyin_drafts WHERE created_at < ?', Date.now() - KEEP_MS);
  await db.run('INSERT INTO oyin_drafts (code, name, age, gender, city, region, about, photo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    code, d.name, d.age, d.gender, d.city, d.region, d.about, photo, Date.now());
  return code;
}

const get = (code) => db.one('SELECT * FROM oyin_drafts WHERE code = ? AND created_at > ?', String(code), Date.now() - KEEP_MS);

// Bitta havola - bitta odam: birinchi rozi boʻlgan egasi boʻladi.
const agree = async (code, id) =>
  (await db.all('UPDATE oyin_drafts SET owner = ? WHERE code = ? AND owner IS NULL AND created_at > ? RETURNING *', id, code, Date.now() - KEEP_MS))[0] || null;
const waiting = () => db.all('SELECT * FROM oyin_drafts WHERE owner IS NOT NULL AND created_at > ? ORDER BY created_at', Date.now() - KEEP_MS);
// Admin hal qildi: faqat egasi rozi boʻlgan anketa olinadi.
const settle = async (code) => (await db.all('DELETE FROM oyin_drafts WHERE code = ? AND owner IS NOT NULL RETURNING *', code))[0] || null;
const drop = (code) => db.run('DELETE FROM oyin_drafts WHERE code = ? AND owner IS NULL', code);

module.exports = { parse, add, get, agree, waiting, settle, drop };
