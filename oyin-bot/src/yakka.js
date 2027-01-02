// Bir kishilik o'yinlar: bosqich, rekord, kichik tanga mukofoti va "Mening mushugim".
// Tanga faqat o'yin ichida ishlatiladi, shuning uchun kunlik chegara yetarli himoya.
const db = require('./db');
const { dayOf, DAY_MS } = require('./rewards');

const LEVELS = ['suv', 'uchta', 'avtobus', 'kosinka', 'rasm']; // bosqichma-bosqich
const SCORES = ['blok', 'son']; // rekord uchun
const KINDS = [...LEVELS, 'mushuk', ...SCORES];
const NAMES = {
  suv: ['🧪', 'Rangli suvlar'], uchta: ['🌸', 'Uchtasini top'], mushuk: ['🐱', 'Mening mushugim'], blok: ['🧱', 'Bloklar'],
  avtobus: ['🚌', 'Avtobus bekati'], kosinka: ['♠️', 'Kosinka'], rasm: ['🖍️', 'Raqamli boʻyash'], son: ['🔢', '2048'],
};
const WIN = 5;
const TENTH = 30; // har 10-bosqich
const RECORD = 5;
const DAILY = 100; // bir kunda shu o'yinlardan yig'iladigan eng ko'p tanga
const HELP = 15;
const FAST_MS = 2500; // bundan tez yutib bo'lmaydi

const row = (id, kind) => db.one('SELECT * FROM oyin_solo WHERE user_id = ? AND kind = ?', id, kind);
const start = (id, kind) => db.run('INSERT OR IGNORE INTO oyin_solo (user_id, kind) VALUES (?, ?)', id, kind);
const coinsOf = async (id) => (await db.getUser(id)).coins;

// Kunlik chegaradan oshmagan qismi beriladi.
async function pay(id, coins, now) {
  const day = dayOf(now);
  const had = (await db.one("SELECT n FROM oyin_daily WHERE user_id = ? AND day = ? AND what = 'yakka'", id, day))?.n || 0;
  const give = Math.max(0, Math.min(coins, DAILY - had));
  if (!give) return 0;
  await db.batch([
    { sql: "INSERT INTO oyin_daily (user_id, day, what, n) VALUES (?1, ?2, 'yakka', ?3) ON CONFLICT(user_id, day, what) DO UPDATE SET n = n + ?3", args: [id, day, give] },
    { sql: 'UPDATE oyin_users SET coins = coins + ? WHERE id = ?', args: [give, id] },
  ]);
  return give;
}
async function spend(id, coins) {
  return (await db.all('UPDATE oyin_users SET coins = coins - ?1 WHERE id = ?2 AND coins >= ?1 RETURNING coins', coins, id))[0]?.coins ?? null;
}

async function view(id, now = Date.now()) {
  const rows = await db.all('SELECT * FROM oyin_solo WHERE user_id = ?', id);
  const games = {};
  for (const kind of KINDS) {
    const r = rows.find((x) => x.kind === kind);
    games[kind] = { level: (r?.level || 0) + 1, best: r?.best || 0 };
    if (kind === 'rasm') games[kind].done = r?.data ? JSON.parse(r.data) : [];
  }
  const cat = rows.find((x) => x.kind === 'mushuk')?.data;
  if (cat) games.mushuk = { ...games.mushuk, ...brief(JSON.parse(cat), now) };
  return { coins: await coinsOf(id), help: HELP, games };
}

// Bosqich yutildi. level - hozirgi bosqich, eskisini qayta yuborib tanga olib bo'lmaydi.
async function win(id, kind, level, now = Date.now(), pic = null) {
  await start(id, kind);
  const [done] = await db.all(
    'UPDATE oyin_solo SET level = level + 1, updated = ?1 WHERE user_id = ?2 AND kind = ?3 AND level = ?4 AND updated < ?5 RETURNING level, data',
    now, id, kind, level - 1, now - FAST_MS
  );
  if (!done) return null;
  if (pic !== null) await db.run('UPDATE oyin_solo SET data = ? WHERE user_id = ? AND kind = ?', JSON.stringify([...JSON.parse(done.data || '[]'), pic]), id, kind);
  return { level: done.level + 1, coins: await pay(id, done.level % 10 ? WIN : TENTH, now) };
}

async function score(id, kind, points, now = Date.now()) {
  await start(id, kind);
  const [up] = await db.all('UPDATE oyin_solo SET best = ?1, updated = ?2 WHERE user_id = ?3 AND kind = ?4 AND best < ?1 RETURNING best', points, now, id, kind);
  await db.run('UPDATE oyin_solo SET level = level + 1 WHERE user_id = ? AND kind = ?', id, kind);
  return { record: Boolean(up), coins: up && points >= 300 ? await pay(id, RECORD, now) : 0 };
}

// ---------- Mening mushugim ----------

const NEEDS = ['food', 'clean', 'joy', 'rest'];
const FALL = { food: 7, clean: 4, joy: 6, rest: 5 }; // soatiga
const FLOOR = 8; // mushukcha hech qachon o'lmaydi, faqat xafa bo'ladi
const REST_MS = 6000; // uxlaganda har 6 soniyada +1
const AGES = [0, 40, 120, 260, 480, 800, 1300]; // tajriba -> yosh
const CARE = 20; // hammasi yaxshi bo'lgan kuni
const FEAST = 5; // mazali ovqat narxi
const SHOP = {
  bant: ['wear', 'head', 'Bantik', 60], koz: ['wear', 'eyes', 'Koʻzoynak', 80], qor: ['wear', 'head', 'Qorbobo qalpogʻi', 90], gul: ['wear', 'head', 'Gulchambar', 120],
  sharf: ['wear', 'neck', 'Sharf', 70], marjon: ['wear', 'neck', 'Marjon', 150], shlyapa: ['wear', 'head', 'Shlyapa', 140], toj: ['wear', 'head', 'Toj', 300],
  bog: ['room', 'room', 'Bogʻ', 100], qish: ['room', 'room', 'Qishki uy', 120], dengiz: ['room', 'room', 'Dengiz boʻyi', 160], kosmos: ['room', 'room', 'Kosmos', 220],
};
const ageOf = (xp) => AGES.findLastIndex((n) => xp >= n);

// Vaqt o'tgani hisobga olingan holat.
function live(cat, now) {
  const c = { ...cat };
  const hours = Math.max(0, now - c.at) / 36e5;
  for (const k of NEEDS) if (!(k === 'rest' && c.sleep)) c[k] = Math.max(Math.min(FLOOR, c[k]), c[k] - FALL[k] * hours);
  if (c.sleep) c.rest = Math.min(100, c.rest + (now - Math.max(c.at, c.sleep)) / REST_MS);
  c.at = now;
  return c;
}
const face = (c) => (c.sleep ? 'sleep' : NEEDS.some((k) => c[k] < 25) ? 'sad' : NEEDS.every((k) => c[k] >= 60) ? 'happy' : 'want');
function brief(cat, now) {
  const c = live(cat, now);
  return { name: c.name, coat: c.coat, age: ageOf(c.xp), mood: face(c), wear: c.wear };
}
function catView(cat, now) {
  const c = live(cat, now);
  const age = ageOf(c.xp);
  return {
    name: c.name, coat: c.coat, xp: Math.floor(c.xp), age, from: AGES[age], to: AGES[age + 1] ?? null, mood: face(c), sleep: Boolean(c.sleep),
    needs: Object.fromEntries(NEEDS.map((k) => [k, Math.round(c[k])])), own: c.own, wear: c.wear, room: c.room, cared: c.day === dayOf(now), streak: c.streak,
    shop: Object.entries(SHOP).map(([key, [type, spot, name, price]]) => ({ key, type, spot, name, price })), care: CARE, feast: FEAST,
  };
}

const ACTS = {
  feed: { food: 22 }, feast: { food: 60, joy: 12 }, wash: { clean: 100 }, play: { joy: 34, rest: -7, clean: -4 }, stroke: { joy: 9 },
};
// Ish. Natija: { coins, grew, said } yoki matn (nega bo'lmadi).
async function care(id, cat, act, now) {
  const c = live(cat, now);
  const was = ageOf(c.xp);
  if (act === 'sleep') c.sleep = c.sleep ? 0 : now;
  else {
    if (c.sleep) return { error: 'Mushukcha uxlayapti 😴' };
    if (act === 'play' && c.rest < 12) return { error: 'Mushukcha charchagan, avval uxlasin 😴' };
    if ((act === 'feed' || act === 'feast') && c.food > 96) return { error: 'Qorni toʻq 😋' };
    if (act === 'feast' && (await spend(id, FEAST)) === null) return { error: `Mazali ovqat ${FEAST} tanga turadi.` };
    for (const [k, n] of Object.entries(ACTS[act])) {
      const next = Math.max(0, Math.min(100, c[k] + n));
      if (next > c[k]) c.xp += (next - c[k]) / 10; // toʻq mushukni boqib tajriba yigʻib boʻlmaydi
      c[k] = next;
    }
  }
  let coins = 0;
  if (c.day !== dayOf(now) && NEEDS.every((k) => c[k] >= 75)) {
    c.streak = c.day === dayOf(now - DAY_MS) ? c.streak + 1 : 1;
    c.day = dayOf(now);
    c.xp += 10;
    coins = CARE;
    await db.run('UPDATE oyin_users SET coins = coins + ? WHERE id = ?', coins, id);
  }
  return { cat: c, coins, grew: ageOf(c.xp) > was };
}

// Bir odamning so'rovlari navbat bilan bajariladi: ikki marta tez bosilsa, holat adashmaydi.
const lines = new Map();
function inLine(id, fn) {
  const next = (lines.get(id) || Promise.resolve()).then(fn);
  const quiet = next.catch(() => {});
  lines.set(id, quiet);
  quiet.then(() => lines.get(id) === quiet && lines.delete(id));
  return next;
}
const saveCat = (id, cat, now) => db.run("UPDATE oyin_solo SET data = ?, level = ?, updated = ? WHERE user_id = ? AND kind = 'mushuk'", JSON.stringify(cat), ageOf(cat.xp), now, id);
const readCat = async (id) => JSON.parse((await row(id, 'mushuk'))?.data || 'null');

const methods = (fail) => {
  const answer = async (me, cat, now, extra = {}) => ({ cat: cat && catView(cat, now), coins: await coinsOf(me.id), ...extra });
  const needCat = async (me) => (await readCat(me.id)) || fail('Avval mushukcha oling.');
  return {
    yakka: (me) => view(me.id),
    async yakkawin(me, { kind, level, pic }) {
      if (!LEVELS.includes(kind) || !Number.isInteger(level)) fail('Oʻyin topilmadi.');
      const isPic = kind === 'rasm';
      if (isPic && !(Number.isInteger(pic) && pic >= 0 && pic < 200)) fail('Rasm topilmadi.');
      const got = await inLine(me.id, async () => {
        if (isPic && JSON.parse((await row(me.id, kind))?.data || '[]').includes(pic)) return null;
        return win(me.id, kind, level, Date.now(), isPic ? pic : null);
      });
      return { got, ...(await view(me.id)) };
    },
    async yakkascore(me, { kind, points }) {
      if (!SCORES.includes(kind) || !Number.isInteger(points) || points < 0 || points > 5e6) fail('Oʻyin topilmadi.');
      const got = await inLine(me.id, () => score(me.id, kind, points));
      return { got, ...(await view(me.id)) };
    },
    async yakkahelp(me) {
      const coins = await spend(me.id, HELP);
      if (coins === null) fail(`Yordam ${HELP} tanga turadi, tangangiz yetmadi.`);
      return { coins };
    },
    async cat(me) {
      return answer(me, await readCat(me.id), Date.now());
    },
    catnew: (me, { name, coat }) => inLine(me.id, async () => {
      const now = Date.now();
      const clean = String(name || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 14);
      if (!clean) fail('Mushukchaga ism qoʻying.');
      if (![0, 1, 2, 3].includes(coat)) fail('Rangini tanlang.');
      const old = await readCat(me.id);
      const cat = old ? { ...old, name: clean, coat } : { name: clean, coat, xp: 0, at: now, food: 45, clean: 55, joy: 50, rest: 80, sleep: 0, own: [], wear: {}, room: '', day: '', streak: 0 };
      await start(me.id, 'mushuk');
      await saveCat(me.id, cat, now);
      return answer(me, cat, now);
    }),
    catact: (me, { act }) => inLine(me.id, async () => {
      const now = Date.now();
      if (act !== 'sleep' && !Object.hasOwn(ACTS, act)) fail('Topilmadi.');
      const { error, cat, coins, grew } = await care(me.id, await needCat(me), act, now);
      if (error) fail(error);
      await saveCat(me.id, cat, now);
      return answer(me, cat, now, { got: { coins, grew } });
    }),
    // Sotib olish, kiyish va yechish.
    catwear: (me, { key }) => inLine(me.id, async () => {
      const now = Date.now();
      const cat = live(await needCat(me), now);
      if (key === '') cat.room = '';
      else {
        if (!Object.hasOwn(SHOP, key)) fail('Topilmadi.');
        const [type, spot, , price] = SHOP[key];
        const fresh = !cat.own.includes(key);
        if (fresh) {
          if ((await spend(me.id, price)) === null) fail('Tanga yetmadi. Oʻyin oʻynab yigʻing 🪙');
          cat.own = [...cat.own, key];
        }
        if (type === 'room') cat.room = cat.room === key && !fresh ? '' : key;
        else cat.wear = { ...cat.wear, [spot]: cat.wear[spot] === key && !fresh ? '' : key };
      }
      await saveCat(me.id, cat, now);
      return answer(me, cat, now);
    }),
  };
};

module.exports = { KINDS, NAMES, DAILY, HELP, WIN, TENTH, CARE, SHOP, view, win, score, live, care, methods };
