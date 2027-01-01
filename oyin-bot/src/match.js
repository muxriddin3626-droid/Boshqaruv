// Tanishuv: moslik savollari, kun juftligi, super like va "haqiqiy odam" belgisi.
const crypto = require('crypto');
const db = require('./db');
const subs = require('./subs');
const { dayOf } = require('./rewards');

// ---------- Moslik ----------

// Javoblar bir chetdan ikkinchisiga tartiblangan: yonma-yon javob - yarim moslik.
const QUIZ = [
  ['Boʻsh kunni qanday oʻtkazasiz?', 'Uyda, tinch', 'Ikkalasi ham', 'Koʻchada, odamlar bilan'],
  ['Qachon tetiksiz?', 'Ertalab', 'Farqi yoʻq', 'Kechasi'],
  ['Xafa boʻlsangiz?', 'Darrov gaplashaman', 'Biroz kutaman', 'Oʻzim tinchlanaman'],
  ['Hozir eng muhimi?', 'Oila', 'Ikkalasi birga', 'Ish va oʻqish'],
  ['Yozishishni qanday yoqtirasiz?', 'Kun boʻyi', 'Kechqurunlari', 'Kam, uchrashgan yaxshi'],
  ['Pul bilan munosabatingiz?', 'Yigʻaman', 'Oʻrtacha', 'Yashab qolay deyman'],
  ['Dam olish deganda?', 'Togʻ va tabiat', 'Farqi yoʻq', 'Katta shahar'],
];
const validQuiz = (a) => Array.isArray(a) && a.length === QUIZ.length && a.every((x) => Number.isInteger(x) && x >= 0 && x < 3);

const listOf = (text) => (text ? text.split('|') : []);

// 0-100 yoki null (ikkovidan biri savollarga javob bermagan).
function score(a, b) {
  if (!a.quiz || !b.quiz) return null;
  const parts = [[0.7, [...a.quiz].reduce((sum, x, i) => sum + 1 - Math.abs(x - b.quiz[i]) / 2, 0) / QUIZ.length]];
  const [x, y] = [listOf(a.interests), listOf(b.interests)];
  if (x.length && y.length) parts.push([0.2, x.filter((i) => y.includes(i)).length / Math.min(x.length, y.length)]);
  if (a.goal && b.goal) parts.push([0.1, a.goal === b.goal ? 1 : 0]);
  return Math.round((100 * parts.reduce((s, [w, v]) => s + w * v, 0)) / parts.reduce((s, [w]) => s + w, 0));
}

// Super like bosganlar oldinda, keyin "Birinchi chiqish" olganlar, keyin moslik bo'yicha. Viloyat ta'sir qilmaydi (faqat filtrda).
const rank = (me, u, paid) => (u.sup ? 1000 : 0) + (paid && subs.onTop(u) ? 500 : 0) + (score(me, u) ?? 45);
const sorted = (me, list, paid = true) => list.map((u) => [rank(me, u, paid), u]).sort((a, b) => b[0] - a[0]).map(([, u]) => u);
const deck = async (me) => sorted(me, await db.profiles(me, 40)).slice(0, 20);

// Har kuni bitta eng mos odam. Tanlangani kun davomida o'zgarmaydi; javob berilsa yo'qoladi.
async function pairOf(me, now = Date.now()) {
  const day = dayOf(now);
  let row = await db.one('SELECT peer_id FROM oyin_pairs WHERE user_id = ? AND day = ?', me.id, day);
  if (!row) {
    const best = sorted(me, await db.profiles(me, 100), false)[0]; // kun juftligi pulga emas, moslikka qaraydi
    if (!best) return null;
    await db.run('INSERT OR IGNORE INTO oyin_pairs (user_id, day, peer_id) VALUES (?, ?, ?)', me.id, day, best.id);
    row = await db.one('SELECT peer_id FROM oyin_pairs WHERE user_id = ? AND day = ?', me.id, day);
  }
  return (await db.profiles(me, 1, row.peer_id))[0] || null;
}

// ---------- Super like ----------

const SUPERS = { free: 1, sub: 3 }; // kuniga
const supersMax = (u) => (subs.active(u) ? SUPERS.sub : SUPERS.free);
async function supersLeft(u) {
  const { n } = await db.one('SELECT COUNT(*) AS n FROM oyin_supers WHERE from_id = ? AND day = ?', u.id, dayOf());
  return Math.max(0, supersMax(u) - n);
}
// Limit bitta so'rovda tekshiriladi: ikki marta bosilsa ham ortiqcha ketmaydi.
async function useSuper(u, to) {
  const rows = await db.all(
    `INSERT INTO oyin_supers (from_id, to_id, day) SELECT ?1, ?2, ?3
     WHERE (SELECT COUNT(*) FROM oyin_supers WHERE from_id = ?1 AND day = ?3) < ?4 ON CONFLICT DO NOTHING RETURNING day`,
    u.id, to, dayOf(), supersMax(u)
  );
  return rows.length > 0;
}
const backSuper = (from, to) => db.run('DELETE FROM oyin_supers WHERE from_id = ? AND to_id = ?', from, to);

// ---------- Haqiqiy odam belgisi ----------

const POSES = [
  '✌️ Ikki barmogʻingizni koʻrsatib', '👍 Bosh barmogʻingizni koʻrsatib', '✋ Kaftingizni yuzingiz yoniga qoʻyib',
  '👆 Koʻrsatkich barmogʻingiz bilan burningizga tegib', '👌 Barmoqlaringiz bilan doira yasab', '🤙 Qoʻlingiz bilan «telefon» yasab qulogʻingizga tutib',
];
const RETRY_MS = 10 * 60 * 1000;
const lastCheck = (id) => db.one('SELECT * FROM oyin_checks WHERE user_id = ? ORDER BY id DESC LIMIT 1', id);

// Holat: 'ok' | 'pending' | 'rejected' | null
async function checkState(u) {
  if (u.verified) return 'ok';
  const c = await lastCheck(u.id);
  return ['pending', 'rejected'].includes(c?.status) ? c.status : null;
}
// Holatni so'raydi: admin selfini aynan shu poza bilan solishtiradi (eski rasm yaramaydi).
async function poseFor(id) {
  const c = await lastCheck(id);
  if (c?.status === 'asked') return c.pose;
  const pose = POSES[crypto.randomInt(POSES.length)];
  await db.run("INSERT INTO oyin_checks (user_id, pose, status, created_at) VALUES (?, ?, 'asked', ?)", id, pose, Date.now());
  return pose;
}
const tooSoon = async (id) =>
  Boolean(await db.one("SELECT 1 FROM oyin_checks WHERE user_id = ? AND status IN ('pending', 'rejected') AND created_at > ?", id, Date.now() - RETRY_MS));
const submitCheck = async (id, fileId) =>
  (await db.all("UPDATE oyin_checks SET status = 'pending', file_id = ?, created_at = ? WHERE id = (SELECT max(id) FROM oyin_checks WHERE user_id = ?) AND status = 'asked' RETURNING *", fileId, Date.now(), id))[0] || null;

// Selfi kelishi bilan belgi beriladi ('auto'), admin keyin ko'rib bekor qila oladi. Adminni kutadiganlar:
// selfisi avval rad etilgan odam va jinsini qizga o'zgartirgan yigit (belgi unga bepul yozishni ham ochadi).
async function autoCheck(c, u) {
  if ((u.gender === 'f' && u.was_m) || (await db.one("SELECT 1 FROM oyin_checks WHERE user_id = ? AND status IN ('rejected', 'bad')", u.id))) return false;
  if (!(await db.all("UPDATE oyin_checks SET status = 'auto' WHERE id = ? AND status = 'pending' RETURNING id", c.id)).length) return false;
  await db.setUser(u.id, { verified: 1 });
  return true;
}

// Bitta so'rov bir marta hal qilinadi. Selfi havolasi bazada qolmaydi.
async function decideCheck(id, ok) {
  const [c] = await db.all("UPDATE oyin_checks SET status = ?, file_id = NULL WHERE id = ? AND status IN ('pending', 'auto') RETURNING *", ok ? 'approved' : 'rejected', id);
  if (c) await db.setUser(c.user_id, { verified: ok ? 1 : 0 });
  return c || null;
}
const pendingChecks = () => db.all("SELECT * FROM oyin_checks WHERE status IN ('pending', 'auto') ORDER BY id LIMIT 10");
// Yangi rasm qo'yilsa belgi olinadi: tasdiqdan keyin boshqaning rasmini qo'yib bo'lmasin.
const dropCheck = (id) =>
  db.batch([
    { sql: 'UPDATE oyin_users SET verified = 0 WHERE id = ?', args: [id] },
    { sql: "UPDATE oyin_checks SET status = 'old', file_id = NULL WHERE user_id = ? AND status IN ('pending', 'auto', 'asked')", args: [id] },
  ]);

const wipe = (id) =>
  db.batch([
    // Rad etilgani eslab qolinadi: anketani o'chirib ochgan odam belgini avtomatik ololmaydi.
    { sql: "UPDATE oyin_checks SET status = 'bad' WHERE user_id = ? AND status = 'rejected'", args: [id] },
    { sql: "DELETE FROM oyin_checks WHERE user_id = ? AND status != 'bad'", args: [id] },
    { sql: 'DELETE FROM oyin_supers WHERE to_id = ?', args: [id] },
    { sql: 'DELETE FROM oyin_pairs WHERE user_id = ?1 OR peer_id = ?1', args: [id] },
  ]);

// Suhbatni boshlash uchun tayyor savollar.
const OPENERS = [
  'Bugun kuningiz qanday oʻtdi?', 'Oxirgi marta nimadan qattiq kuldingiz?', 'Qaysi taomni har kuni yesa ham zerikmaysiz?',
  'Uch kun boʻsh vaqtingiz boʻlsa, qayerga borasiz?', 'Qaysi qoʻshiqni hozir koʻp eshityapsiz?', 'Bolaligingizda kim boʻlmoqchi edingiz?',
  'Choymi yoki kofe?', 'Eng yaxshi koʻrgan filmingiz qaysi?', 'Odamlar sizda birinchi nimani payqaydi?',
  'Yangi narsa oʻrgansangiz, nimani oʻrganardingiz?', 'Shahringizda eng yoqqan joy qaysi?', 'Keling, oʻyinda bellashamizmi? Yutqazgan savolga javob beradi 😄',
];

module.exports = {
  QUIZ, OPENERS, validQuiz, score, deck, pairOf, supersLeft, useSuper, backSuper,
  checkState, poseFor, tooSoon, submitCheck, autoCheck, decideCheck, pendingChecks, dropCheck, wipe,
};
