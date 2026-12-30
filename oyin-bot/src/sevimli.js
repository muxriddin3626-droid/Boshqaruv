// Qaysi oʻyinni kim koʻp oʻynaydi: qizlar va yigitlar alohida. Faqat jami sonlar, ism ham ID ham yoʻq.
const db = require('./db');
const katalog = require('./katalog');
const { isGirl } = require('./gender');

// Natija: { qiz: { jami, oyin: { kind: [oʻynagan odam, qayta oʻynagan odam, jami oʻyin] } }, yigit: ... }
async function stats() {
  const [users, tastes, solo] = await Promise.all([
    db.all('SELECT id, name, gender, figure FROM oyin_users WHERE id > 0'),
    db.all('SELECT user_id, kind, n FROM oyin_tastes WHERE user_id > 0'),
    db.all('SELECT user_id, kind, max(level, 1) AS n FROM oyin_solo WHERE user_id > 0'),
  ]);
  const s = { qiz: { jami: 0, oyin: {} }, yigit: { jami: 0, oyin: {} } };
  const sex = new Map(users.map((u) => [u.id, isGirl(u) ? 'qiz' : u.gender || u.figure ? 'yigit' : null])); // jinsi nomaʼlumlar sanalmaydi
  for (const x of sex.values()) if (x) s[x].jami++;
  // Bir kishilikda "n" bosqich, oʻyin soni emas: qayta oʻynagan deb faqat 2 va undan koʻpi sanaladi.
  for (const r of [...tastes, ...solo.map((r) => ({ ...r, kind: `y:${r.kind}` }))]) {
    const x = sex.get(r.user_id);
    if (!x) continue;
    const row = (s[x].oyin[r.kind] ||= [0, 0, 0]);
    row[0]++;
    if (r.n > 1) row[1]++;
    row[2] += r.n;
  }
  return s;
}

const names = new Map(katalog.LIST.flatMap((g) => g.games.map((x) => [x.id, `${x.icon} ${x.name}`])));
const top = (box, k) => Object.entries(box.oyin).sort((a, b) => b[1][0] - a[1][0] || b[1][2] - a[1][2]).slice(0, k);

function text(s) {
  const rows = (box, k) => top(box, k).map(([id, [n, again]], i) => `${i + 1}. ${names.get(id) || id}: ${n} kishi, qayta oʻynagan ${again}`).join('\n') || 'Hali yoʻq';
  return `🎀 <b>Qizlar koʻp oʻynaydigan oʻyinlar</b> (${s.qiz.jami} qiz)\n${rows(s.qiz, 12)}\n\n👦 <b>Yigitlarda</b> (${s.yigit.jami} yigit)\n${rows(s.yigit, 6)}` +
    '\n\n<i>Jinsi anketasi, odamchasi yoki ismidan olingan. Nomaʼlumlar sanalmagan.</i>';
}

module.exports = { stats, text };
