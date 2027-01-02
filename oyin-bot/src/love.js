// Tanishuv ilovasi (Mini App) uchun API: anketa, kartalar, matchlar, suhbatlar.
const { createHash } = require('crypto');
const { EventEmitter } = require('events');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const subs = require('./subs');
const rewards = require('./rewards');
const party = require('./party');
const friends = require('./friends');
const daily = require('./daily');
const region = require('./region');
const { drawn } = require('./gender');
const { properName } = require('./text');
const match = require('./match');
const stream = require('./stream');
const puzzle = require('./puzzle');
const yakka = require('./yakka');
const juftlik = require('./juftlik');
const share = require('./share');
const aloqa = require('./aloqa');
const GIFTS = require('./gifts');
const kunlik = require('./kunlik');
const ustoz = require('./ustoz');
const viloyat = require('./viloyat');
const { KINDS } = require('./rules');
const katalog = require('./katalog');
const koruvchi = require('./koruvchi');
const { hmac, seal, unseal } = require('./secret');
const { limiter } = require('./guard');

const GOALS = { serious: 'Jiddiy munosabat', friend: "Do'stlik", talk: 'Suhbatlashish', game: "O'yin sherigi" };
const INTERESTS = ['Sport', 'Musiqa', 'Kino', 'Kitob', 'Sayohat', 'Oshpazlik', 'Texnologiya', "O'yinlar", 'Rasm chizish', 'Tabiat', 'Moda', 'Til oʻrganish', 'Avtomobil', 'Raqs', 'Biznes'];
const NOTIFY_MS = 5 * 60 * 1000;
const VOICE = { rate: 16000, max: 60 }; // 16 kHz mono WAV, soniya
const REACTS = ['❤️', '😂', '👍', '😮', '😢', '🔥'];
const FILES = { card: share.SIZE, reportdraw: 400 * 1024, snap: 1024 * 1024, photo: 3 * 1024 * 1024, selfie: 3 * 1024 * 1024, pic: 3 * 1024 * 1024, voice: 2 * 1024 * 1024, receipt: 5 * 1024 * 1024 }; // fayl qabul qiladigan so'rovlar

const events = new EventEmitter(); // 'gift' (kimdan, kimga), 'pay' (kim, tasdiqlandimi)

class ApiError extends Error {
  constructor(status, text) {
    super(text);
    this.status = status;
  }
}
const fail = (text, status = 400) => {
  throw new ApiError(status, text);
};

const faceSign = (u) => hmac(`yuz:${u.id}:${u.photo}`).toString('hex').slice(0, 32);
const faceUrl = (u) => (u.photo ? `face/${seal(u.id)}/${faceSign(u)}` : null);

async function facePhoto(sealed, sig) {
  const id = unseal(sealed);
  const u = id && (await db.getUser(id));
  return u?.photo && !u.banned && sig === faceSign(u) ? u.photo : null;
}

// Ovozli xabar bazada "soniya:file_id", rasm "file_id" bo'lib turadi, ilovaga faqat imzoli havola beriladi.
const voiceSign = (m) => hmac(`ovoz:${m.id}:${m.text}`).toString('hex').slice(0, 32);
async function voiceFile(id, sig) {
  const m = await db.one("SELECT id, text FROM oyin_messages WHERE id = ? AND kind = 'voice' AND gone = 0", id);
  return m && sig === voiceSign(m) ? m.text.slice(m.text.indexOf(':') + 1) : null;
}
const picSign = (m) => hmac(`rasm:${m.id}:${m.text}`).toString('hex').slice(0, 32);
async function picFile(id, sig) {
  const m = await db.one("SELECT id, text FROM oyin_messages WHERE id = ? AND kind = 'pic' AND gone = 0", id);
  return m && sig === picSign(m) ? m.text : null;
}

const listOf = (text) => (text ? text.split('|') : []);
const person = (u, me) => ({
  id: seal(u.id), name: u.name, age: u.age, gender: u.gender, figure: drawn(u), city: u.city, about: aloqa.contact(u.about) ? '' : u.about || '',
  goal: GOALS[u.goal] || null, interests: listOf(u.interests), photo: faceUrl(u),
  verified: Boolean(u.verified), top: subs.onTop(u), gone: u.gone > 0, sup: Boolean(u.sup), fit: me ? match.score(me, u) : null,
  level: rewards.level(u.xp), frame: rewards.wearing(u, 'frame'),
  ratings: Object.fromEntries(Object.keys(KINDS).map((k) => [k, u[k]])),
});

const GIRLS = 'Qizlarga yozish bepul: tanishuv anketasini toʻldiring.';
const complete = (u) => Boolean(u.gender && u.want && u.city && u.about !== null);

// ---------- Matchlar va xabarlar ----------

const pair = (a, b) => (a < b ? [a, b] : [b, a]);
const NOT_BLOCKED = `NOT EXISTS (SELECT 1 FROM oyin_blocks b
  WHERE (b.from_id = ?1 AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?1))`;

const matches = (id) =>
  db.all(
    `SELECT u.*, m.text AS last_text, m.kind AS last_kind, m.from_id AS last_from, m.created_at AS last_at,
       (SELECT COUNT(*) FROM oyin_messages x WHERE x.a = min(?1, u.id) AND x.b = max(?1, u.id) AND x.from_id = u.id AND x.gone = 0
          AND x.id > COALESCE((SELECT last_id FROM oyin_reads r WHERE r.user_id = ?1 AND r.peer_id = u.id), 0)) AS unread,
       EXISTS (SELECT 1 FROM oyin_allows o WHERE o.user_id = ?1 AND o.peer_id = u.id) AS my_ok,
       EXISTS (SELECT 1 FROM oyin_allows o WHERE o.user_id = u.id AND o.peer_id = ?1) AS their_ok
     FROM oyin_likes l1 JOIN oyin_likes l2 ON l2.from_id = l1.to_id AND l2.to_id = l1.from_id AND l2.val = 1
     JOIN oyin_users u ON u.id = l1.to_id AND u.banned = 0
     LEFT JOIN oyin_messages m ON m.id = (SELECT max(id) FROM oyin_messages y WHERE y.a = min(?1, u.id) AND y.b = max(?1, u.id) AND y.gone = 0)
     WHERE l1.from_id = ?1 AND l1.val = 1 AND ${NOT_BLOCKED}
     ORDER BY COALESCE(m.created_at, 0) DESC, l1.rowid DESC LIMIT 100`,
    id
  );

const lastText = (u) =>
  ({ game: "🎲 O'yinga taklif", voice: '🎤 Ovozli xabar', pic: '📷 Rasm', gift: `🎁 ${GIFTS[u.last_text]?.title}` })[u.last_kind] || u.last_text;

// Oldinda turadiganlar (super like va "Birinchi chiqish") va eng yangi 50 tasi alohida olinadi: yuzlab eski yoqtirishlar har safar oʻqilmaydi.
const LIKERS = 50;
async function likers(id, now = Date.now()) {
  const pick = (more, args) => db.all(
    `SELECT u.*, l.rowid AS liked, EXISTS (SELECT 1 FROM oyin_supers s WHERE s.from_id = u.id AND s.to_id = ?1) AS sup
     FROM oyin_likes l JOIN oyin_users u ON u.id = l.from_id AND u.banned = 0 AND u.gone = 0 AND u.visible = 1
     WHERE l.to_id = ?1 AND l.val = 1 AND ${NOT_BLOCKED}
       AND NOT EXISTS (SELECT 1 FROM oyin_likes m WHERE m.from_id = ?1 AND m.to_id = u.id) ${more}
     ORDER BY l.rowid DESC LIMIT ${LIKERS}`, id, ...args
  );
  const front = 'AND l.from_id IN (SELECT from_id FROM oyin_supers WHERE to_id = ?1)';
  const paid = 'AND l.from_id IN (SELECT id FROM oyin_users WHERE top_until > ?2 AND top_until > 0)';
  const found = new Map((await Promise.all([pick(front, []), pick(paid, [now]), pick('', [])])).flat().map((u) => [u.id, u]));
  return [...found.values()]
    .sort((a, b) => b.sup - a.sup || (b.top_until > now) - (a.top_until > now) || b.liked - a.liked)
    .slice(0, LIKERS);
}

async function matched(me, id) {
  const row = await db.one(
    `SELECT 1 FROM oyin_likes x JOIN oyin_likes y ON y.from_id = x.to_id AND y.to_id = x.from_id AND y.val = 1
     WHERE x.from_id = ? AND x.to_id = ? AND x.val = 1`,
    me, id
  );
  const u = row && !(await db.blocked(me, id)) && (await db.getUser(id));
  return u && !u.banned ? u : null;
}

// Suhbatga ruxsat: 'ask' - men hali bermaganman, 'wait' - u bermagan, 'open' - yozishsa boʻladi.
const allowState = (mine, their) => ({ state: mine ? (their ? 'open' : 'wait') : 'ask', their: Boolean(their) });
async function allowOf(me, id) {
  const rows = await db.all('SELECT user_id FROM oyin_allows WHERE (user_id = ?1 AND peer_id = ?2) OR (user_id = ?2 AND peer_id = ?1)', me, id);
  return allowState(rows.some((r) => r.user_id === me), rows.some((r) => r.user_id === id));
}

// createApi: social - bot bilan bog'liq amallar (qarang: bot.js), push - ochiq ilovalarga signal.
function createApi({ auth, social, push, online }) {
  const notified = new Map();
  const calls = limiter(15, 1000);
  const uploads = limiter(20, 60 * 1000);

  events.on('pay', (id, ok) => push(id, { t: 'paid', ok }));
  events.on('check', (id) => push(id, { t: 'check' }));
  events.on('gift', (from, to) => {
    push(to, { t: 'dm', from: seal(from) });
    push(from, { t: 'dm', from: seal(to) });
  });

  async function addMessage(me, id, kind, text, replyTo) {
    const [a, b] = pair(me.id, id);
    // Javob faqat shu suhbatdagi, oʻchirilmagan xabarga.
    const to = Number(replyTo) > 0 && (await db.one('SELECT id FROM oyin_messages WHERE id = ? AND a = ? AND b = ? AND gone = 0', Number(replyTo), a, b));
    const [m] = await db.all(
      'INSERT INTO oyin_messages (a, b, from_id, kind, text, created_at, reply) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
      a, b, me.id, kind, text, Date.now(), to ? to.id : null
    );
    push(id, { t: 'dm', from: seal(me.id) });
    push(me.id, { t: 'dm', from: seal(id) });
    const key = `${me.id}:${id}`;
    if (!online(id) && Date.now() - (notified.get(key) || 0) > NOTIFY_MS) {
      notified.set(key, Date.now());
      social.notifyMessage(me, id, seal(me.id), kind);
    }
    return m.id;
  }

  // Ovoz yoki rasm ham bitta xabar. Telegramga saqlanmasa, bepul xabar qaytariladi.
  async function sendFile(me, u, kind, replyTo, save) {
    if (!(await subs.useMsg(me.id, u))) fail('obuna', 402);
    let text;
    try {
      text = await save();
    } catch (e) {
      if (!subs.writesFree(me)) await subs.refundMsg(me.id);
      throw e;
    }
    const id = await addMessage(me, u.id, kind, text, replyTo);
    if (!subs.writesFree(me)) await games.refresh(me.id);
    return { id };
  }

  const target = (body) => unseal(body.id) || fail("Bu odam topilmadi.", 404);
  const needMatch = async (me, body) => (await matched(me.id, target(body))) || fail('Bu suhbat endi mavjud emas.', 404);
  const needOpen = async (me, body) => {
    const u = await needMatch(me, body);
    if ((await allowOf(me.id, u.id)).state !== 'open') fail('Avval ikkalangiz ham suhbatga ruxsat berishingiz kerak.', 403);
    return u;
  };
  const needProfile = (me) => {
    if (!db.isAdult(me) || !me.visible) fail("Avval anketangizni to'ldiring va ko'rinadigan qiling.", 403);
  };

  const needJpeg = (body) => {
    if (!Buffer.isBuffer(body) || body.length < 100 || body.readUIntBE(0, 3) !== 0xffd8ff) fail("Rasmni o'qib bo'lmadi.");
  };
  // Bitta rasm: yangisi eskisining o'rniga tushadi. U hali tekshirilmagan, shuning uchun belgi olinadi.
  async function setPhoto(id, photo) {
    await db.setUser(id, { photo });
    await match.dropCheck(id);
    await games.refresh(id);
    return methods.me(await db.getUser(id));
  }

  const sending = new Set(); // cheki yoki selfisi yuklanayotganlar

  async function orderOf(me, { gift, id, days, top }) {
    if (!db.isAdult(me)) fail('Obuna 18+ uchun. Avval yoshingizni kiriting.', 403);
    if (top) {
      if (!complete(me) || !me.visible) fail('Avval anketangizni toʻldirib, koʻrinadigan qiling.');
      return { ...subs.TOP, title: '🚀 Birinchi chiqish', note: `Anketangiz tanishuvda ${subs.TOP.days} kun oldinda chiqadi. Obunadan alohida: xabar yozish bunga kirmaydi.`, top: true };
    }
    if (!gift) return { ...(subs.plan(days) || subs.PLANS[0]), title: '💎 Obuna', plans: subs.PLANS, note: subs.girl(me) ? 'Cheksiz ❤️. Xabar, stiker va iboralar sizga obunasiz ham bepul.' : `Cheksiz ❤️, xabar, stiker va iboralar. Qizlarga stiker yuborish ham ochiladi.${me.gender ? '' : ` ${GIRLS}`}` };
    if (!Object.hasOwn(GIFTS, gift)) fail("Sovg'ani tanlang.");
    const u = await needOpen(me, { id });
    return {
      title: `${GIFTS[gift].title} - ${u.name} uchun`, price: GIFTS[gift].cost,
      note: "Suhbatda rasm bo'lib chiqadi (haqiqiy buyum emas).", gift, peerId: u.id,
    };
  }
  const needCheckers = async () => social.checkers || fail("Tasdiqlash hozircha ulanmagan. Keyinroq urinib ko'ring.", 503);
  const needCards = async () => {
    const cards = await social.payCards();
    return cards.length ? cards : fail("To'lov hozircha ulanmagan. Keyinroq urinib ko'ring.", 503);
  };

  const methods = {
    ...rewards.methods(fail),
    ...daily.methods(fail),
    ...stream.methods(fail, social),
    ...friends.methods(fail, social),
    ...puzzle.methods(fail),
    ...yakka.methods(fail),
    ...katalog.methods(fail),
    ...koruvchi.methods(),
    ...kunlik.methods(fail),
    ...ustoz.methods(fail),
    ...viloyat.methods(fail),
    ...juftlik.methods(fail, social, { matches, matched }),
    ...share.methods(fail, social),
    async me(me) {
      return {
        ...person(me), about: me.about || '', age: me.age, want: me.want, goal: me.goal, visible: Boolean(me.visible),
        minor: Boolean(me.age && me.adult_from > Date.now()), complete: db.isAdult(me) && complete(me),
        filters: { min: me.f_min, max: me.f_max, city: Boolean(me.f_city), region: me.f_region || (me.f_city ? me.region : null) },
        region: me.region,
        sub: subs.active(me) ? me.sub_until : null, topTill: subs.onTop(me) ? me.top_until : null, topPlan: subs.TOP, free: { likes: subs.likesLeft(me), msgs: subs.msgsLeft(me), girls: subs.msgsLeft(me, { id: 1, gender: 'f' }), maxLikes: subs.FREE_LIKES, write: subs.girl(me) }, price: subs.FROM, plans: subs.PLANS,
        options: { regions: region.LIST, goals: GOALS, interests: INTERESTS, gifts: GIFTS, quiz: match.QUIZ, openers: match.OPENERS, reacts: REACTS, voiceMax: VOICE.max },
        quiz: me.quiz ? [...me.quiz].map(Number) : null, check: await match.checkState(me), supers: await match.supersLeft(me), gifts: await subs.received(me.id),
        game: games.activeOf(me.id)?.id || null, party: party.activeOf(me.id)?.id || null,
        tables: Object.entries(party.KINDS).map(([kind, { name, icon, sizes, usual }]) => ({ kind, name, icon, sizes, size: usual ?? sizes.at(-1) })),
      };
    },

    async save(me, body) {
      const set = {};
      const has = (k) => body[k] !== undefined;
      if (me.age && me.adult_from > Date.now()) fail("Tanishuv bo'limi 18 yoshdan ochiladi.", 403);
      if (has('age')) {
        const age = Number(body.age);
        if (!Number.isInteger(age) || age < 7 || age > 99) fail("Yoshingizni to'g'ri kiriting.");
        if (age !== me.age) Object.assign(set, db.ageFields(age));
        if (age < 18) {
          await social.quitLive(me.id);
          await db.setUser(me.id, { ...set, visible: 0 });
          await games.refresh(me.id);
          fail("Tanishuv bo'limi 18 yoshdan ochiladi.", 403);
        }
      }
      if (has('name') && String(body.name).trim() !== me.name) {
        set.name = properName(body.name) || fail('Ismni harflar bilan yozing (2-24 ta harf).');
        set.named = 1;
        set.figure = null; // odamcha yangi ismga qaraydi
      }
      if (has('quiz')) set.quiz = match.validQuiz(body.quiz) ? body.quiz.join('') : fail('Hamma savolga javob bering.');
      if (has('gender')) set.gender = ['m', 'f'].includes(body.gender) ? body.gender : fail('Jinsingizni tanlang.');
      if (has('want')) set.want = ['m', 'f', 'any'].includes(body.want) ? body.want : fail('Kimni qidirayotganingizni tanlang.');
      if (has('city')) set.city = String(body.city).trim().slice(0, 40) || fail('Shahringizni yozing.');
      if (has('region')) {
        set.region = region.LIST.includes(body.region) ? body.region : fail('Viloyatingizni tanlang.');
        if (set.region !== me.region || !me.city) set.city = set.region; // oʻzi yozgan tuman nomi viloyat oʻzgarmasa qoladi
      }
      if (has('about')) {
        set.about = String(body.about).trim().slice(0, 300);
        if (aloqa.contact(set.about)) fail('🔒 «Oʻzim haqimda»ga telefon raqam, Telegram yoki Instagram niki va havola yozilmaydi.');
      }
      if (has('goal')) set.goal = Object.hasOwn(GOALS, body.goal) ? body.goal : null;
      if (has('interests')) {
        set.interests = INTERESTS.filter((x) => Array.isArray(body.interests) && body.interests.includes(x)).slice(0, 6).join('|') || null;
      }
      if (has('filters')) {
        const age = (v) => (Number.isInteger(v) && v >= 18 && v <= 99 ? v : null);
        set.f_min = age(body.filters?.min);
        set.f_max = age(body.filters?.max);
        set.f_city = body.filters?.city ? 1 : 0;
        set.f_region = region.LIST.includes(body.filters?.region) ? body.filters.region : null;
        if (set.f_min && set.f_max && set.f_min > set.f_max) [set.f_min, set.f_max] = [set.f_max, set.f_min];
      }
      const next = { ...me, ...set };
      const ready = db.isAdult(next) && complete(next);
      const first = ready && !(db.isAdult(me) && complete(me));
      if (first) set.visible = 1;
      else if (has('visible')) {
        if (body.visible && !ready) fail("Avval anketani to'ldiring.");
        set.visible = body.visible ? 1 : 0;
      }
      if (first) set.step = null; // botdagi chala anketa savoli bekor
      if (set.visible === 0 || (has('gender') && set.gender !== me.gender) || (has('want') && set.want !== me.want)) {
        await social.quitLive(me.id);
      }
      if (Object.keys(set).length) await db.setUser(me.id, set);
      if (has('gender') && set.gender !== me.gender) await match.dropCheck(me.id);
      // Birinchi javoblardan keyin bugungi juftlik moslik bo'yicha qayta tanlanadi.
      if (set.quiz && !me.quiz) await db.run('DELETE FROM oyin_pairs WHERE user_id = ?', me.id);
      await games.refresh(me.id);
      return methods.me(await db.getUser(me.id));
    },

    async photo(me, body) {
      if (!db.isAdult(me)) fail("Avval yoshingizni kiriting (18+).", 403);
      needJpeg(body);
      return setPhoto(me.id, await social.savePhoto(me.id, body));
    },
    photodel: (me) => setPhoto(me.id, null),

    // ---------- Haqiqiy odam belgisi ----------

    async verify(me) {
      needProfile(me);
      if (!me.photo) fail("Avval anketaga rasm qo'ying: selfi shu rasm bilan solishtiriladi.");
      const state = await match.checkState(me);
      if (state === 'ok' || state === 'pending') return { state };
      if (await match.tooSoon(me.id)) fail("Hozirgina tekshirildi. 10 daqiqadan keyin qayta urinib ko'ring.");
      return { state, pose: await match.poseFor(me.id) };
    },
    async selfie(me, body) {
      needProfile(me);
      needJpeg(body);
      if (sending.has(me.id)) fail('Selfi yuborilyapti.');
      sending.add(me.id);
      try {
        const state = await match.checkState(me);
        if (!me.photo || state === 'ok' || state === 'pending' || (await match.tooSoon(me.id))) fail("Hozir yuborib bo'lmaydi.");
        await needCheckers();
        await social.submitSelfie(me, body);
      } finally {
        sending.delete(me.id);
      }
      return methods.me(await db.getUser(me.id));
    },

    async deck(me) {
      needProfile(me);
      const pair = await match.pairOf(me);
      return { people: (await match.deck(me)).map((u) => person(u, me)), pair: pair && person(pair, me) };
    },
    // Oxirgi o'tkazilgan kartani qaytarish.
    async undo(me, body) {
      needProfile(me);
      const id = target(body);
      const done = await db.all('DELETE FROM oyin_likes WHERE from_id = ? AND to_id = ? AND val = -1 RETURNING to_id', me.id, id);
      const [u] = done.length ? await db.profiles(me, 1, id) : [];
      return { person: u ? person(u, me) : null };
    },

    async swipe(me, body) {
      needProfile(me);
      const id = target(body);
      if (id === me.id) fail("O'zingizni tanlab bo'lmaydi.");
      if (!body.like) {
        await db.run('INSERT OR IGNORE INTO oyin_likes VALUES (?, ?, -1)', me.id, id);
        return {};
      }
      const sup = Boolean(body.super);
      if (sup && !(await match.useSuper(me, id))) fail(subs.active(me) ? 'Bugungi super like tugadi. Ertaga yangilanadi.' : 'Bugungi super like ishlatilgan. Obuna bilan kuniga 3 ta.');
      const result = await social.like(me, id, sup);
      if (sup && !['liked', 'match'].includes(result)) await match.backSuper(me.id, id);
      if (result === 'limit') return { limit: true };
      if (result === 'match') {
        push(id, { t: 'dm', from: seal(me.id) });
        return { match: person(await db.getUser(id), me) };
      }
      return { gone: result === 'gone' };
    },

    async again(me) {
      await db.run('DELETE FROM oyin_likes WHERE from_id = ? AND val = -1', me.id);
      return methods.deck(me);
    },

    async matches(me) {
      const list = await matches(me.id);
      return {
        matches: list.map((u) => ({
          ...person(u, me), unread: u.unread, online: online(u.id), allow: allowState(u.my_ok, u.their_ok),
          last: u.last_at && { mine: u.last_from === me.id, at: u.last_at, text: lastText(u) },
        })),
        likers: me.visible ? (await likers(me.id)).map((u) => person(u, me)) : [],
      };
    },

    // Maxfiylik eslatmasidan keyingi "Ruxsat beraman".
    async allow(me, body) {
      const u = await needMatch(me, body);
      const { rowsAffected } = await db.run('INSERT OR IGNORE INTO oyin_allows VALUES (?, ?)', me.id, u.id);
      const allow = await allowOf(me.id, u.id);
      if (rowsAffected) {
        push(u.id, { t: 'dm', from: seal(me.id) });
        if (!online(u.id)) social.notifyMessage(me, u.id, seal(me.id), allow.state === 'open' ? 'opened' : 'allowed');
      }
      return { allow };
    },

    async messages(me, body) {
      const u = await needMatch(me, body);
      const allow = await allowOf(me.id, u.id);
      const peer = { ...person(u, me), online: online(u.id), seen: u.last_seen || 0 };
      if (allow.state !== 'open') return { peer, allow, read: 0, messages: [] };
      const [a, b] = pair(me.id, u.id);
      const rows = await db.all(
        'SELECT * FROM (SELECT * FROM oyin_messages WHERE a = ? AND b = ? AND id > ? ORDER BY id DESC LIMIT 200) ORDER BY id',
        a, b, Number(body.after) || 0
      );
      if (rows.length) {
        await db.run(
          `INSERT INTO oyin_reads VALUES (?, ?, ?)
           ON CONFLICT(user_id, peer_id) DO UPDATE SET last_id = max(last_id, excluded.last_id)`,
          me.id, u.id, rows.at(-1).id
        );
        if (rows.some((m) => m.from_id === u.id)) push(u.id, { t: 'read', from: seal(me.id), id: rows.at(-1).id });
      }
      const shown = rows.filter((m) => !m.gone);
      const heads = [...new Set(shown.map((m) => m.reply).filter(Boolean))];
      const quoted = new Map((heads.length ? await db.all(
        `SELECT id, from_id, kind, text FROM oyin_messages WHERE a = ? AND b = ? AND gone = 0 AND id IN (${heads.map(() => '?').join(',')})`, a, b, ...heads
      ) : []).map((m) => [m.id, { id: m.id, mine: m.from_id === me.id, text: lastText({ last_kind: m.kind, last_text: m.text }).slice(0, 90) }]));
      return {
        peer, allow,
        read: (await db.one('SELECT last_id FROM oyin_reads WHERE user_id = ? AND peer_id = ?', u.id, me.id))?.last_id || 0,
        messages: shown.map((m) => ({
          id: m.id, mine: m.from_id === me.id, kind: m.kind, at: m.created_at,
          ...(m.kind === 'voice' ? { text: '', sec: parseInt(m.text, 10), url: `voice/${m.id}/${voiceSign(m)}` }
            : m.kind === 'pic' ? { text: '', url: `pic/${m.id}/${picSign(m)}` } : { text: m.text }),
          react: [m.react_a, m.react_b].filter(Boolean), my: (m.a === me.id ? m.react_a : m.react_b) || null,
          ...(m.reply && { reply: quoted.get(m.reply) || { id: 0, text: 'Oʻchirilgan xabar' } }),
        })),
      };
    },
    async typing(me, body) {
      push((await needOpen(me, body)).id, { t: 'typing', from: seal(me.id) });
      return {};
    },
    // Oʻz xabarini ikkala tomondan oʻchirish. Matni shikoyat tekshiruvi uchun bazada qoladi.
    async erase(me, body) {
      const u = await needMatch(me, body);
      const [a, b] = pair(me.id, u.id);
      const [m] = await db.all(
        "UPDATE oyin_messages SET gone = 1 WHERE id = ? AND a = ? AND b = ? AND from_id = ? AND gone = 0 AND kind IN ('text', 'voice', 'pic') RETURNING id",
        Number(body.msg) || 0, a, b, me.id
      );
      if (!m) fail('Xabar topilmadi.', 404);
      push(u.id, { t: 'mdel', from: seal(me.id), id: m.id });
      return {};
    },
    async react(me, body) {
      const u = await needOpen(me, body);
      if (body.emoji !== null && !REACTS.includes(body.emoji)) fail('Reaksiyani tanlang.');
      const [a, b] = pair(me.id, u.id);
      const [m] = await db.all(
        `UPDATE oyin_messages SET ${me.id === a ? 'react_a' : 'react_b'} = ? WHERE id = ? AND a = ? AND b = ? AND gone = 0 RETURNING id, react_a, react_b`,
        body.emoji, Number(body.msg) || 0, a, b
      );
      if (!m) fail('Xabar topilmadi.', 404);
      const react = [m.react_a, m.react_b].filter(Boolean);
      push(u.id, { t: 'mreact', from: seal(me.id), id: m.id, react });
      return { react };
    },
    async voice(me, buffer, headers) {
      const u = await needOpen(me, { id: headers['x-peer'] });
      // Faqat ilova yozadigan ko'rinish: 16 kHz, mono, 16 bit WAV.
      const ok = buffer.length > 44 && buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 16) === 'WAVEfmt '
        && buffer.readUInt16LE(20) === 1 && buffer.readUInt16LE(22) === 1 && buffer.readUInt32LE(24) === VOICE.rate && buffer.readUInt16LE(34) === 16;
      const sec = ok ? Math.round((buffer.length - 44) / (VOICE.rate * 2)) : 0;
      if (!ok || sec < 1 || sec > VOICE.max + 1) fail("Ovozni o'qib bo'lmadi, qayta yozib ko'ring.");
      return sendFile(me, u, 'voice', headers['x-reply'], async () => `${sec}:${await social.saveVoice(me.id, buffer)}`);
    },
    // Suhbatdagi rasm: oluvchida xira turadi, bosib ruxsat bersa ochiladi (public/love-app.js).
    async pic(me, buffer, headers) {
      const u = await needOpen(me, { id: headers['x-peer'] });
      if (!db.isAdult(me)) fail("Rasm yuborib bo'lmaydi.", 403);
      needJpeg(buffer);
      return sendFile(me, u, 'pic', headers['x-reply'], () => social.savePhoto(me.id, buffer));
    },

    async say(me, body) {
      const u = await needOpen(me, body);
      const text = String(body.text || '').trim().slice(0, 1000) || fail('Xabar yozing.');
      if (aloqa.leaks(`dm:${me.id}:${u.id}`, text)) fail(aloqa.TEXT);
      if (!(await subs.useMsg(me.id, u))) fail('obuna', 402);
      const id = await addMessage(me, u.id, 'text', text, body.reply);
      if (!subs.writesFree(me)) await games.refresh(me.id);
      return { id };
    },

    // To'lov oynasida yosh bir marta so'raladi (keyin bu yerdan o'zgarmaydi).
    async age(me, body) {
      if (!me.age) {
        if (!Number.isInteger(body.age) || body.age < 7 || body.age > 99) fail("Yoshingizni to'g'ri kiriting.");
        await db.setUser(me.id, { ...db.ageFields(body.age), ...(body.age < 18 ? { visible: 0 } : {}) });
        await games.refresh(me.id);
      }
      return { ok: db.isAdult(await db.getUser(me.id)) };
    },

    // To'lov oynasi uchun: nima, qancha, qaysi kartaga. body.gift bo'lmasa - obuna.
    async pay(me, body) {
      if (!me.age) return { needAge: true };
      const order = await orderOf(me, body);
      if (await subs.pendingOf(me.id)) return { pending: true };
      const cards = await needCards();
      return { title: order.title, price: order.price, plans: order.plans, note: order.note, cards, card: cards[0] }; // card - ilovasi eski nusxada ochiq turganlar uchun
    },

    async receipt(me, buffer, headers) {
      const order = await orderOf(me, { gift: headers['x-gift'], id: headers['x-peer'], days: headers['x-days'], top: headers['x-top'] === '1' });
      await needCards();
      const pdf = buffer.subarray(0, 5).toString('latin1') === '%PDF-';
      const image = buffer.length > 100 && [0xffd8ff, 0x89504e].includes(buffer.readUIntBE(0, 3));
      if (!pdf && !image) fail('Chekni rasm yoki PDF qilib yuboring.');
      const wait = 'Oldingi chekingiz hali tekshirilmoqda.';
      if (sending.has(me.id)) fail(wait);
      sending.add(me.id); // bazani kutishdan oldin - ikkinchi bosish shu yerda to'xtaydi
      try {
        if (await subs.pendingOf(me.id)) fail(wait);
        const uniqueId = createHash('sha256').update(buffer).digest('hex');
        return { opened: await social.submitReceipt(me, buffer, { pdf, uniqueId, gift: order.gift, peerId: order.peerId, days: order.days, top: order.top }) };
      } finally {
        sending.delete(me.id);
      }
    },

    // Matchni o'yinga chaqirish - obunasiz ham mumkin.
    async invite(me, body) {
      const u = await needOpen(me, body);
      if (!Object.hasOwn(KINDS, body.kind)) fail("O'yinni tanlang.");
      if (games.activeOf(me.id)) fail("Avval boshlangan o'yiningizni tugating.");
      const [a, b] = pair(me.id, u.id);
      const last = await db.one("SELECT max(created_at) AS at FROM oyin_messages WHERE a = ? AND b = ? AND from_id = ? AND kind = 'game'", a, b, me.id);
      if (last.at > Date.now() - 30000) fail("Taklif yuborilgan, biroz kuting.");
      const code = await lobby.invite(me.id, body.kind);
      return { id: await addMessage(me, u.id, 'game', `${body.kind}:${code}`) };
    },

    async accept(me, body) {
      const result = await lobby.accept(me.id, String(body.code));
      const text = {
        expired: 'Bu taklif eskirgan.', own: 'Bu sizning taklifingiz, javobni kuting.',
        busy: "Suhbatdoshingiz hozir boshqa o'yinda.", playing: "Avval boshlangan o'yiningizni tugating.",
      }[result];
      if (text) fail(text);
      return { game: games.activeOf(me.id)?.id };
    },

    async unmatch(me, body) {
      const id = target(body);
      await db.run('INSERT OR REPLACE INTO oyin_likes VALUES (?, ?, -1)', me.id, id);
      await db.run('DELETE FROM oyin_allows WHERE (user_id = ?1 AND peer_id = ?2) OR (user_id = ?2 AND peer_id = ?1)', me.id, id); // yana yoqishsa, qayta soʻraladi
      return {};
    },

    async report(me, body) {
      const id = target(body);
      if (!(await db.getUser(id))) fail('Bu odam topilmadi.', 404);
      const [a, b] = pair(me.id, id);
      const rows = await db.all("SELECT * FROM oyin_messages WHERE a = ? AND b = ? AND kind IN ('text', 'voice', 'pic') ORDER BY id DESC LIMIT 15", a, b);
      await social.report(me, id, `Ilova\n${rows.reverse().map((m) => `${m.from_id}: ${m.gone ? '(oʻchirgan) ' : ''}${{ voice: '🎤 ovozli xabar', pic: '📷 rasm' }[m.kind] || m.text}`).join('\n').slice(-600)}`);
      const voices = rows.filter((m) => m.kind === 'voice' && m.from_id === id).slice(-3);
      if (voices.length) await social.showVoices(voices.map((m) => m.text.slice(m.text.indexOf(':') + 1)));
      const pics = rows.filter((m) => m.kind === 'pic' && m.from_id === id).slice(-3);
      if (pics.length) await social.showPics(pics.map((m) => m.text));
      return {};
    },

    async live(me) {
      await social.goLive(me);
      return {};
    },

    async play(me, body) {
      if (!Object.hasOwn(KINDS, body.kind)) fail("O'yinni tanlang.");
      const state = await lobby.search(me.id, body.kind);
      return { state, game: games.activeOf(me.id)?.id || null };
    },
    async party(me, body) {
      if (!Object.hasOwn(party.KINDS, body.kind)) fail("O'yinni tanlang.");
      const { sizes } = party.KINDS[body.kind];
      if (!sizes.includes(body.size)) fail('Necha kishilik stol?');
      const { state, table } = await party.find(me.id, body.kind, body.size);
      if (state === 'playing') fail("Avval boshlangan o'yiningizni tugating.");
      if (state === 'adult') fail('Begonalar bilan bu oʻyin 18+. Yoshingizni kiriting yoki botdan «Doʻstlar» stolini oching.', 403);
      return { id: table.id };
    },
    // Krokodil: nojoʻya rasm. Kadr adminga boradi, chizgan odam bloklanadi.
    async reportdraw(me, buffer, headers) {
      const t = party.get(String(headers['x-table'] || ''));
      const id = t?.seats[Number(headers['x-seat'])];
      if (!t?.seats.includes(me.id) || !party.human(id || 0) || id === me.id) fail('Bu odam topilmadi.', 404);
      const shot = buffer.length > 100 && buffer.readUIntBE(0, 3) === 0xffd8ff ? buffer : null;
      await social.reportStream(me, id, shot, false, '🎨 Krokodil rasmi');
      return {};
    },
    async playing(me) {
      return { game: games.activeOf(me.id)?.id || null };
    },
    async stop(me) {
      await lobby.cancel(me.id);
      return {};
    },
  };

  async function read(req, limit) {
    const parts = [];
    let size = 0;
    for await (const p of req) {
      size += p.length;
      if (size > limit) fail('Fayl juda katta.', 413);
      parts.push(p);
    }
    return Buffer.concat(parts);
  }

  return async function handle(req, res, name) {
    const reply = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    try {
      const from = auth(req.headers['x-init-data']) || fail('Ilovani bot ichidagi tugma orqali oching.', 401);
      if (!calls(from.id)) fail('Biroz sekinroq.', 429);
      if (!Object.hasOwn(methods, name)) fail('Topilmadi.', 404);
      if (FILES[name] && !uploads(from.id)) fail('Juda koʻp fayl yubordingiz. Bir daqiqadan keyin urinib koʻring.', 429);
      const raw = await read(req, FILES[name] || 16384);
      let body = raw;
      if (!FILES[name]) {
        try {
          body = raw.length ? JSON.parse(raw) : {};
        } catch {
          fail("So'rov noto'g'ri.");
        }
        if (!body || typeof body !== 'object') fail("So'rov noto'g'ri.");
      }
      const me = (await db.getUser(from.id)) || (await db.touchUser(from));
      if (me.banned) fail('Siz bloklangansiz.', 403);
      friends.touch(me.id);
      reply(200, await methods[name](me, body, req.headers));
    } catch (e) {
      if (!(e instanceof ApiError)) console.error('API xatosi:', name, e);
      reply(e.status || 500, { error: e instanceof ApiError ? e.message : "Xatolik yuz berdi, qayta urinib ko'ring." });
    }
  };
}

const matchIds = async (id) => (await matches(id)).slice(0, 30).map((u) => u.id);

module.exports = { createApi, likers, person, matchIds, facePhoto, voiceFile, picFile, matched, events };
