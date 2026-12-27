// "Nima yoqmadi?": oʻyinni tashlab ketgan odamga umrida bir marta beriladigan bitta savol.
const db = require('./db');

const ANSWERS = { qiyin: '😵 Qiyin', tushunmadim: '🤷 Tushunmadim', odam: '👤 Odam yoʻq', zerikarli: '😴 Zerikarli' };
const LEFT = ['taslim', 'vaqt', 'kelmadi', 'ketdi'];

// Doskali oʻyinni tashlagan odam (boʻlmasa null). Turnirda soʻralmaydi.
function quitter(g) {
  if (g.tour || !LEFT.includes(g.reason)) return null;
  if (g.status === 'cancelled') return g.fault?.length === 1 ? g.players[g.fault[0]] : null;
  return g.winner ? g.players[g.winner === 'w' ? 'b' : 'w'] : null;
}

// true - endi soʻrasa boʻladi. Ikki marta chaqirilsa ham bir marta true.
const claim = async (id, kind) =>
  id > 0 && (await db.all('UPDATE oyin_users SET why = ?, why_kind = ? WHERE id = ? AND why IS NULL AND banned = 0 AND gone = 0 RETURNING id', '', kind, id)).length > 0;
const answer = async (id, what) =>
  Object.hasOwn(ANSWERS, what) && (await db.all("UPDATE oyin_users SET why = ? WHERE id = ? AND why = '' RETURNING why_kind", what, id))[0]?.why_kind;

// { asked, answers: { qiyin: 3 }, kinds: { 'qiyin chess': 2 } }
async function stats() {
  const s = { asked: 0, answers: {}, kinds: {} };
  for (const r of await db.all('SELECT why, why_kind AS kind, COUNT(*) AS n FROM oyin_users WHERE why IS NOT NULL GROUP BY why, why_kind')) {
    s.asked += r.n;
    if (!r.why) continue;
    s.answers[r.why] = (s.answers[r.why] || 0) + r.n;
    s.kinds[`${r.why} ${r.kind}`] = r.n;
  }
  return s;
}
const text = (s) => {
  const rows = Object.entries(s.answers).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${ANSWERS[k]}: ${n}`);
  return `\n\n<b>Oʻyinni tashlaganlar nima dedi</b>\n${s.asked} kishidan soʻraldi\n${rows.join('\n') || 'Hali javob yoʻq'}`;
};

module.exports = { ANSWERS, quitter, claim, answer, stats, text };
