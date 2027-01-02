// "Bizning dunyomiz": ikki sevishganning umumiy uyi va sevgi daraxti.
// Har kuni har biri uyga bitta narsa qo'yadi va kun savoliga javob beradi. Ikkalasi javob bersa, daraxtda gul ochiladi.
const db = require('./db');
const MAX_TEXT = 120;
const { seal, unseal } = require('./secret');
const { dayOf, DAY_MS, wearing } = require('./rewards');
const { figure } = require('./gender');
const QUESTIONS = require('./juft-savollar');

const PAY = 5; // har kungi ish uchun
const BONUS = 10; // o'sha kuni ikkalasi ham qilsa, har biriga
const COLORS = 4;
// Bosqichlar: avvalgisi bitmaguncha keyingisi ochilmaydi. Rasmlari public/juftlik-rasm.js da.
const STAGES = [
  { devor: 'Devor', yolak: 'Yoʻlak', panjara: 'Panjara' },
  { tom: 'Tom', eshik: 'Eshik', deraza: 'Deraza' },
  { mori: 'Moʻri', deraza2: 'Yana deraza', ayvon: 'Ayvon' },
  { chiroq: 'Fonar', olma: 'Olma daraxti', gulzor: 'Gulzor' },
  { mushuk: 'Mushuk', skameyka: 'Skameyka', pochta: 'Pochta qutisi' },
  { archa: 'Archa', hamak: 'Hamak', hovuz: 'Hovuz' },
  { it: 'Kuchukcha', velosiped: 'Velosiped', savat: 'Gul savati' },
  { stol: 'Choy stoli', atirgul: 'Atirgul', qush: 'Qush uyasi' },
  { buta: 'Yurak buta', ordak: 'Oʻrdaklar', belanchak: 'Belanchak' },
  { chiroqlar: 'Chiroqchalar', sharlar: 'Sharlar', mashina: 'Mashina' },
];
const ITEMS = Object.assign({}, ...STAGES);
const TOTAL = Object.keys(ITEMS).length;

// Bir juftlikning so'rovlari navbat bilan: ikkalasi bir vaqtda bossa ham adashmaydi.
let line = Promise.resolve();
const inLine = (fn) => {
  const next = line.then(fn);
  line = next.catch(() => {});
  return next;
};

const rowOf = (id) => db.one('SELECT * FROM oyin_couples WHERE ended = 0 AND (a = ?1 OR b = ?1)', id);
const otherOf = (c, id) => (c.a === id ? c.b : c.a);
async function current(id) {
  const c = await rowOf(id);
  if (!c) return null;
  const mate = await db.getUser(otherOf(c, id));
  // Bloklangan yoki botdan chetlatilgan odam bilan umumiy uy yopiladi.
  if (!mate || mate.banned || (await db.blocked(id, mate.id))) {
    await db.run('UPDATE oyin_couples SET ended = ? WHERE id = ?', Date.now(), c.id);
    return null;
  }
  return { ...c, mate };
}

// Natija: 'ok' | 'own' | 'gone' | 'adult' | 'mine' (o'zi band) | 'busy' (u band) | 'same' (allaqachon birga)
const pair = (me, hostId, now = Date.now()) => inLine(async () => {
  if (!hostId) return 'gone';
  if (hostId === me.id) return 'own';
  const host = await db.getUser(hostId);
  if (!host || host.banned || (await db.blocked(me.id, hostId))) return 'gone';
  if (!db.isAdult(me)) return 'adult';
  if (!db.isAdult(host)) return 'gone';
  const mine = await current(me.id);
  if (mine) return mine.mate.id === hostId ? 'same' : 'mine';
  if (await current(hostId)) return 'busy';
  await db.run('INSERT INTO oyin_couples (a, b, created_at) VALUES (?, ?, ?)', hostId, me.id, now);
  return 'ok';
});

const nextItems = (own) => {
  const left = STAGES.map((s) => Object.keys(s).filter((k) => !own.has(k)));
  const at = left.findIndex((l) => l.length);
  return at < 0 ? [] : left[at];
};
const dayNo = (day) => Math.round(Date.parse(day) / DAY_MS);
// Savol juftlik boshlangan kundan sanaladi: har kuni yangisi.
const questionOf = (c, day) => QUESTIONS[(((dayNo(day) - dayNo(dayOf(c.created_at))) % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length];

// Ketma-ket necha kun ikkalasi ham kirgan (bugun hali tugamagan bo'lsa, kechagacha).
function streak(rows, now) {
  const days = new Map();
  for (const r of rows) days.set(r.day, (days.get(r.day) || new Set()).add(r.user_id));
  const both = (t) => days.get(dayOf(t))?.size === 2;
  let n = 0;
  for (let t = both(now) ? now : now - DAY_MS; both(t); t -= DAY_MS) n++;
  return n;
}

async function view(me, now = Date.now()) {
  const c = await current(me.id);
  if (!c) return { pair: null };
  const day = dayOf(now);
  const [house, words] = await Promise.all([
    db.all('SELECT * FROM oyin_house WHERE couple = ? ORDER BY day, rowid', c.id),
    db.all('SELECT * FROM oyin_tree WHERE couple = ? ORDER BY day', c.id),
  ]);
  const did = (rows, id) => rows.some((r) => r.day === day && r.user_id === id);
  const byDay = new Map();
  for (const w of words) byDay.set(w.day, { ...byDay.get(w.day), [w.user_id]: w.text });
  const today = byDay.get(day) || {};
  const flowers = [...byDay].filter(([, t]) => t[me.id] !== undefined && t[c.mate.id] !== undefined)
    .map(([d, t]) => ({ day: d, q: questionOf(c, d), mine: t[me.id], theirs: t[c.mate.id] }));
  const face = (u) => ({ name: u.name, figure: figure(u), frame: wearing(u, 'frame') });
  return {
    pair: { me: face(me), mate: face(c.mate), days: dayNo(day) - dayNo(dayOf(c.created_at)) + 1, streak: streak([...house, ...words], now) },
    home: {
      placed: house.map((r) => ({ item: r.item, color: r.color, mine: r.user_id === me.id })), total: TOTAL,
      options: did(house, me.id) ? [] : nextItems(new Set(house.map((r) => r.item))).map((key) => ({ key, name: ITEMS[key] })),
      mine: did(house, me.id), theirs: did(house, c.mate.id),
    },
    tree: { q: questionOf(c, day), mine: today[me.id] ?? null, answered: today[c.mate.id] !== undefined, theirs: today[me.id] !== undefined ? today[c.mate.id] ?? null : null, flowers },
    pay: PAY, bonus: BONUS, left: Math.max(0, Date.parse(`${day}T00:00:00+05:00`) + DAY_MS - now),
  };
}

async function give(c, table, day, id) {
  const { n } = await db.one(`SELECT COUNT(*) AS n FROM ${table} WHERE couple = ? AND day = ?`, c.id, day);
  const add = (coins, who) => ({ sql: 'UPDATE oyin_users SET coins = coins + ? WHERE id = ?', args: [coins, who] });
  await db.batch(n === 2 ? [add(PAY + BONUS, id), add(BONUS, c.mate.id)] : [add(PAY, id)]);
  return { coins: n === 2 ? PAY + BONUS : PAY, both: n === 2 };
}

const clean = (text) => [...String(text ?? '').replace(/[\p{C}<>]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, MAX_TEXT).join('');

// love - tanishuvdagi mosliklar: { matches(id) -> [u], matched(me, id) -> u }
function methods(fail, social, love) {
  const asked = new Map();
  const need = async (me) => (await current(me.id)) || fail('Hali juftingiz yoʻq.');
  const adult = (me) => db.isAdult(me) || fail('Bu boʻlim 18 yoshdan ochiq.', 403);
  const state = async (me) => {
    if (!db.isAdult(me)) return { pair: null, adult: false, age: Boolean(me.age) };
    const v = await view(me);
    if (v.pair) return v;
    const list = (await love.matches(me.id)).slice(0, 12);
    return { pair: null, adult: true, link: social.link(`j_${seal(me.id)}`), matches: list.map((u) => ({ id: seal(u.id), name: u.name, figure: figure(u) })) };
  };
  return {
    couple: state,
    async coupleask(me, { id }) {
      adult(me);
      if (await current(me.id)) fail('Sizda allaqachon umumiy uy bor.');
      const other = unseal(id);
      const u = (other && (await love.matched(me.id, other))) || fail('Bu suhbat endi mavjud emas.', 404);
      const key = `${me.id}:${u.id}`;
      if (Date.now() - (asked.get(key) || 0) < DAY_MS) fail('Taklif yuborilgan. Javobini kuting.');
      if (asked.size > 5000) asked.clear();
      asked.set(key, Date.now());
      if (!(await social.coupleAsk(me, u.id))) fail('Xabar yetib bormadi: u botni toʻxtatgan.');
      return {};
    },
    coupleput: (me, { item, color }) => inLine(async () => {
      adult(me);
      const c = await need(me);
      const day = dayOf();
      const house = await db.all('SELECT * FROM oyin_house WHERE couple = ?', c.id);
      if (house.some((r) => r.day === day && r.user_id === me.id)) fail('Bugungi narsani qoʻydingiz. Ertaga yana bittasi!');
      if (!nextItems(new Set(house.map((r) => r.item))).includes(item)) fail('Buni juftingiz qoʻyib boʻldi. Boshqasini tanlang.', 409);
      if (!Number.isInteger(color) || color < 0 || color >= COLORS) fail('Rangini tanlang.');
      await db.run('INSERT INTO oyin_house (couple, user_id, day, item, color) VALUES (?, ?, ?, ?, ?)', c.id, me.id, day, item, color);
      const got = await give(c, 'oyin_house', day, me.id);
      social.coupleNews(me, c.mate.id, 'uy', ITEMS[item], got.both);
      return { got, ...(await state(me)) };
    }),
    coupleanswer: (me, { text }) => inLine(async () => {
      adult(me);
      const c = await need(me);
      const day = dayOf();
      text = clean(text);
      if (!text) fail('Javobingizni yozing.');
      if (await db.one('SELECT 1 FROM oyin_tree WHERE couple = ? AND user_id = ? AND day = ?', c.id, me.id, day)) fail('Bugungi savolga javob berdingiz.');
      await db.run('INSERT INTO oyin_tree (couple, user_id, day, text) VALUES (?, ?, ?, ?)', c.id, me.id, day, text);
      const got = await give(c, 'oyin_tree', day, me.id);
      social.coupleNews(me, c.mate.id, 'gul', '', got.both);
      return { got, ...(await state(me)) };
    }),
    coupleend: (me) => inLine(async () => {
      const c = await need(me);
      await db.run('UPDATE oyin_couples SET ended = ? WHERE id = ?', Date.now(), c.id);
      return state(me);
    }),
  };
}

module.exports = { STAGES, ITEMS, TOTAL, COLORS, PAY, BONUS, current, pair, view, nextItems, streak, methods };
