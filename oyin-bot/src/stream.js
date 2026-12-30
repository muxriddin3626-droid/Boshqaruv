// Jonli video efir: bir kishi efir qiladi, qolganlar ko'radi va yoqmasa keyingisiga o'tadi.
// Video server orqali O'TMAYDI (WebRTC, telefondan telefonga): bepul Render oyiga 5 GB trafik beradi,
// oshsa xizmat to'xtaydi. Server faqat ikki telefonni tanishtiradi. Holat xotirada.
const crypto = require('crypto');
const db = require('./db');
const { cut } = require('./text');
const aloqa = require('./aloqa');
const subs = require('./subs');
const { seal, unseal } = require('./secret');

const MAX_VIEWERS = Number(process.env.LIVE_VIEWERS) || 6; // telefon har bir tomoshabinga alohida uzatadi
const MAX_MS = 2 * 60 * 60 * 1000;
const AWAY_MS = 20 * 1000;
const REPORTS = 3; // shuncha har xil odam shikoyat qilsa, efir o'chadi
const PAUSE_MS = 24 * 60 * 60 * 1000;
const NOTIFY_MS = 3 * 60 * 60 * 1000;
const PHRASES = ['Salom! 👋', 'Zoʻr! 🔥', 'Qayerdansiz?', 'Kuldirdingiz 😂'];

const casts = new Map(); // efirchi -> { id, user, ws, viewers: Map(peer -> ws), at, hearts, total, reports }
const waiting = new Set(); // efir kutayotgan ulanishlar
const notified = new Map();
let deps = { person: () => ({}), fans: async () => [], notify() {} };
const init = (d) => (deps = d);

const send = (ws, a, data = {}) => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'cast', a, ...data }));

// ---------- Ulanish serverlari ----------

// Cloudflare TURN ulangan bo'lsa, hamma video u orqali o'tadi: istalgan tarmoqda ishlaydi va IP ko'rinmaydi.
const key = (name) => (process.env[name] || '').trim(); // nusxalaganda bo'sh joy qo'shilib qolishi mumkin
const relayed = () => Boolean(key('CF_TURN_ID') && key('CF_TURN_TOKEN'));
let turn = { until: 0 };
const DIRECT = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] };
const post = (path, body) =>
  fetch(`https://rtc.live.cloudflare.com/v1/${path}`, {
    method: 'POST', headers: { Authorization: `Bearer ${key('CF_TURN_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  });
// Kalit noto'g'ri yoki Cloudflare ishlamayotgan bo'lsa ham efir to'xtamaydi: telefonlar to'g'ridan-to'g'ri ulanadi.
const servers = () =>
  ice().catch((e) => {
    console.error('Cloudflare ishlamadi, efir toʻgʻridan-toʻgʻri ulanadi:', e.message);
    return DIRECT;
  });
async function ice() {
  if (!relayed()) return DIRECT;
  if (turn.until < Date.now()) {
    const res = await post(`turn/keys/${encodeURIComponent(key('CF_TURN_ID'))}/credentials/generate-ice-servers`, { ttl: 86400 });
    if (!res.ok) throw new Error(`TURN: ${res.status}`);
    turn = { until: Date.now() + 12 * 60 * 60 * 1000, servers: (await res.json()).iceServers.map((s) => ({ ...s, urls: [s.urls].flat().filter((u) => !/:53(\?|$)/.test(u)) })) }; // brauzer 53-portni yopadi
  }
  return { iceServers: turn.servers, iceTransportPolicy: 'relay' };
}

// Admin uchun: kalitlar to'g'ri ulanganmi. Kalitning o'zi hech qachon ko'rsatilmaydi.
async function check() {
  const [id, token] = [key('CF_TURN_ID'), key('CF_TURN_TOKEN')];
  if (!id && !token) return '⚪️ Cloudflare hali ulanmagan. Efir ishlaydi, lekin ayrim mobil internetda ulanmasligi mumkin.';
  if (!id || !token) return `🟡 ${id ? 'CF_TURN_TOKEN' : 'CF_TURN_ID'} yozilmagan. Render → Environment boʻlimida qoʻshing.`;
  turn = { until: 0 };
  try {
    const { iceServers } = await ice();
    if (iceServers.some((s) => s.credential && s.urls.some((u) => u.startsWith('turn')))) return '🟢 Cloudflare ulandi! Efir istalgan internetda ishlaydi, IP manzillar koʻrinmaydi.';
    turn = { until: 0 };
    return '🔴 Cloudflare javob berdi, lekin server bermadi. TURN kalitini qaytadan yarating.';
  } catch (e) {
    const code = e.message.match(/^TURN: (4\d\d)/)?.[1];
    if (!code) return '🔴 Cloudflare javob bermadi, birozdan keyin yana /efir yozing.';
    // Cloudflare'da SFU ilovasining ham "ID" va "Token"i bor, adashtirish oson.
    const sfu = await post(`apps/${encodeURIComponent(id)}/sessions/new`, {}).then((r) => r.ok, () => false);
    return sfu
      ? '🟠 Bu SFU ilovasining kaliti, bizga TURN kaliti kerak. Cloudflare → Realtime → TURN Server → Create.'
      : `🔴 Kalit notoʻgʻri (${code}). Cloudflare’dan qayta nusxalang, joyi almashib qolmasin.`;
  }
}

// ---------- Efir va tomoshabinlar ----------

const count = (c) => {
  for (const ws of [c.ws, ...c.viewers.values()]) send(ws, 'count', { n: c.viewers.size });
};

function unwatch(ws) {
  waiting.delete(ws);
  const { host, peer } = ws.cast || {};
  ws.cast = null;
  const c = casts.get(host);
  if (!c || !c.viewers.delete(peer)) return;
  send(c.ws, 'gone', { peer });
  count(c);
  wake();
}

function stop(id, reason = 'Efir tugadi.') {
  for (const ws of [...waiting]) if (ws.userId === id) unwatch(ws);
  for (const c of [...casts.values()]) for (const ws of [...c.viewers.values()]) if (ws.userId === id) unwatch(ws);
  const c = casts.get(id);
  if (!c) return;
  casts.delete(id);
  clearTimeout(c.timer);
  clearTimeout(c.away);
  c.ws.cast = null;
  send(c.ws, 'over', { text: reason, total: c.total.size, hearts: c.hearts });
  for (const ws of c.viewers.values()) {
    ws.cast = null;
    send(ws, 'end');
  }
}

const allowed = (u) => u && !u.banned && u.visible && db.isAdult(u);

async function start(ws) {
  const user = await db.getUser(ws.userId);
  if (!allowed(user)) return send(ws, 'error', { text: "Avval anketangizni to'ldiring va ko'rinadigan qiling (18+)." });
  if (user.no_live_until > Date.now()) return send(ws, 'error', { text: 'Shikoyatlar sababli efir qilish vaqtincha yopilgan. Ertaga urinib koʻring.' });
  const config = await servers();
  if (ws.readyState !== 1) return undefined;
  stop(user.id, 'Efir boshqa oynada ochildi.');
  const c = { id: user.id, user, ws, viewers: new Map(), at: Date.now(), hearts: 0, total: new Set(), reports: new Set() };
  c.timer = setTimeout(() => stop(user.id, 'Efir 2 soatdan oshdi, qaytadan boshlang.'), MAX_MS);
  c.timer.unref();
  casts.set(user.id, c);
  ws.cast = { role: 'host' };
  send(ws, 'live', { config });
  wake();
  if (Date.now() - (notified.get(user.id) || 0) > NOTIFY_MS) {
    notified.set(user.id, Date.now());
    const fans = await deps.fans(user.id);
    for (const id of fans) if (![...waiting].some((w) => w.userId === id)) await deps.notify(user, id, seal(user.id));
  }
  return undefined;
}

// Yangi efir boshlansa yoki joy bo'shasa, kutayotganlar o'zi ulanadi.
function wake() {
  for (const ws of [...waiting]) queue(ws, () => waiting.has(ws) && next(ws, { auto: true }));
}

async function next(ws, msg) {
  const me = await db.getUser(ws.userId);
  if (!allowed(me)) return send(ws, 'error', { text: "Avval anketangizni to'ldiring va ko'rinadigan qiling (18+)." });
  const last = ws.cast?.host;
  ws.seen ||= new Map();
  if (last) ws.seen.set(last, Date.now());
  const auto = msg.auto === true;
  if (!auto) unwatch(ws);
  if (casts.has(me.id)) stop(me.id);
  const asked = msg.id && unseal(msg.id);
  const rank = (c) => (c.id === asked ? 1e15 : 0) + (ws.seen.has(c.id) ? -ws.seen.get(c.id) : 1e14) + (me.want === 'any' || me.want === c.user.gender ? 1e13 : 0);
  const list = [...casts.values()].filter((c) => c.id !== me.id && c.id !== last && (!auto || !(ws.seen.get(c.id) > c.at))).sort((a, b) => rank(b) - rank(a));
  const config = list.length && (await servers());
  for (const c of list) {
    if (await db.blocked(me.id, c.id)) continue;
    if (ws.readyState !== 1) return undefined;
    // Kutish orasida efir tugagan yoki to'lgan bo'lishi mumkin.
    if (casts.get(c.id) !== c || c.viewers.size >= MAX_VIEWERS) continue;
    const peer = crypto.randomBytes(8).toString('hex');
    c.viewers.set(peer, ws);
    waiting.delete(ws);
    c.total.add(me.id);
    ws.cast = { role: 'view', host: c.id, peer };
    send(ws, 'watch', { config, person: deps.person(c.user, me), phrases: PHRASES });
    send(c.ws, 'viewer', { peer, name: me.name });
    count(c);
    return undefined;
  }
  if (auto) return undefined; // o'tkazib yuborgan efirini qaytarmaymiz, kutaveradi
  waiting.add(ws);
  ws.cast = { role: 'wait' };
  return send(ws, 'none', { only: Boolean(last && casts.has(last)) });
}

async function say(ws, c, text) {
  const clean = cut(String(text ?? '').replace(/\s+/g, ' ').trim(), 120);
  if (!clean) return undefined;
  if (aloqa.leaks(`efir:${ws.userId}`, clean)) return send(ws, 'hint', { text: aloqa.TEXT });
  // Tayyor iboralar bepul, erkin matn - xabar kabi (qizlarga bepul, yigitdan qizga obuna bilan, boshqalarga 5 ta).
  if (!PHRASES.includes(clean) && !(await subs.useMsg(ws.userId, c.user))) {
    return send(ws, 'pay');
  }
  const { name } = await db.getUser(ws.userId);
  if (ws.cast?.host !== c.id) return undefined;
  for (const w of [c.ws, ...c.viewers.values()]) send(w, 'say', { name, text: clean, ...(w === c.ws && { peer: ws.cast.peer }) });
  return undefined;
}

function relay(ws, msg) {
  if (!msg.data || typeof msg.data !== 'object' || JSON.stringify(msg.data).length > 16000) return;
  if (ws.cast?.role === 'view') {
    const c = casts.get(ws.cast.host);
    if (c) send(c.ws, 'sig', { peer: ws.cast.peer, data: msg.data });
  } else {
    const viewer = casts.get(ws.userId)?.ws === ws && casts.get(ws.userId).viewers.get(msg.peer);
    if (viewer) send(viewer, 'sig', { data: msg.data });
  }
}

const often = (ws, key, ms) => {
  ws.castAt ||= {};
  if (Date.now() - (ws.castAt[key] || 0) < ms) return true;
  ws.castAt[key] = Date.now();
  return false;
};

// Bitta ulanishning so'rovlari navbat bilan bajariladi.
function queue(ws, fn) {
  ws.castQueue = (ws.castQueue || Promise.resolve()).then(fn).catch((e) => {
    console.error('Efir xatosi:', e.message);
    send(ws, 'error', { text: 'Efirga ulanib boʻlmadi, birozdan keyin urinib koʻring.' });
  });
}

// Tez-tez bosilsa so'rov yo'qolmaydi: oxirgisi biroz kutib bajariladi.
function later(ws, key, fn) {
  ws.castNext ||= {};
  const busy = ws.castNext[key];
  ws.castNext[key] = fn;
  if (busy) return;
  queue(ws, async () => {
    await new Promise((r) => setTimeout(r, Math.max(0, (ws.castDone || 0) + 300 - Date.now())));
    ws.castDone = Date.now();
    const run = ws.castNext[key];
    ws.castNext[key] = null;
    if (ws.readyState === 1) await run();
  });
}

function handle(ws, msg) {
  const mine = casts.get(ws.userId)?.ws === ws ? casts.get(ws.userId) : null;
  const seen = ws.cast?.role === 'view' ? casts.get(ws.cast.host) : null;
  if (msg.a === 'sig') return relay(ws, msg);
  if (msg.a === 'start') return later(ws, 'start', () => start(ws));
  if (msg.a === 'next') return later(ws, 'next', () => next(ws, { id: msg.id }));
  if (msg.a === 'leave') return queue(ws, () => (mine ? stop(ws.userId) : unwatch(ws)));
  if (msg.a === 'say' && seen && !often(ws, 'say', 700)) return queue(ws, () => say(ws, seen, msg.text));
  if (msg.a === 'heart' && seen && !often(ws, 'heart', 200)) {
    seen.hearts++;
    for (const w of [seen.ws, ...seen.viewers.values()]) if (w !== ws) send(w, 'heart');
  }
  if (msg.a === 'away' && mine) {
    clearTimeout(mine.away);
    if (msg.on) mine.away = setTimeout(() => stop(mine.id, 'Ilovadan chiqqaningiz uchun efir tugadi.'), AWAY_MS).unref();
  }
  if (msg.a === 'kick' && mine?.viewers.has(msg.peer)) {
    const viewer = mine.viewers.get(msg.peer);
    queue(ws, async () => {
      await db.block(mine.id, viewer.userId);
      unwatch(viewer);
      send(viewer, 'end');
    });
  }
  return undefined;
}

const closed = (ws) => {
  if (casts.get(ws.userId)?.ws === ws) stop(ws.userId);
  else queue(ws, () => unwatch(ws));
  unwatch(ws);
};

// ---------- Ilova uchun API ----------

const methods = (fail, social) => ({
  streams: async (me) => ({ n: [...casts.keys()].filter((id) => id !== me.id).length }),
  // Shikoyat: ekrandagi kadr adminga boradi.
  async snap(me, buffer, headers) {
    const id = unseal(headers['x-peer']);
    const c = casts.get(id);
    if (!id || !(await db.getUser(id))) fail('Bu odam topilmadi.', 404);
    if (!c?.total.has(me.id)) fail('Bu efir tugagan.');
    const shot = buffer.length > 100 && buffer.readUIntBE(0, 3) === 0xffd8ff ? buffer : null;
    c.reports.add(me.id);
    const enough = c.reports.size >= REPORTS;
    if (enough) {
      stop(id, 'Efir shikoyatlar sababli toʻxtatildi.');
      await db.setUser(id, { no_live_until: Date.now() + PAUSE_MS });
    }
    await social.reportStream(me, id, shot, enough);
    return {};
  },
});

const running = () => casts.size;

module.exports = { count: running, check, init, handle, closed, stop, methods };
