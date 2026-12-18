// Akkaunt: Telegram, Google yoki telefon raqam orqali kirish, ma'lumotlarni sinxronlash, kunlik limitlar,
// obuna, do'stlar va haftalik reyting.
const db = require('./db');
const auth = require('./auth');

const settings = require('./settings');
const PLANS = require('../public/plans.js');

const MAX_STATE_BYTES = 2 * 1024 * 1024;

// Kun Toshkent vaqti (UTC+5) bo'yicha hisoblanadi.
const tashkentDay = (t = Date.now()) => new Date(t + 5 * 3600 * 1000).toISOString().slice(0, 10);

// Haftaning dushanbasi (YYYY-MM-DD) — haftalik reyting kaliti.
function weekStart(t = Date.now()) {
  const d = new Date(t + 5 * 3600 * 1000);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

const { clientIp } = require('./security');

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(data));
}

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > max) {
        reject(new Error('too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJson(req, res, max = 64 * 1024) {
  try {
    return JSON.parse(await readBody(req, max));
  } catch {
    sendJson(res, 400, { error: "Noto'g'ri so'rov." });
    return null;
  }
}

const isPremium = (user) => Boolean(user && user.premiumUntil > Date.now());
// To'lagan obunachi (sinovda emas).
const isPaid = (user) => isPremium(user) && !(user.premiumUntil <= user.trialUntil);
// Faol obuna tarifi (light / standard / pro) yoki null.
const onTrial = (user) => isPremium(user) && user.premiumUntil <= user.trialUntil;
// Bepul sinovda — kuniga cheklangan daqiqa (sozlamalarda), qolgani obunadagidek cheksiz.
const planOf = (user) => {
  if (!isPremium(user)) return null;
  if (onTrial(user)) return { id: 'trial', name: 'Sinov', title: 'Bepul sinov', minutes: settings.get().trialMinutes, trial: true };
  return PLANS.byId(user.plan) || PLANS.byId(PLANS.DEFAULT_PLAN);
};

// Sessiya avlodi mos kelmasa (parol tiklangan yoki «hamma qurilmadan chiqish» bosilgan) — sessiya yaroqsiz.
async function currentUser(req) {
  const p = auth.sessionPayload(req);
  if (!p) return null;
  const user = await db.getUser(p.uid);
  return user && user.tokenGen === (Number(p.gen) || 0) ? user : null;
}

// ---------- Kunlik limitlar ----------

// Limitni tekshiradi. { ok, commit } qaytaradi: commit() — muvaffaqiyatli so'rovdan keyin
// hisobga yozish (xatolikda foydalanuvchi limitini yo'qotmaydi).
async function quota(req, kind) {
  const user = await currentUser(req);
  const FREE = settings.freeLimits();
  if (!settings.get().limitsOn || isPremium(user)) return { ok: true, commit: async () => {} };
  const subject = user ? `u:${user.id}` : `ip:${clientIp(req)}`;
  const day = tashkentDay();
  const used = (await db.getUsage(subject, day))[kind] || 0;
  if (used >= FREE[kind]) return { ok: false, limit: FREE[kind], loggedIn: Boolean(user) };
  return { ok: true, commit: () => db.incrementUsage(subject, day, kind).catch(() => {}) };
}

// Obunachilarning kunlik ovozli dars vaqti (soniyada hisoblanadi). Obunasi yo'q bo'lsa — null.
async function voiceQuota(req) {
  const user = await currentUser(req);
  const plan = planOf(user);
  if (!plan) return null;
  const subject = `u:${user.id}`;
  const day = tashkentDay();
  const used = (await db.getUsage(subject, day)).voice || 0;
  const limit = plan.minutes * 60;
  return { plan, used, limit, ok: used < limit, add: (sec) => (sec > 0 ? db.incrementUsage(subject, day, 'voice', sec).catch(() => {}) : null) };
}

function sendVoiceLimit(res, vq) {
  sendJson(res, 402, {
    limit: true,
    voice: true,
    loggedIn: true,
    error: vq.plan.trial
      ? `Bugungi ${vq.plan.minutes} daqiqalik bepul sinov vaqtingiz tugadi. Ertaga yana ${vq.plan.minutes} daqiqa — yoki Premium obuna bilan har kuni 10 daqiqa gaplashing. O'yinlar, lug'at va takrorlash cheksiz!`
      : `Bugungi ${vq.plan.minutes} daqiqalik dars vaqtingiz tugadi (${vq.plan.name} tarifi). Ertaga davom eting yoki kattaroq tarifga o'ting. O'yinlar, lug'at va takrorlash cheksiz!`,
  });
}

function sendLimit(res, q) {
  const what = { lesson: 'ovozli dars', practice: "o'yin va hikoya", exam: "imtihon bo'limi" };
  sendJson(res, 402, {
    limit: true,
    loggedIn: q.loggedIn,
    error: `Bugungi bepul limit tugadi. Premium bilan cheksiz mashq qiling yoki ertaga davom eting!`,
    what,
  });
}

// Eski limit yozuvlarini tozalab turamiz.
setInterval(() => db.cleanupUsage(tashkentDay(Date.now() - 3 * 86400000)).catch(() => {}), 6 * 3600 * 1000).unref();

// ---------- Foydalanuvchi ma'lumoti ----------

function publicUser(user) {
  return {
    id: user.id,
    name: [user.firstName, user.lastName].filter(Boolean).join(' '),
    firstName: user.firstName,
    photoUrl: user.photoUrl,
    refCode: user.refCode,
    premiumUntil: user.premiumUntil,
    trialUntil: user.trialUntil,
    showInRating: user.showInRating,
  };
}

async function usageFor(req, user) {
  const subject = user ? `u:${user.id}` : `ip:${clientIp(req)}`;
  return db.getUsage(subject, tashkentDay());
}

function config() {
  return {
    telegramBot: auth.enabled ? auth.BOT_USERNAME : null,
    googleClientId: auth.GOOGLE_CLIENT_ID || null,
    phoneLogin: PHONE_LOGIN,
    limits: settings.get().limitsOn ? settings.freeLimits() : null,
    premiumContact: settings.get().premiumContact,
    premiumPrice: settings.get().premiumPrice,
    plans: PLANS.PLANS,
    periods: PLANS.PERIODS,
    prices: settings.get().prices,
    payCard: settings.get().cardNumber
      ? { number: settings.get().cardNumber, holder: settings.get().cardHolder, bank: settings.get().cardBank }
      : null,
    refBonusDays: settings.get().refBonusDays,
    trialDays: settings.get().trialDays,
    trialMinutes: settings.get().trialMinutes,
    guaranteeDays: settings.get().guaranteeDays,
    announcement: settings.get().announcement,
    reviews: parseReviews(settings.get().reviews),
  };
}

// «Ism — matn» qatorlari → [{name, text}]
function parseReviews(raw) {
  return String(raw || '')
    .split('\n')
    .map((line) => line.split(/\s+[—–-]\s+/))
    .filter((p) => p.length >= 2 && p[0].trim() && p.slice(1).join(' — ').trim())
    .slice(0, 12)
    .map((p) => ({ name: p[0].trim().slice(0, 60), text: p.slice(1).join(' — ').trim().slice(0, 400) }));
}

// Birinchi xarid chegirmasi: sinovi tugagan, hali hech qachon to'lamagan foydalanuvchiga bir marta
// (birinchi kirganda boshlanadi). Narx serverda ham shu bo'yicha hisoblanadi.
async function activeOffer(user, { start = false } = {}) {
  const pct = settings.get().offerPercent;
  if (!user || !pct || isPaid(user)) return null;
  const paid = (await db.countPayments('approved', user.id)) + (await db.countPayments('refunded', user.id));
  if (paid) return null;
  let until = user.offerUntil;
  if (!until && start && !isPremium(user) && user.trialUntil > 0) {
    until = Date.now() + settings.get().offerHours * 3600000;
    await db.startOffer(user.id, until);
  }
  return until > Date.now() ? { percent: pct, until } : null;
}

// Bosh sahifadagi jonli raqamlar (5 daqiqalik kesh).
let statsCache = { at: 0, data: null };
async function handlePublicStats(req, res) {
  if (!statsCache.data || Date.now() - statsCache.at > 5 * 60000) {
    statsCache = { at: Date.now(), data: await db.publicStats(tashkentDay()) };
  }
  sendJson(res, 200, statsCache.data);
}

async function handleMe(req, res) {
  const user = await currentUser(req);
  sendJson(res, 200, {
    user: user ? publicUser(user) : null,
    premium: isPremium(user),
    plan: planOf(user),
    // Sinov: hozir sinovda / sinov tugagan va obuna olinmagan.
    trial: onTrial(user),
    trialEnded: Boolean(user && !isPremium(user) && user.trialUntil > 0),
    usage: await usageFor(req, user),
    limits: settings.get().limitsOn ? settings.freeLimits() : null,
    offer: await activeOffer(user, { start: true }),
  });
}

// Kirish usulidan qat'i nazar umumiy qism: foydalanuvchini yaratish, taklif bonusi va sessiya.
// keepExisting — mavjud foydalanuvchining ismini o'zgartirmaslik (telefon orqali kirganda).
async function finishLogin(req, res, profile, ref, { keepExisting = false } = {}) {
  const existing = keepExisting && (await db.getUser(profile.id));
  const { user, created } = existing ? { user: existing, created: false } : await db.upsertUser(profile);
  let bonus = 0;
  // Yangi foydalanuvchiga bepul sinov (bitta IP'dan oyiga 2 tagacha — qayta-qayta ro'yxatdan o'tishga qarshi).
  let trialDays = 0;
  if (created && settings.get().trialDays > 0) {
    const key = `trialip:${clientIp(req)}:${tashkentDay().slice(0, 7)}`;
    const used = ((await db.cacheGet(key)) || { value: 0 }).value;
    if (used < 2) {
      await db.cacheSet(key, used + 1);
      await db.startTrial(user.id, settings.get().trialDays);
      trialDays = settings.get().trialDays;
    }
  }
  // Taklif havolasi orqali kelgan yangi foydalanuvchi: ikkalasi do'st bo'ladi va bonus oladi.
  if (created && typeof ref === 'string') {
    const inviter = await db.getUserByRef(ref.trim().toUpperCase());
    if (inviter && inviter.id !== user.id) {
      await db.setReferredBy(user.id, inviter.id);
      await db.addFriends(user.id, inviter.id);
      const refDays = settings.get().refBonusDays;
      if (refDays > 0) {
        await db.addPremiumDays(user.id, refDays);
        await db.addPremiumDays(inviter.id, refDays);
        bonus = refDays;
      }
    }
  }
  const fresh = await db.getUser(user.id);
  sendJson(res, 200, { user: publicUser(fresh), premium: isPremium(fresh), created, bonus, trialDays }, { 'Set-Cookie': auth.sessionCookie(req, user.id, fresh.tokenGen) });
}

async function handleTelegramLogin(req, res) {
  const body = await readJson(req, res);
  if (!body) return;
  const tg = auth.verifyTelegram(body.user);
  if (!tg) {
    sendJson(res, 401, { error: "Telegram ma'lumoti tasdiqlanmadi. Qaytadan urinib ko'ring." });
    return;
  }
  await finishLogin(req, res, tg, body.ref);
}

async function handleGoogleLogin(req, res) {
  const body = await readJson(req, res);
  if (!body) return;
  let profile = null;
  try {
    profile = await auth.verifyGoogle(body.credential);
  } catch (err) {
    console.error('Google:', err.message);
  }
  if (!profile) {
    sendJson(res, 401, { error: "Google ma'lumoti tasdiqlanmadi. Qaytadan urinib ko'ring." });
    return;
  }
  await finishLogin(req, res, profile, body.ref);
}

// ---------- Telefon raqam va parol bilan kirish ----------

const PHONE_LOGIN = process.env.PHONE_LOGIN !== 'off';
const MIN_PASSWORD = 6;

// Raqamni faqat raqamlarga keltiramiz: "90 123-45-67" → 998901234567.
function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 9) digits = `998${digits}`;
  return /^\d{10,15}$/.test(digits) ? digits : null;
}

// Parolni taxmin qilishdan himoya: 15 daqiqada raqamga 8 ta, IP'ga 20 ta xato urinish.
const failures = new Map();
const FAIL_WINDOW = 15 * 60000;

function recentFailures(key) {
  const win = key.startsWith('reg:') ? 4 * FAIL_WINDOW : FAIL_WINDOW;
  const list = (failures.get(key) || []).filter((t) => Date.now() - t < win);
  failures.set(key, list);
  return list.length;
}

function addFailure(key) {
  failures.set(key, [...(failures.get(key) || []), Date.now()]);
}

setInterval(() => {
  for (const key of failures.keys()) if (!recentFailures(key)) failures.delete(key);
}, FAIL_WINDOW).unref();

async function phoneBody(req, res) {
  if (!PHONE_LOGIN) {
    sendJson(res, 404, { error: "Telefon orqali kirish o'chirilgan." });
    return null;
  }
  const body = await readJson(req, res);
  if (!body) return null;
  const phone = normalizePhone(body.phone);
  if (!phone) {
    sendJson(res, 400, { error: "Raqamni to'g'ri kiriting: +998 90 123 45 67" });
    return null;
  }
  return { ...body, phone, password: String(body.password || '') };
}

async function handlePhoneRegister(req, res) {
  const regKey = `reg:${clientIp(req)}`;
  if (recentFailures(regKey) >= 5) {
    sendJson(res, 429, { error: "Bu qurilmadan juda ko'p ro'yxatdan o'tildi. Keyinroq urinib ko'ring." });
    return;
  }
  const body = await phoneBody(req, res);
  if (!body) return;
  addFailure(regKey);
  const name = String(body.name || '').trim().replace(/\s+/g, ' ');
  if (!name) {
    sendJson(res, 400, { error: 'Ismingizni yozing.' });
    return;
  }
  if (body.password.length < MIN_PASSWORD || body.password.length > 100) {
    sendJson(res, 400, { error: `Parol kamida ${MIN_PASSWORD} ta belgi bo'lsin.` });
    return;
  }
  const id = `p:${body.phone}`;
  if (await db.getUser(id)) {
    sendJson(res, 409, { error: "Bu raqam allaqachon ro'yxatdan o'tgan. «Kirish» bo'limidan kiring." });
    return;
  }
  const [first, ...rest] = name.split(' ');
  await db.setPassword(id, await auth.hashPassword(body.password));
  await finishLogin(req, res, { id, firstName: first.slice(0, 64), lastName: rest.join(' ').slice(0, 64), photoUrl: '' }, body.ref);
}

async function handlePhoneLogin(req, res) {
  const body = await phoneBody(req, res);
  if (!body) return;
  const ipKey = `ip:${clientIp(req)}`;
  const phoneKey = `p:${body.phone}`;
  if (recentFailures(phoneKey) >= 8 || recentFailures(ipKey) >= 20) {
    sendJson(res, 429, { error: "Urinishlar ko'p bo'ldi. 15 daqiqadan keyin qayta urinib ko'ring." });
    return;
  }
  const id = `p:${body.phone}`;
  const stored = await db.getPassword(id);
  if (!(await auth.checkPassword(body.password, stored))) {
    addFailure(phoneKey);
    addFailure(ipKey);
    sendJson(res, 401, { error: "Raqam yoki parol noto'g'ri." });
    return;
  }
  await finishLogin(req, res, { id }, null, { keepExisting: true });
}

async function handleLogout(req, res) {
  sendJson(res, 200, { ok: true }, { 'Set-Cookie': auth.clearCookie(req) });
}

// Barcha qurilmalardan chiqish: sessiya avlodi oshiriladi — boshqa telefon/kompyuterdagi kirishlar bekor bo'ladi.
async function handleLogoutAll(req, res) {
  const user = await currentUser(req);
  if (!user) return sendJson(res, 401, { error: 'Avval kiring.' });
  await db.bumpTokenGen(user.id);
  sendJson(res, 200, { ok: true }, { 'Set-Cookie': auth.clearCookie(req) });
}

// ---------- Ma'lumotlarni sinxronlash ----------

// Haftalik XP: brauzerdagi kunlik XP yozuvlaridan shu hafta kunlarini yig'amiz.
function weeklyXpFrom(state) {
  const xp = state['tu-xp'] && state['tu-xp'].v;
  if (!xp || typeof xp.days !== 'object') return 0;
  const start = weekStart();
  let sum = 0;
  for (const [day, value] of Object.entries(xp.days)) {
    if (day >= start && Number.isFinite(value)) sum += Math.max(0, Math.min(5000, value));
  }
  return Math.round(sum);
}

async function handleState(req, res) {
  const user = await currentUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Avval kiring.' });
    return;
  }
  if (req.method === 'GET') {
    sendJson(res, 200, { data: await db.getState(user.id) });
    return;
  }
  const body = await readJson(req, res, MAX_STATE_BYTES);
  if (!body) return;
  const incoming = {};
  for (const [key, entry] of Object.entries(body.data || {})) {
    // Faqat ilova kalitlarini qabul qilamiz.
    if (/^(tu-|til-ustoz-settings$|til-ustoz-best-)/.test(key) && key.length < 80 && entry && typeof entry.t === 'number') {
      incoming[key] = { v: entry.v, t: Math.min(entry.t, Date.now() + 60000) };
    }
  }
  let merged;
  try {
    merged = await db.mergeState(user.id, incoming);
  } catch (err) {
    if (err.code !== 'state_too_large') throw err;
    sendJson(res, 413, { error: "Saqlanadigan ma'lumot juda katta." });
    return;
  }
  await db.setWeeklyXp(user.id, weekStart(), weeklyXpFrom(merged));
  sendJson(res, 200, { data: merged });
}

// ---------- Reyting va do'stlar ----------

function shortName(row) {
  const last = row.lastName ? ` ${row.lastName[0]}.` : '';
  return `${row.firstName || "O'quvchi"}${last}`;
}

async function handleLeaderboard(req, res) {
  const user = await currentUser(req);
  const week = weekStart();
  const global = await db.leaderboard(week);
  let friends = [];
  if (user) {
    const ids = [user.id, ...(await db.friendIds(user.id))];
    friends = await db.leaderboard(week, ids);
  }
  const map = (rows) => rows.map((r) => ({ name: shortName(r), photoUrl: r.photoUrl, xp: r.xp, me: Boolean(user && r.id === user.id) }));
  sendJson(res, 200, { week, global: map(global), friends: map(friends), loggedIn: Boolean(user) });
}

async function handleAddFriend(req, res) {
  const user = await currentUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Avval kiring.' });
    return;
  }
  const body = await readJson(req, res);
  if (!body) return;
  const friend = typeof body.code === 'string' && (await db.getUserByRef(body.code.trim().toUpperCase()));
  if (!friend || friend.id === user.id) {
    sendJson(res, 404, { error: 'Bunday kod topilmadi.' });
    return;
  }
  await db.addFriends(user.id, friend.id);
  sendJson(res, 200, { ok: true, name: shortName(friend) });
}

async function handleRatingVisibility(req, res) {
  const user = await currentUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Avval kiring.' });
    return;
  }
  const body = await readJson(req, res);
  if (!body) return;
  await db.setShowInRating(user.id, Boolean(body.show));
  sendJson(res, 200, { ok: true });
}

// ---------- Premium ----------

const GET_ROUTES = {
  '/api/me': handleMe,
  '/api/state': handleState,
  '/api/leaderboard': handleLeaderboard,
  '/api/stats': handlePublicStats,
};

const POST_ROUTES = {
  '/api/auth/telegram': handleTelegramLogin,
  '/api/auth/google': handleGoogleLogin,
  '/api/auth/phone/register': handlePhoneRegister,
  '/api/auth/phone/login': handlePhoneLogin,
  '/api/auth/logout': handleLogout,
  '/api/auth/logout-all': handleLogoutAll,
  '/api/state': handleState,
  '/api/friends/add': handleAddFriend,
  '/api/rating/visibility': handleRatingVisibility,
};

module.exports = {
  GET_ROUTES,
  POST_ROUTES,
  activeOffer,
  quota,
  sendLimit,
  voiceQuota,
  sendVoiceLimit,
  planOf,
  config,
  normalizePhone,
  ready: db.ready.then(() => settings.load()),
  currentUser,
  readJson,
  sendJson,
  clientIp,
  tashkentDay,
  weekStart,
  isPremium,
  isPaid,
};
