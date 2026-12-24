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
const GIFTS = require('./gifts');
const { KINDS } = require('./rules');
const { hmac, seal, unseal } = require('./secret');

const GOALS = { serious: 'Jiddiy munosabat', friend: "Do'stlik", talk: 'Suhbatlashish', game: "O'yin sherigi" };
const INTERESTS = ['Sport', 'Musiqa', 'Kino', 'Kitob', 'Sayohat', 'Oshpazlik', 'Texnologiya', "O'yinlar", 'Rasm chizish', 'Tabiat', 'Moda', 'Til oʻrganish', 'Avtomobil', 'Raqs', 'Biznes'];
const NOTIFY_MS = 5 * 60 * 1000;
const FILES = { photo: 3 * 1024 * 1024, receipt: 5 * 1024 * 1024 }; // fayl qabul qiladigan so'rovlar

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

const listOf = (text) => (text ? text.split('|') : []);
const person = (u) => ({
  id: seal(u.id), name: u.name, age: u.age, gender: u.gender, city: u.city, about: u.about || '',
  goal: GOALS[u.goal] || null, interests: listOf(u.interests), photo: faceUrl(u),
  level: rewards.level(u.xp), frame: rewards.wearing(u, 'frame'),
  ratings: Object.fromEntries(Object.keys(KINDS).map((k) => [k, u[k]])),
});

const complete = (u) => Boolean(u.gender && u.want && u.city && u.about !== null);

// ---------- Matchlar va xabarlar ----------

const pair = (a, b) => (a < b ? [a, b] : [b, a]);
const NOT_BLOCKED = `NOT EXISTS (SELECT 1 FROM oyin_blocks b
  WHERE (b.from_id = ?1 AND b.to_id = u.id) OR (b.from_id = u.id AND b.to_id = ?1))`;

const matches = (id) =>
  db.all(
    `SELECT u.*, m.text AS last_text, m.kind AS last_kind, m.from_id AS last_from, m.created_at AS last_at,
       (SELECT COUNT(*) FROM oyin_messages x WHERE x.a = min(?1, u.id) AND x.b = max(?1, u.id) AND x.from_id = u.id
          AND x.id > COALESCE((SELECT last_id FROM oyin_reads r WHERE r.user_id = ?1 AND r.peer_id = u.id), 0)) AS unread
     FROM oyin_likes l1 JOIN oyin_likes l2 ON l2.from_id = l1.to_id AND l2.to_id = l1.from_id AND l2.val = 1
     JOIN oyin_users u ON u.id = l1.to_id AND u.banned = 0
     LEFT JOIN oyin_messages m ON m.id = (SELECT max(id) FROM oyin_messages y WHERE y.a = min(?1, u.id) AND y.b = max(?1, u.id))
     WHERE l1.from_id = ?1 AND l1.val = 1 AND ${NOT_BLOCKED}
     ORDER BY COALESCE(m.created_at, 0) DESC, l1.rowid DESC LIMIT 100`,
    id
  );

const lastText = (u) =>
  ({ game: "🎲 O'yinga taklif", gift: `🎁 ${GIFTS[u.last_text]?.title}` })[u.last_kind] || u.last_text;

const likers = (id) =>
  db.all(
    `SELECT u.* FROM oyin_likes l JOIN oyin_users u ON u.id = l.from_id AND u.banned = 0 AND u.visible = 1
     WHERE l.to_id = ?1 AND l.val = 1 AND ${NOT_BLOCKED}
       AND NOT EXISTS (SELECT 1 FROM oyin_likes m WHERE m.from_id = ?1 AND m.to_id = u.id)
     ORDER BY l.rowid DESC LIMIT 50`,
    id
  );

async function matched(me, id) {
  const row = await db.one(
    `SELECT 1 FROM oyin_likes x JOIN oyin_likes y ON y.from_id = x.to_id AND y.to_id = x.from_id AND y.val = 1
     WHERE x.from_id = ? AND x.to_id = ? AND x.val = 1`,
    me, id
  );
  const u = row && !(await db.blocked(me, id)) && (await db.getUser(id));
  return u && !u.banned ? u : null;
}

// createApi: social - bot bilan bog'liq amallar (qarang: bot.js), push - ochiq ilovalarga signal.
function createApi({ auth, social, push, online }) {
  const notified = new Map();
  const hits = new Map();
  setInterval(() => hits.clear(), 1000).unref();

  events.on('pay', (id, ok) => push(id, { t: 'paid', ok }));
  events.on('gift', (from, to) => {
    push(to, { t: 'dm', from: seal(from) });
    push(from, { t: 'dm', from: seal(to) });
  });

  async function addMessage(me, id, kind, text) {
    const [a, b] = pair(me.id, id);
    const [m] = await db.all(
      'INSERT INTO oyin_messages (a, b, from_id, kind, text, created_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
      a, b, me.id, kind, text, Date.now()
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

  const target = (body) => unseal(body.id) || fail("Bu odam topilmadi.", 404);
  const needMatch = async (me, body) => (await matched(me.id, target(body))) || fail('Bu suhbat endi mavjud emas.', 404);
  const needProfile = (me) => {
    if (!db.isAdult(me) || !me.visible) fail("Avval anketangizni to'ldiring va ko'rinadigan qiling.", 403);
  };

  const sending = new Set(); // cheki yuklanayotganlar

  async function orderOf(me, { gift, id }) {
    if (!db.isAdult(me)) fail('Obuna 18+ uchun. Avval yoshingizni kiriting.', 403);
    if (!gift) return { title: `💎 Obuna: ${subs.DAYS} kun`, price: subs.PRICE, note: 'Cheksiz ❤️ va xabarlar.' };
    if (!Object.hasOwn(GIFTS, gift)) fail("Sovg'ani tanlang.");
    const u = await needMatch(me, { id });
    return {
      title: `${GIFTS[gift].title} - ${u.name} uchun`, price: GIFTS[gift].cost,
      note: "Suhbatda rasm bo'lib chiqadi (haqiqiy buyum emas).", gift, peerId: u.id,
    };
  }
  const needCard = async () => (await social.payCard()) || fail("To'lov hozircha ulanmagan. Keyinroq urinib ko'ring.", 503);

  const methods = {
    ...rewards.methods(fail),
    ...daily.methods(fail),
    ...friends.methods(fail, social),
    async me(me) {
      return {
        ...person(me), age: me.age, want: me.want, goal: me.goal, visible: Boolean(me.visible),
        minor: Boolean(me.age && me.adult_from > Date.now()), complete: db.isAdult(me) && complete(me),
        filters: { min: me.f_min, max: me.f_max, city: Boolean(me.f_city) },
        sub: subs.active(me) ? me.sub_until : null, free: { likes: subs.likesLeft(me), msgs: subs.msgsLeft(me), maxLikes: subs.FREE_LIKES }, price: subs.PRICE, days: subs.DAYS,
        options: { goals: GOALS, interests: INTERESTS, gifts: GIFTS }, gifts: await subs.received(me.id),
        game: games.activeOf(me.id)?.id || null, party: party.activeOf(me.id)?.id || null,
        tables: Object.entries(party.KINDS).map(([kind, { name, icon, sizes }]) => ({ kind, name, icon, sizes })),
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
      if (has('gender')) set.gender = ['m', 'f'].includes(body.gender) ? body.gender : fail('Jinsingizni tanlang.');
      if (has('want')) set.want = ['m', 'f', 'any'].includes(body.want) ? body.want : fail('Kimni qidirayotganingizni tanlang.');
      if (has('city')) set.city = String(body.city).trim().slice(0, 40) || fail('Shahringizni yozing.');
      if (has('about')) set.about = String(body.about).trim().slice(0, 300);
      if (has('goal')) set.goal = Object.hasOwn(GOALS, body.goal) ? body.goal : null;
      if (has('interests')) {
        set.interests = INTERESTS.filter((x) => Array.isArray(body.interests) && body.interests.includes(x)).slice(0, 6).join('|') || null;
      }
      if (has('filters')) {
        const age = (v) => (Number.isInteger(v) && v >= 18 && v <= 99 ? v : null);
        set.f_min = age(body.filters?.min);
        set.f_max = age(body.filters?.max);
        set.f_city = body.filters?.city ? 1 : 0;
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
      await games.refresh(me.id);
      return methods.me(await db.getUser(me.id));
    },

    async photo(me, body) {
      if (!db.isAdult(me)) fail("Avval yoshingizni kiriting (18+).", 403);
      if (!Buffer.isBuffer(body) || body.length < 100 || body.readUIntBE(0, 3) !== 0xffd8ff) fail("Rasmni o'qib bo'lmadi.");
      await db.setUser(me.id, { photo: await social.savePhoto(me.id, body) });
      await games.refresh(me.id);
      return methods.me(await db.getUser(me.id));
    },

    async deck(me) {
      needProfile(me);
      return { people: (await db.profiles(me, 10)).map(person) };
    },

    async swipe(me, body) {
      needProfile(me);
      const id = target(body);
      if (id === me.id) fail("O'zingizni tanlab bo'lmaydi.");
      if (!body.like) {
        await db.run('INSERT OR IGNORE INTO oyin_likes VALUES (?, ?, -1)', me.id, id);
        return {};
      }
      const result = await social.like(me, id);
      if (result === 'limit') return { limit: true };
      if (result === 'match') {
        push(id, { t: 'dm', from: seal(me.id) });
        return { match: person(await db.getUser(id)) };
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
          ...person(u), unread: u.unread, online: online(u.id),
          last: u.last_at && { mine: u.last_from === me.id, at: u.last_at, text: lastText(u) },
        })),
        likers: me.visible ? (await likers(me.id)).map(person) : [],
      };
    },

    async messages(me, body) {
      const u = await needMatch(me, body);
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
      }
      return {
        peer: { ...person(u), online: online(u.id) },
        messages: rows.map((m) => ({ id: m.id, mine: m.from_id === me.id, kind: m.kind, text: m.text, at: m.created_at })),
      };
    },

    async say(me, body) {
      const u = await needMatch(me, body);
      const text = String(body.text || '').trim().slice(0, 1000) || fail('Xabar yozing.');
      if (!(await subs.useMsg(me.id))) fail('obuna', 402);
      const id = await addMessage(me, u.id, 'text', text);
      if (!subs.active(me)) await games.refresh(me.id);
      return { id };
    },

    // To'lov oynasi uchun: nima, qancha, qaysi kartaga. body.gift bo'lmasa - obuna.
    async pay(me, body) {
      const order = await orderOf(me, body);
      if (await subs.pendingOf(me.id)) return { pending: true };
      const card = await needCard();
      return { title: order.title, price: order.price, note: order.note, card };
    },

    async receipt(me, buffer, headers) {
      const order = await orderOf(me, { gift: headers['x-gift'], id: headers['x-peer'] });
      await needCard();
      const pdf = buffer.subarray(0, 5).toString('latin1') === '%PDF-';
      const image = buffer.length > 100 && [0xffd8ff, 0x89504e].includes(buffer.readUIntBE(0, 3));
      if (!pdf && !image) fail('Chekni rasm yoki PDF qilib yuboring.');
      const wait = 'Oldingi chekingiz hali tekshirilmoqda.';
      if (sending.has(me.id)) fail(wait);
      sending.add(me.id); // bazani kutishdan oldin - ikkinchi bosish shu yerda to'xtaydi
      try {
        if (await subs.pendingOf(me.id)) fail(wait);
        const uniqueId = createHash('sha256').update(buffer).digest('hex');
        await social.submitReceipt(me, buffer, { pdf, uniqueId, gift: order.gift, peerId: order.peerId });
      } finally {
        sending.delete(me.id);
      }
      return {};
    },

    // Matchni o'yinga chaqirish - obunasiz ham mumkin.
    async invite(me, body) {
      const u = await needMatch(me, body);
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
      await db.run('INSERT OR REPLACE INTO oyin_likes VALUES (?, ?, -1)', me.id, target(body));
      return {};
    },

    async report(me, body) {
      const id = target(body);
      if (!(await db.getUser(id))) fail('Bu odam topilmadi.', 404);
      const [a, b] = pair(me.id, id);
      const rows = await db.all("SELECT * FROM oyin_messages WHERE a = ? AND b = ? AND kind = 'text' ORDER BY id DESC LIMIT 15", a, b);
      await social.report(me, id, `Ilova\n${rows.reverse().map((m) => `${m.from_id}: ${m.text}`).join('\n').slice(-600)}`);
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
      return { id: table.id };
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
      const n = (hits.get(from.id) || 0) + 1;
      hits.set(from.id, n);
      if (n > 15) fail('Biroz sekinroq.', 429);
      if (!Object.hasOwn(methods, name)) fail('Topilmadi.', 404);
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

module.exports = { createApi, facePhoto, matched, events };
