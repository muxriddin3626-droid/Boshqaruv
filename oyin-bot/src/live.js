// Efir: hozir onlayn turgan ikki kishini jonli suhbatga ulaydi. Holat xotirada,
// bazadagi nusxasi server qayta ishga tushganda suhbatni tiklash uchun.
const db = require('./db');

const WAIT_MS = 10 * 60 * 1000;
const IDLE_MS = 30 * 60 * 1000;
const REPEAT_MS = 30 * 60 * 1000;
const LOG_SIZE = 20;

const people = new Map(); // id -> { user, partner, at, log, offer?, canAsk?, freeAnswer? }
const recent = new Map(); // "kichikId:kattaId" -> oxirgi suhbat vaqti

let chain = Promise.resolve();
const locked = (fn) => (...args) => {
  const run = chain.then(() => fn(...args));
  chain = run.catch(() => {});
  return run;
};

const pairKey = (a, b) => [a, b].sort((x, y) => x - y).join(':');
const wants = (a, b) => a.want === 'any' || a.want === b.gender;
const save = (id, partner) => db.run('INSERT OR REPLACE INTO oyin_live VALUES (?, ?)', id, partner);

async function restore() {
  for (const row of await db.all('SELECT * FROM oyin_live')) {
    people.set(row.user_id, { user: await db.getUser(row.user_id), partner: row.partner, at: Date.now(), log: [] });
  }
  // Yarim yozilib qolgan juftliklar kutish holatiga qaytadi.
  for (const [id, p] of people) if (p.partner && people.get(p.partner)?.partner !== id) p.partner = null;
}

// Natija: { state: 'chatting' | 'waiting' } yoki { state: 'started', partner }
const start = locked(async (user) => {
  if (people.get(user.id)?.partner) return { state: 'chatting' };
  const waiting = [...people.values()]
    .filter((p) => !p.partner && p.user.id !== user.id && wants(user, p.user) && wants(p.user, user))
    .filter((p) => Date.now() - (recent.get(pairKey(user.id, p.user.id)) || 0) > REPEAT_MS)
    .sort((a, b) => a.at - b.at);
  for (const p of waiting) {
    if (await db.blocked(user.id, p.user.id)) continue;
    const log = [];
    people.set(user.id, { user, partner: p.user.id, at: Date.now(), log });
    people.set(p.user.id, { user: p.user, partner: user.id, at: Date.now(), log });
    recent.set(pairKey(user.id, p.user.id), Date.now());
    await save(user.id, p.user.id);
    await save(p.user.id, user.id);
    return { state: 'started', partner: p.user };
  }
  people.set(user.id, { user, partner: null, at: Date.now(), log: [] });
  await save(user.id, null);
  return { state: 'waiting' };
});

// Navbat yoki suhbatdan chiqadi. Natija: null (efirda emas edi) yoki { partner: id | null }
const leave = locked(async (id) => {
  const p = people.get(id);
  if (!p) return null;
  people.delete(id);
  if (p.partner) {
    people.delete(p.partner);
    recent.set(pairKey(id, p.partner), Date.now());
  }
  await db.run('DELETE FROM oyin_live WHERE user_id IN (?, ?)', id, p.partner || id);
  return { partner: p.partner };
});

const partnerOf = (id) => people.get(id)?.partner || null;

function note(id, text) {
  const p = people.get(id);
  if (!p?.partner) return;
  touch(id);
  p.log.push(`${id}: ${text}`);
  if (p.log.length > LOG_SIZE) p.log.shift();
}

function touch(id) {
  const p = people.get(id);
  if (p?.partner) p.at = people.get(p.partner).at = Date.now();
}

// O'yin taklifi: suhbatdosh aynan shu turdagi taklifni bir marta qabul qila oladi.
function offer(id, kind) {
  people.get(id).offer = kind;
}

function takeOffer(id, kind) {
  const from = people.get(partnerOf(id));
  if (!from || from.offer !== kind) return false;
  from.offer = null;
  people.get(id).offer = null;
  return true;
}

// Yutgan odam bitta savol berish huquqini oladi.
function allowAsk(id) {
  people.get(id).canAsk = true;
}

function takeAsk(id) {
  const p = people.get(id);
  if (!p?.partner || !p.canAsk) return false;
  p.canAsk = false;
  return true;
}

// O'yindagi savolga bitta javob - obunasizlar uchun ham bepul.
function allowAnswer(id) {
  const p = people.get(id);
  if (p) p.freeAnswer = true;
}

function takeAnswer(id) {
  const p = people.get(id);
  if (!p?.freeAnswer) return false;
  p.freeAnswer = false;
  return true;
}

const canAsk = (id) => Boolean(people.get(id)?.canAsk);
const logOf = (id) => (people.get(id)?.log || []).join('\n');

// Uzoq kutgan yoki jim qolganlar.
function stale() {
  const now = Date.now();
  for (const [key, at] of recent) if (now - at > REPEAT_MS) recent.delete(key);
  return [...people].filter(([, p]) => now - p.at > (p.partner ? IDLE_MS : WAIT_MS)).map(([id]) => id);
}

module.exports = { restore, start, leave, partnerOf, note, logOf, stale, touch, offer, takeOffer, allowAsk, takeAsk, canAsk, allowAnswer, takeAnswer };
