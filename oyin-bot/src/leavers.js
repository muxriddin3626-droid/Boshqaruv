// Botni bloklab ketganlar hisobi: Telegram sababini aytmaydi, shuning uchun ketganlar bilan qolganlar solishtiriladi.
const db = require('./db');
const subs = require('./subs');
const { isGirl } = require('./gender');

const MIN = 60 * 1000;
const add = (box, key, left) => {
  box[key] ||= [0, 0]; // [jami, ketgan]
  box[key][0]++;
  if (left) box[key][1]++;
};
const STAY = [['10 daqiqa ichida', 10 * MIN], ['1 soat ichida', 60 * MIN], ['1 kun ichida', 24 * 60 * MIN], ['1 kundan keyin', Infinity]];

async function stats() {
  const [users, tastes, live] = await Promise.all([
    db.all('SELECT id, name, gender, figure, visible, created_at, gone, gone_why, call_quiet, msgs_used, likes_used, sub_until FROM oyin_users WHERE id > 0'),
    db.all('SELECT user_id, SUM(n) AS n FROM oyin_tastes GROUP BY user_id'),
    db.all('SELECT white AS id FROM oyin_games WHERE white > 0 AND black > 0 UNION SELECT black FROM oyin_games WHERE white > 0 AND black > 0'),
  ]);
  const games = new Map(tastes.map((r) => [r.user_id, r.n]));
  const withPerson = new Set(live.map((r) => r.id));
  const s = { jami: users.length, ketgan: 0, oyin: {}, raqib: {}, jins: {}, anketa: {}, taklif: {}, bepul: {}, vaqt: {}, oxirgi: {} };
  for (const u of users) {
    const left = u.gone > 0;
    const n = games.get(u.id) || 0;
    if (left) s.ketgan++;
    add(s.oyin, n === 0 ? 'oʻynamagan' : n < 3 ? '1-2 ta' : '3+ ta', left);
    if (n) add(s.raqib, withPerson.has(u.id) ? 'odam bilan' : 'odam uchramagan', left);
    add(s.jins, isGirl(u) ? 'qiz' : u.gender || u.figure ? 'yigit' : 'nomaʼlum', left);
    add(s.anketa, u.visible ? 'bor' : 'yoʻq', left);
    add(s.taklif, u.call_quiet ? 'olgan' : 'olmagan', left);
    if (!subs.writesFree(u)) add(s.bepul, !subs.msgsLeft(u) || !subs.likesLeft(u) ? 'tugagan' : 'bor', left);
    if (!left) continue;
    if (u.created_at) {
      const key = STAY.find(([, ms]) => u.gone - u.created_at < ms)[0];
      s.vaqt[key] = (s.vaqt[key] || 0) + 1;
    }
    if (u.gone_why) s.oxirgi[u.gone_why] = (s.oxirgi[u.gone_why] || 0) + 1;
  }
  return s;
}

// Kirgan kunidan qat'i nazar solishtirsa bo'ladigan o'lchov: birinchi soatda ketganmi. Hali bir soat bo'lmaganlar sanalmaydi.
const HOUR = 60 * MIN;
const dayOf = (ms) => new Date(ms + 5 * HOUR).toISOString().slice(5, 10); // Toshkent kuni

// Ketishdan oldin nima bo'lgan: birinchi va oxirgi o'yin, natijasi, o'yindan keyin qancha o'tib ketgan.
async function deep(now = Date.now()) {
  const [users, duels, tables, written] = await Promise.all([
    db.all('SELECT id, name, gender, figure, visible, created_at, gone FROM oyin_users WHERE id > 0 AND banned = 0'),
    db.all('SELECT kind, white, black, status, winner, length(moves) AS len, created_at FROM oyin_games WHERE status != \'waiting\''),
    db.all("SELECT kind, seats, status, length(moves) AS len, created_at FROM oyin_parties WHERE status NOT IN ('open', 'cancelled')"),
    db.all('SELECT CASE from_id WHEN a THEN b ELSE a END AS id, COUNT(*) AS n FROM oyin_messages WHERE from_id > 0 GROUP BY 1'),
  ]);
  const first = new Map();
  const last = new Map();
  const put = (id, g) => {
    if (id <= 0) return;
    if (!first.has(id) || g.at < first.get(id).at) first.set(id, g);
    if (!last.has(id) || g.at > last.get(id).at) last.set(id, g);
  };
  for (const g of duels) {
    for (const [id, c] of [[g.white, 'w'], [g.black, 'b']]) {
      const end = g.status === 'cancelled' ? 'boshida tashlangan' : g.status === 'active' ? 'tugamagan' : g.len < 8 ? 'boshida tashlangan' : g.winner === c ? 'yutgan' : g.winner === 'w' || g.winner === 'b' ? 'yutqazgan' : 'durang';
      put(id, { kind: g.kind, at: g.created_at, end });
    }
  }
  for (const t of tables) for (const id of JSON.parse(t.seats)) put(id, { kind: `p:${t.kind}`, at: t.created_at, end: null });
  const inbox = new Map(written.map((r) => [r.id, r.n]));
  const s = { kun: {}, birinchi: {}, oxirgi: {}, natija: {}, oraliq: {}, jins1soat: {}, qizAnketa: {}, qizXabar: {} };
  for (const u of users) {
    const left = u.gone > 0;
    const quick = left && u.gone - u.created_at < HOUR;
    const sex = isGirl(u) ? 'qiz' : u.gender || u.figure ? 'yigit' : 'nomaʼlum';
    const [f, l] = [first.get(u.id), last.get(u.id)];
    if (u.created_at && now - u.created_at > HOUR) {
      add(s.kun, dayOf(u.created_at), quick);
      add(s.jins1soat, sex, quick);
      if (f) add(s.birinchi, f.kind, quick);
    }
    if (l) add(s.oxirgi, l.kind, left);
    if (l?.end) add(s.natija, l.end, left);
    if (sex === 'qiz') {
      add(s.qizAnketa, u.visible ? 'bor' : 'yoʻq', left);
      add(s.qizXabar, inbox.get(u.id) ? 'xabar olgan' : 'olmagan', left);
    }
    if (left) {
      const gap = l ? u.gone - l.at : null;
      const key = gap === null ? 'oʻynamagan' : gap < 0 ? 'nomaʼlum' : gap < 3 * MIN ? '3 daqiqa' : gap < 10 * MIN ? '10 daqiqa' : gap < HOUR ? '1 soat' : 'keyinroq';
      s.oraliq[key] = (s.oraliq[key] || 0) + 1;
    }
  }
  return s;
}

const WHY = { chaqiruv: '20:00 dagi chaqiruv', taklif: '«Oʻynaysizmi?» taklifi', obuna: 'obuna yoki toʻlov', turnir: 'turnir eslatmasi', tanishuv: 'tanishuv xabari', oyin: 'oʻyin xabari', menyu: 'menyu', boshqa: 'boshqa' };
const pct = (part, all) => (all ? Math.round((part / all) * 100) : 0);

function text(s) {
  const rows = (title, box) => `\n\n<b>${title}</b>\n${Object.entries(box).map(([k, [all, left]]) => `${k}: ${all} kishidan ${left} tasi ketgan (${pct(left, all)}%)`).join('\n')}`;
  const plain = (title, list) => (list.length ? `\n\n<b>${title}</b>\n${list.map(([k, n]) => `${k}: ${n}`).join('\n')}` : '');
  return `🚪 <b>Nega ketishyapti?</b>\nJami ${s.jami} kishi, botni bloklagan ${s.ketgan} (${pct(s.ketgan, s.jami)}%).` +
    plain('Kirgandan keyin qancha turgan', STAY.filter(([k]) => s.vaqt[k]).map(([k]) => [k, s.vaqt[k]])) +
    plain('Ketishdan oldingi oxirgi xabar', Object.entries(s.oxirgi).sort((a, b) => b[1] - a[1]).map(([k, n]) => [WHY[k] || k, n])) +
    rows('Nechta oʻyin oʻynagan', s.oyin) + rows('Raqibi', s.raqib) + rows('«Oʻynaysizmi?» taklifi', s.taklif) +
    rows('Bepul ❤️ va xabarlari', s.bepul) + rows('Jinsi', s.jins) + rows('Anketasi', s.anketa) +
    '\n\n<i>Foizi katta qator sababga yaqinroq. Telegram aniq sababni aytmaydi.</i>';
}

module.exports = { stats, deep, text };
