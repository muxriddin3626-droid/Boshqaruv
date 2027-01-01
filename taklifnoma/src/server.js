require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const db = require('./db');
const bot = require('./bot');
const settings = require('./settings');
const MP3 = require('../public/mp3.js');
const THEMES = require('../public/themes.js');
const Events = require('../public/events.js');
const Cards = require('../public/cards.js');
const Taxta = require('../public/taxta.js');
const Topish = require('../public/topish.js');
const { sendAudio, cached, remember } = require('./audio');
const { str, cleanInvitation, cleanAnswer, cleanPhoto } = require('./validate');

const packed = {};
const PUBLIC = path.join(__dirname, '..', 'public');
const TRUST_PROXY = Number(process.env.TRUST_PROXY ?? (process.env.RENDER ? 1 : 0)) || 0;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream' };
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
};

// Savdo rejimi: narx berilsa, taklifnoma chek yuborilgach ochiladi. Admin keyin pulni tekshirib, tasdiqlaydi yoki bekor qiladi.
// Holatlar: draft (to'lanmagan), pending (chek bor, faol, tekshirilmagan), paid (tasdiqlangan), rejected (bekor qilingan),
// review (bekor qilingandan keyin yangi chek: o'zi ochilmaydi, admin tasdig'i kerak).
const sale = () => settings.get().price > 0;
const configError = () => {
  if (process.env.PRICE && !(Number(process.env.PRICE) > 0)) return "PRICE faqat raqam bo'lishi kerak, masalan 50000";
};
const tugagan = (row) => sale() && !!row.muddat && row.muddat < Date.now(); // o'yinning 15 kuni
const isActive = (row) => !sale() || ((row.status === 'paid' || row.status === 'pending') && !tugagan(row));
const yopiq = (row) => new HttpError(402, tugagan(row) ? "O'yin muddati tugadi. Yuborgan odam uzaytirsa, qolgan joyidan davom etadi" : 'Taklifnoma hali faollashtirilmagan');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Bot yoqilsa, sahifalar Telegram Web ichida ham ochiladi (u saytni iframe'da ko'rsatadi). /admin bundan mustasno.
const pageHeaders = () => (bot.enabled() ? { 'X-Frame-Options': undefined, 'Content-Security-Policy': `${HEADERS['Content-Security-Policy']} https://web.telegram.org` } : {});

function send(res, status, body, headers = {}) {
  const isJson = !Buffer.isBuffer(body) && typeof body !== 'string';
  const h = { ...HEADERS, ...(isJson ? { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } : {}), ...headers };
  for (const k in h) if (h[k] === undefined) delete h[k];
  res.writeHead(status, h);
  res.end(isJson ? JSON.stringify(body) : body);
}

function clientIp(req) {
  const chain = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  return (TRUST_PROXY && chain[chain.length - TRUST_PROXY]) || req.socket.remoteAddress || '';
}

// Bitta IP uchun soatlik cheklov (xotirada). To'yxonada mehmonlar bitta Wi-Fi'da bo'lishi mumkin, shuning uchun keng.
const hits = new Map();
function limit(req, kind, max) {
  const id = `${kind}:${clientIp(req)}`;
  const now = Date.now();
  const h = hits.get(id);
  if (!h || h.until < now) hits.set(id, { n: 1, until: now + 3600_000 });
  else if (++h.n > max) throw new HttpError(429, "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring");
}
const tooMany = (req, kind, max) => {
  const h = hits.get(`${kind}:${clientIp(req)}`);
  return !!h && h.until > Date.now() && h.n >= max;
};
setInterval(() => {
  const now = Date.now();
  for (const [k, h] of hits) if (h.until < now) hits.delete(k);
}, 600_000).unref();

async function readBody(req, max) {
  const parts = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > max) throw new HttpError(413, "Ma'lumot juda katta");
    parts.push(c);
  }
  return Buffer.concat(parts);
}
async function readJson(req, max) {
  const body = await readBody(req, max);
  let v;
  try {
    v = JSON.parse(body.toString('utf8'));
  } catch {}
  if (!v || typeof v !== 'object') throw new HttpError(400, "Ma'lumot noto'g'ri");
  return v;
}

const LATIN = { "o'": 'o', "g'": 'g' };
const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', ъ: '', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
const slugPart = (s) =>
  s.toLowerCase().replace(/[ʻʼ‘’`]/g, "'").replace(/[og]'/g, (m) => LATIN[m]).replace(/[а-яёўқғҳ]/g, (c) => CYR[c] ?? '')
    .normalize('NFD').replace(/[^a-z0-9]+/g, '') || 'toy';

const findInv = async (slug) => {
  const row = await db.get('SELECT slug, key_hash, data, status, muddat, photo IS NOT NULL AS has_photo, photo_type, updated_at, (SELECT updated_at FROM music m WHERE m.slug = invitations.slug) AS music_at FROM invitations WHERE slug = ?', [slug]);
  if (!row) throw new HttpError(404, 'Taklifnoma topilmadi');
  return row;
};
const isCard = (d) => d.kind === 'tabrik';
const musicUrl = (row, d) => {
  if (d.music === 'none') return '';
  if (d.music === 'own' && row.music_at) return `/api/t/${row.slug}/music?v=${row.music_at}`;
  const tune = d.music === 'own' || d.music === 'auto' ? (isCard(d) ? Cards.CARDS : THEMES)[d.theme].music : d.music;
  return `/music/${tune}.mp3`;
};
const view = (row) => {
  const d = JSON.parse(row.data);
  return { ...d, slug: row.slug, active: isActive(row), tugagan: tugagan(row), hasMusic: !!row.music_at, musicUrl: musicUrl(row, d), photo: row.has_photo ? `/api/t/${row.slug}/photo?v=${row.updated_at}` : '', photoCut: !!row.has_photo && row.photo_type !== 'image/jpeg' };
};
const owner = async (req, slug) => {
  const row = await findInv(slug);
  const key = String(req.headers['x-edit-key'] || '');
  if (same(sha(key), row.key_hash) || bot.isEditKey(slug, key)) return row; // ikkinchisi: bot yuborgan havola
  throw new HttpError(403, "Tahrirlash kaliti noto'g'ri");
};

const decode = (s) => { // sarlavhada faqat ASCII yuriladi, shuning uchun sahifa parolni kodlab yuboradi
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const admin = (req) => {
  const secret = (process.env.ADMIN_SECRET || '').trim(); // nusxalashda qo'shilib qolgan bo'sh joy xalaqit bermasin
  if (secret.length < 12) throw new HttpError(403, "Admin paroli hali qo'yilmagan: Render'da ADMIN_SECRET ga kamida 12 belgili parol yozing");
  if (same(decode(String(req.headers['x-admin-secret'] || '')).trim(), secret)) return;
  limit(req, 'admin', 10); // faqat xato urinishlar sanaladi
  throw new HttpError(403, "Admin paroli noto'g'ri");
};
// Holat o'zgarsa, mijozga Telegramda aytiladi. fresh: faqat chek tekshirilmagan bo'lsa (ikki marta bosilgan tugma)
async function setStatus(slug, status, fresh) {
  const now = Date.now(), d = JSON.parse((await findInv(slug)).data);
  // O'yin muddati chek yuborilganda boshlangan bo'lsa, o'zgarmaydi; yopiq turgan bo'lsa, shu paytdan boshlanadi
  const yangi = status === 'paid' && settings.muddatli(d) ? now + settings.MUDDAT * 864e5 : null;
  const { rowsAffected } = await db.run(`UPDATE invitations SET status = ?, paid_at = ?, muddat = CASE WHEN ? IS NULL OR (status = 'pending' AND muddat > ?) THEN muddat ELSE ? END
    WHERE slug = ? AND (status <> ? OR (? = 'paid' AND muddat < ?)) AND (? = 0 OR status IN ('pending', 'review'))`, [status, status === 'paid' ? now : null, yangi, now, yangi, slug, status, status, now, fresh ? 1 : 0]);
  if (!rowsAffected) return false;
  later(bot.statusChanged(slug, d, status));
  return true;
}
const later = (job) => void job.catch((e) => console.error(e.message)); // Telegram sekin bo'lsa ham sayt kutmaydi

// Kirganlar hisobi. Kun Toshkent vaqti bilan
const kun = (t) => new Date(t + 5 * 3600e3).toISOString().slice(0, 10);
async function kirish(req) {
  limit(req, 'kirish', 3000); // mobil internetda ko'p odam bitta IP'da bo'ladi
  const { id, page } = await readJson(req, 500);
  const [, tur, nom] = /^([dmt]):([\w-]{1,120})$/.exec(page) || [];
  if (!/^[a-z0-9]{16}$/.test(id) || !(['/', '/yangi', '/tabrik'].includes(page) || (tur === 'd' && Object.hasOwn(THEMES, nom)) || (tur === 'm' && Object.hasOwn(Cards.CARDS, nom)) || tur === 't')) throw new HttpError(400, "Ma'lumot noto'g'ri");
  if (tur === 't' && !isActive(await findInv(nom))) return;
  const now = Date.now();
  await db.run('INSERT INTO visits (day, page, who, n, at) VALUES (?, ?, ?, 1, ?) ON CONFLICT (day, page, who) DO UPDATE SET n = n + 1, at = excluded.at', [kun(now), page, id, now]);
}
// 2026-12-31 kechasi sinov brauzerlari ham sanalib qolgan: o'sha daqiqalarda namuna ochganlar hisobga olinmaydi (yozuvlar o'chirilmagan)
const SINOV = `who NOT IN (SELECT who FROM visits WHERE page GLOB '[dm]:*' AND (at BETWEEN 1798738325000 AND 1798738402000 OR at BETWEEN 1798740981000 AND 1798741061000 OR at BETWEEN 1798741187000 AND 1798741239000 OR at BETWEEN 1798743816000 AND 1798743893000 OR at BETWEEN 1798747750000 AND 1798747830000 OR at BETWEEN 1798749565000 AND 1798749611000 OR at BETWEEN 1798752999000 AND 1798753146000))`;
async function kirganlar() {
  const now = Date.now(), bugun = kun(now), oldin = (n) => kun(now - n * 864e5);
  const SAYT = `page NOT LIKE 't:%' AND ${SINOV}`; // taklifnoma ochgan mehmonlar alohida sanaladi
  const [s, kunlar, dizayn, mehmon, yol, buyurtma] = await Promise.all([
    db.get(`SELECT COUNT(DISTINCT CASE WHEN at > ? THEN who END) AS hozir, COUNT(DISTINCT CASE WHEN day = ? THEN who END) AS bugun, COUNT(DISTINCT CASE WHEN day = ? THEN who END) AS kecha,
      COUNT(DISTINCT CASE WHEN day >= ? THEN who END) AS hafta, COUNT(DISTINCT CASE WHEN day >= ? THEN who END) AS oy, COUNT(DISTINCT who) AS jami, MIN(day) AS boshi FROM visits WHERE ${SAYT}`, [now - 5 * 60e3, bugun, oldin(1), oldin(6), oldin(29)]),
    db.all(`SELECT day, COUNT(DISTINCT who) AS n FROM visits WHERE ${SAYT} AND day >= ? GROUP BY day`, [oldin(13)]),
    db.all("SELECT page, COUNT(DISTINCT who) AS n FROM visits WHERE page GLOB '[dm]:*' AND " + SINOV + " AND day >= ? GROUP BY page ORDER BY n DESC, page LIMIT 10", [oldin(29)]),
    db.get("SELECT COUNT(DISTINCT who) AS n FROM visits WHERE page LIKE 't:%'"),
    db.get(`SELECT COUNT(DISTINCT who) AS kirdi, COUNT(DISTINCT CASE WHEN page GLOB '[dm]:*' THEN who END) AS namuna, COUNT(DISTINCT CASE WHEN page IN ('/yangi', '/tabrik') THEN who END) AS yaratish FROM visits WHERE ${SAYT}`),
    db.get('SELECT COUNT(*) AS yaratdi, COUNT(receipt) AS chek FROM invitations WHERE created_at >= (SELECT MIN(at) FROM visits)'),
  ]);
  return {
    ...s, mehmon: mehmon.n, yol: { ...yol, ...buyurtma },
    kunlar: Array.from({ length: 14 }, (_, i) => ({ kun: oldin(13 - i), n: kunlar.find((r) => r.day === oldin(13 - i))?.n || 0 })),
    dizayn: dizayn.map((r) => ({ nom: (r.page[0] === 'd' ? THEMES : Cards.CARDS)[r.page.slice(2)]?.name || r.page.slice(2), n: r.n })),
  };
}

// Saytda faqat haqiqiy mijoz yozgan va admin tasdiqlagan fikrlar chiqadi
const FIKR = 'SELECT f.slug, f.name, f.text, f.baho, f.holat, f.created_at AS at, i.data, i.status FROM fikrlar f JOIN invitations i ON i.slug = f.slug';
const tadbir = (data) => {
  const d = JSON.parse(data);
  return isCard(d) ? 'Sevgi va tabriklar' : Events.of(d).name;
};
async function adminApi(req, res, [, slug, sub]) {
  if (tooMany(req, 'admin', 10)) throw new HttpError(429, "Juda ko'p urinish. Bir soatdan keyin qayta urinib ko'ring");
  admin(req);
  if (slug === 'settings') {
    if (req.method === 'POST') {
      const before = settings.get();
      const { error } = await settings.save(await readJson(req, 2000));
      if (error) throw new HttpError(400, error);
      if (settings.get().card !== before.card) later(bot.cardChanged(settings.get()));
    }
    return send(res, 200, { ...settings.get(), temporary: settings.temporary() });
  }
  if (slug === 'fikrlar') return send(res, 200, (await db.all(`${FIKR} ORDER BY f.holat = 'new' DESC, f.created_at DESC LIMIT 200`)).map(({ data, ...f }) => ({ ...f, tadbir: tadbir(data) })));
  if (sub === 'fikr' && req.method === 'POST') {
    const { holat, at } = await readJson(req, 1000);
    if (!['ok', 'no'].includes(holat)) throw new HttpError(400, "Holat noto'g'ri");
    const { rowsAffected } = await db.run('UPDATE fikrlar SET holat = ? WHERE slug = ? AND created_at = ?', [holat, slug, Number(at) || 0]);
    if (!rowsAffected) throw new HttpError(409, "Mijoz fikrini o'zgartirgan. Sahifani yangilab, qayta o'qing");
    return send(res, 200, { ok: true });
  }
  if (slug === 'kirganlar') return send(res, 200, await kirganlar());
  if (!slug && req.method === 'GET') {
    const rows = await db.all(`SELECT slug, data, status, muddat, contact, receipt IS NOT NULL AS has_receipt, created_at, paid_at, (SELECT COUNT(DISTINCT who) FROM visits WHERE page = 't:' || invitations.slug) AS korgan
      FROM invitations ORDER BY status IN ('pending', 'review') DESC, created_at DESC LIMIT 500`);
    return send(res, 200, rows.map((r) => {
      const d = JSON.parse(r.data);
      return { slug: r.slug, names: isCard(d) ? `💌 ${d.groom}` : Events.names(d), date: d.date, theme: isCard(d) ? `${Cards.CARDS[d.theme].name}, ${settings.priceOf(d)} so'm` : d.theme, status: r.status, muddat: sale() ? r.muddat : null, contact: r.contact, receipt: !!r.has_receipt, korgan: r.korgan, created: r.created_at, paid: r.paid_at };
    }));
  }
  if (sub === 'receipt' && req.method === 'GET') {
    const r = await db.get('SELECT receipt, receipt_type FROM invitations WHERE slug = ?', [slug]);
    if (!r || !r.receipt) throw new HttpError(404, "Chek yo'q");
    return send(res, 200, Buffer.from(r.receipt), { 'Content-Type': r.receipt_type, 'Cache-Control': 'no-store' });
  }
  if (sub === 'status' && req.method === 'POST') {
    const { status } = await readJson(req, 1000);
    if (!['paid', 'rejected'].includes(status)) throw new HttpError(400, "Holat noto'g'ri");
    await findInv(slug);
    await setStatus(slug, status);
    return send(res, 200, { ok: true });
  }
  throw new HttpError(404, 'Topilmadi');
}

// Ikki kishilik o'yinlar, uzoqdan. Tomonlar: 0 yuborgan (kaliti bor), 1 oluvchi. Toq partiyada oluvchi oq, keyingisida almashadi
const tirik = new Map(); // kim hozir sahifada: faqat xotirada
setInterval(() => { for (const [k, v] of tirik) if (Math.max(...v.at) < Date.now() - 600_000) tirik.delete(k); }, 600_000).unref();
async function taxta(req, slug) {
  const inv = await findInv(slug);
  const d = JSON.parse(inv.data);
  if (!isCard(d) || Cards.CARDS[d.theme].tur !== 'taxta') throw new HttpError(404, 'Topilmadi');
  if (!isActive(inv)) throw yopiq(inv);
  const siz = req.headers['x-edit-key'] ? (await owner(req, slug), 0) : 1;
  limit(req, 'oyin', 15000); // ikkovi bitta uy internetida bo'lishi mumkin
  const now = Date.now(), tur = d.theme, ol = async () => {
    const g = await db.get('SELECT partiya, yurish, n, taslim FROM oyinlar WHERE slug = ? AND tur = ?', [slug, tur]);
    return g ? { ...g, y: JSON.parse(g.yurish) } : { partiya: 1, y: [], n: 0, taslim: null };
  };
  let g = await ol();
  let t = tirik.get(slug);
  if (!t) tirik.set(slug, (t = { at: [0, 0] }));
  const q = new URL(req.url, 'http://x').searchParams;
  if (!q.has('kuzat')) t.at[siz] = now;
  const oq = () => g.partiya % 2;
  const xabar = (s) => db.run("INSERT INTO rsvps (slug, name, phone, attend, prefs, created_at, guests) SELECT ?, ?, '', 0, ?, ?, 0 WHERE (SELECT COUNT(*) FROM rsvps WHERE slug = ?) < 30", [slug, d.groom, JSON.stringify([s]), now, slug]);
  const NOM = Topish.NOM[tur] || { shashka: 'Shashka', shaxmat: 'Shaxmat' }[tur], ism = (k) => (k ? d.groom : d.from || 'Siz');
  const yangiOyin = Object.hasOwn(Topish.OYIN, tur);
  let yaqin = 0;
  // Yozuvlarni saqlaydi. Ikki so'rov birga kelsa, faqat bittasi yoziladi
  const saqla = async (z, taslim = null, partiya = g.partiya) => (await db.run(`INSERT INTO oyinlar (slug, tur, partiya, yurish, n, taslim, at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (slug) DO UPDATE SET tur = excluded.tur, partiya = excluded.partiya, yurish = excluded.yurish, n = excluded.n, taslim = excluded.taslim, at = excluded.at
    WHERE oyinlar.tur <> excluded.tur OR (oyinlar.partiya = ? AND oyinlar.n = ? AND oyinlar.taslim IS NULL) OR (oyinlar.partiya = ? AND excluded.partiya > oyinlar.partiya)`,
  [slug, tur, partiya, JSON.stringify(z), z.length, taslim, now, g.partiya, g.n, g.partiya])).rowsAffected > 0;
  const natija = (h) => xabar(`🎮 ${NOM}: ${h.g === null ? 'durang' : tur === 'rasm' ? (h.taslim ? 'bu safar topilmadi' : `${ism(1 - oq())} rasmni topdi`) : `${ism(h.g ? 1 - oq() : oq())} yutdi`}`);
  if (req.method === 'POST') {
    const b = await readJson(req, yangiOyin ? 60_000 : 3000);
    if (b.xat !== undefined) {
      const xat = typeof b.xat === 'string' ? b.xat.trim().slice(0, 300) : '';
      if (!xat) throw new HttpError(400, 'Xabar yozing');
      limit(req, 'xat', 300);
      await db.run('INSERT INTO yozishma (slug, kim, matn, at) VALUES (?, ?, ?, ?)', [slug, siz, xat, now]);
      // Rasm topuvchining xabari taxmin ham bo'ladi
      for (let i = 0; i < 5 && tur === 'rasm' && !Topish.tugadi(tur, g) && g.n > 1 && siz !== oq(); i++) {
        yaqin = Topish.yaqinlik(xat, g.y[0].s);
        if (yaqin < 2) break;
        const z = Topish.OYIN.rasm.topildi(g.y), yozildi = await saqla(z);
        if (yozildi) await natija({ g: 1 });
        g = await ol();
        if (yozildi) break;
      }
      await db.run('DELETE FROM yozishma WHERE slug = ? AND id <= (SELECT id FROM yozishma WHERE slug = ? ORDER BY id DESC LIMIT 1 OFFSET 300)', [slug, slug]);
    } else if (yangiOyin) {
      for (let i = 0; ; i++) {
        const z = Topish.amal(tur, g, b, siz);
        if (z === 'navbat') throw new HttpError(409, "O'yin yangilandi");
        if (typeof z === 'string') throw new HttpError(b.yangi || b.taslim ? 409 : 400, z);
        if (await saqla(z.y, z.taslim, z.partiya)) {
          const h = Topish.tugadi(tur, z), birinchi = !g.n && z.partiya === 1;
          if (h) await natija(h);
          else if (birinchi && z.y.length) await xabar(`🎮 ${NOM}: ${ism(siz)} boshladi${siz ? ', navbat sizda' : ''}`);
          break;
        }
        // Chizayotganda boshqa yozuv ham tushib qolishi mumkin: yangi holatda qayta urinadi
        if (i > 4) throw new HttpError(409, "O'yin yangilandi");
        g = await ol();
      }
      g = await ol();
    } else {
      const eski = new HttpError(409, "O'yin yangilandi, qayta yuring");
      if (b.partiya !== g.partiya) throw eski;
      const hol = Taxta.tikla(tur, g.y);
      const O = Taxta.OYIN[tur], tugagan = g.taslim !== null || !!O.holat(hol.s);
      if (b.yangi) {
        if (!tugagan) throw new HttpError(409, "O'yin hali tugamagan");
        await db.run("UPDATE oyinlar SET partiya = partiya + 1, yurish = '[]', n = 0, taslim = NULL, at = ? WHERE slug = ? AND partiya = ?", [now, slug, g.partiya]);
      } else if (tugagan) throw new HttpError(409, "O'yin tugagan");
      else if (b.taslim) {
        if (!g.n) throw new HttpError(409, "O'yin hali boshlanmagan");
        const { rowsAffected } = await db.run('UPDATE oyinlar SET taslim = ?, at = ? WHERE slug = ? AND partiya = ? AND taslim IS NULL', [siz, now, slug, g.partiya]);
        if (rowsAffected) await xabar(`🎮 ${NOM}: ${ism(1 - siz)} yutdi`);
      } else {
        const navbat = hol.s.n ? 1 - oq() : oq();
        if (b.n !== g.n || navbat !== siz) throw eski;
        const m = O.yurishlar(hol.s).find((x) => Taxta.yozuv(x) === b.y);
        if (!m) throw new HttpError(400, "Bunday yurib bo'lmaydi");
        const y = JSON.stringify([...g.y, b.y]);
        // Ikki so'rov birga kelsa, faqat bittasi yoziladi
        const { rowsAffected } = await db.run(`INSERT INTO oyinlar (slug, tur, partiya, yurish, n, taslim, at) VALUES (?, ?, ?, ?, ?, NULL, ?)
          ON CONFLICT (slug) DO UPDATE SET tur = excluded.tur, partiya = excluded.partiya, yurish = excluded.yurish, n = excluded.n, taslim = NULL, at = excluded.at
          WHERE oyinlar.tur <> excluded.tur OR (oyinlar.partiya = excluded.partiya AND oyinlar.n = excluded.n - 1 AND oyinlar.taslim IS NULL)`, [slug, tur, g.partiya, y, g.n + 1, now]);
        if (!rowsAffected) throw eski;
        const h = O.holat(O.qil(hol.s, m));
        if (h) await xabar(`🎮 ${NOM}: ${h.g === null ? 'durang' : `${ism(h.g ? 1 - oq() : oq())} yutdi`}`);
        else if (!g.n && g.partiya === 1) await xabar(`🎮 ${NOM}: ${d.groom} birinchi yurdi, navbat sizda`);
      }
      g = await ol();
    }
  }
  // Yangi xabarlar: x - brauzerdagi oxirgisining raqami
  const xatlar = (await db.all('SELECT id, kim, matn, at FROM yozishma WHERE slug = ? AND id > ? ORDER BY id DESC LIMIT 100', [slug, Number(q.get('x')) || 0])).reverse().map((r) => [r.id, r.kim, r.matn, r.at]);
  const bor = now - t.at[1 - siz] < 12_000;
  if (yangiOyin) return { ...Topish.korsat(tur, g, siz, Number(q.get('n')) || 0, Number(q.get('p')) || 0), bor, xatlar, yaqin };
  const hol = Taxta.tikla(tur, g.y).s, tugadi = !!Taxta.OYIN[tur].holat(hol);
  return { navbat: tugadi || g.taslim !== null ? null : hol.n ? 1 - oq() : oq(), partiya: g.partiya, oq: oq(), siz, y: g.y, taslim: g.taslim, tugadi, bor, xatlar };
}

async function savePhoto(slug, photo) {
  if (photo === undefined) return;
  if (photo === null) return db.run('UPDATE invitations SET photo = NULL, photo_type = NULL WHERE slug = ?', [slug]);
  await db.run('UPDATE invitations SET photo = ?, photo_type = ? WHERE slug = ?', [photo.buf, photo.type, slug]);
}
const parseBody = (b) => {
  const { data, error } = cleanInvitation(b);
  if (error) throw new HttpError(400, error);
  let photo; // undefined: o'zgarmaydi, null: o'chiriladi
  if (b.photo === null) photo = null;
  else if (b.photo !== undefined) {
    photo = cleanPhoto(b.photo);
    if (!photo) throw new HttpError(400, "Surat o'qilmadi yoki juda katta");
  }
  return { data, photo };
};

async function api(req, res, parts) {
  const M = req.method;
  if (parts[0] === 'config' && M === 'GET') return send(res, 200, { password: !!process.env.CREATE_PASSWORD, price: settings.get().price, cardPrice: settings.get().price ? settings.get().cardPrice : 0, oyinPrice: settings.get().oyinPrice, oyinKun: settings.MUDDAT, contact: settings.get().contact });
  if (parts[0] === 'bot' && M === 'POST') {
    if (!bot.isWebhook(req.headers['x-telegram-bot-api-secret-token'])) throw new HttpError(403, "Ruxsat yo'q");
    await bot.update(await readJson(req, 1_000_000), setStatus);
    return send(res, 200, { ok: true });
  }
  if (parts[0] === 'kirish' && M === 'POST') {
    await kirish(req);
    return send(res, 200, { ok: true });
  }
  if (parts[0] === 'fikrlar' && M === 'GET') return send(res, 200, (await db.all(`${FIKR} WHERE f.holat = 'ok' AND i.status = 'paid' ORDER BY f.created_at DESC LIMIT 20`)).map((f) => ({ name: f.name, text: f.text, baho: f.baho, tadbir: tadbir(f.data) })));
  if (parts[0] === 'admin') return adminApi(req, res, parts);
  if (parts[0] !== 't') throw new HttpError(404, 'Topilmadi');
  const [, slug, sub, id] = parts;

  if (!slug && M === 'POST') {
    limit(req, 'create', 20);
    const b = await readJson(req, 2_500_000);
    if (process.env.CREATE_PASSWORD && !same(String(b.password || ''), process.env.CREATE_PASSWORD)) throw new HttpError(403, "Parol noto'g'ri");
    const { data, photo } = parseBody(b);
    const s = `${slugPart(data.groom)}-${isCard(data) ? 'maktub' : data.bride ? slugPart(data.bride) : Events.id(data.theme)}-${crypto.randomBytes(3).toString('hex')}`;
    const key = crypto.randomBytes(18).toString('base64url');
    const now = Date.now();
    await db.run('INSERT INTO invitations (slug, key_hash, data, updated_at, created_at) VALUES (?, ?, ?, ?, ?)', [s, sha(key), JSON.stringify(data), now, now]);
    await savePhoto(s, photo);
    return send(res, 201, { slug: s, key });
  }
  if (!slug) throw new HttpError(405, "Bu amal yo'q");

  if (!sub && M === 'GET') {
    const row = await findInv(slug);
    if (!isActive(row)) { // to'lanmaganini faqat egasi ko'radi
      if (!req.headers['x-edit-key']) throw yopiq(row);
      await owner(req, slug);
    }
    return send(res, 200, view(row));
  }
  if (!sub && M === 'PUT') {
    const row = await owner(req, slug);
    const { data, photo } = parseBody(await readJson(req, 2_500_000));
    if (isCard(data) !== isCard(JSON.parse(row.data))) throw new HttpError(400, "Turini o'zgartirib bo'lmaydi"); // narxi boshqa
    // To'langanidan keyin muddatli o'yin va bir martalik maktub bir-biriga almashmaydi
    if (sale() && row.status !== 'draft' && settings.muddatli(data) !== settings.muddatli(JSON.parse(row.data))) throw new HttpError(400, "Bu o'yinning narxi boshqa. Buning uchun yangisini yarating");
    await db.run('UPDATE invitations SET data = ?, updated_at = ? WHERE slug = ?', [JSON.stringify(data), Date.now(), slug]);
    await savePhoto(slug, photo);
    return send(res, 200, view(await findInv(slug)));
  }
  // To'lov ma'lumoti va chek: faqat taklifnoma egasi
  if (sub === 'order' && M === 'GET') {
    const row = await owner(req, slug);
    return send(res, 200, { ...settings.get(), price: sale() ? settings.priceOf(JSON.parse(row.data)) : 0, status: sale() ? row.status : 'paid', active: isActive(row), muddat: sale() ? row.muddat : null, tugagan: tugagan(row), kun: settings.muddatli(JSON.parse(row.data)) ? settings.MUDDAT : 0, bot: await bot.connectUrl(slug) });
  }
  if (sub === 'order' && M === 'POST') {
    const row = await owner(req, slug);
    if (!sale() || (row.status === 'paid' && !tugagan(row))) throw new HttpError(409, "Bu taklifnoma allaqachon faol");
    if (!settings.get().card) throw new HttpError(409, "To'lov kartasi hali qo'yilmagan. Birozdan keyin urinib ko'ring");
    limit(req, 'order', 20);
    const b = await readJson(req, 2_500_000);
    const contact = str(b.contact, 60);
    const receipt = cleanPhoto(b.receipt);
    if (!contact) throw new HttpError(400, 'Telefon yoki Telegram manzilingizni yozing');
    if (!receipt) throw new HttpError(400, 'Chek suratini tanlang');
    if (await db.get('SELECT 1 AS x FROM invitations WHERE receipt = ? AND (slug <> ? OR ?)', [receipt.buf, slug, tugagan(row) ? 1 : 0])) throw new HttpError(409, "Bu chek boshqa taklifnoma uchun ishlatilgan. Yangi to'lov chekini yuklang");
    // Muddati tugagan o'yin: oldingi to'lovi tasdiqlangan mijozga darrov ochiladi, tasdiqlanmaganiniki avval ko'riladi
    const keyin = tugagan(row) ? (row.status === 'paid' ? 'pending' : 'review') : ['rejected', 'review'].includes(row.status) ? 'review' : 'pending';
    const muddat = keyin === 'pending' && settings.muddatli(JSON.parse(row.data)) && (row.status !== 'pending') ? Date.now() + settings.MUDDAT * 864e5 : row.muddat;
    await db.run('UPDATE invitations SET status = ?, muddat = ?, contact = ?, receipt = ?, receipt_type = ? WHERE slug = ? AND status = ? AND muddat IS ?', [keyin, muddat, contact, receipt.buf, receipt.type, slug, row.status, row.muddat]);
    const now = await findInv(slug);
    later(bot.orderSent(slug));
    if (row.status !== 'pending' && now.status === 'pending') later(bot.statusChanged(slug, JSON.parse(now.data), 'pending'));
    return send(res, 200, { status: now.status, active: isActive(now) });
  }
  if (sub === 'fikr' && M === 'GET') {
    const row = await owner(req, slug);
    return send(res, 200, { mumkin: row.status === 'paid', fikr: (await db.get('SELECT name, text, baho, holat FROM fikrlar WHERE slug = ?', [slug])) || null });
  }
  if (sub === 'fikr' && M === 'POST') {
    const row = await owner(req, slug);
    if (row.status !== 'paid') throw new HttpError(402, "Fikrni to'lov tasdiqlangach yozish mumkin");
    limit(req, 'fikr', 20);
    const b = await readJson(req, 10_000);
    const [name, text, baho] = [str(b.name, 40), str(b.text, 400), Number(b.baho)];
    if (!name || !text) throw new HttpError(400, 'Ismingiz va fikringizni yozing');
    if (![1, 2, 3, 4, 5].includes(baho)) throw new HttpError(400, 'Yulduzchani tanlang');
    await db.run("INSERT INTO fikrlar (slug, name, text, baho, holat, created_at) VALUES (?, ?, ?, ?, 'new', ?) ON CONFLICT (slug) DO UPDATE SET name = excluded.name, text = excluded.text, baho = excluded.baho, holat = 'new', created_at = excluded.created_at", [slug, name, text, baho, Date.now()]);
    return send(res, 201, { ok: true });
  }
  if (sub === 'music' && M === 'PUT') {
    await owner(req, slug);
    if (req.headers['x-music-rights'] !== '1') throw new HttpError(400, "Qo'shiqdan foydalanish huquqini tasdiqlang");
    limit(req, 'music', 30);
    const buf = await readBody(req, MP3.MAX_BYTES);
    const list = MP3.frames(buf);
    if (!list || MP3.length(list) > MP3.MAX_SEC + 1) throw new HttpError(400, "Qo'shiq mp3 bo'lishi va 90 soniyadan oshmasligi kerak");
    const last = list[list.length - 1];
    const clean = buf.subarray(list[0].at, last.at + last.size); // faqat ovoz kadrlari saqlanadi
    const now = Date.now();
    await db.run('INSERT INTO music (slug, data, rights_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (slug) DO UPDATE SET data = excluded.data, rights_at = excluded.rights_at, updated_at = excluded.updated_at', [slug, clean, now, now]);
    return send(res, 200, { ok: true });
  }
  if (sub === 'music' && (M === 'GET' || M === 'HEAD')) {
    const k = `${slug}?${new URL(req.url, 'http://x').searchParams.get('v')}`;
    let buf = cached(k);
    if (!buf) {
      const r = await db.get('SELECT data, updated_at FROM music WHERE slug = ?', [slug]);
      if (!r) throw new HttpError(404, "Musiqa yo'q");
      buf = Buffer.from(r.data);
      if (k === `${slug}?${r.updated_at}`) remember(k, buf);
    }
    return sendAudio(req, res, buf, { ...HEADERS, 'Cache-Control': 'public, max-age=31536000, immutable' });
  }
  if (sub === 'photo' && M === 'GET') {
    const r = await db.get('SELECT photo, photo_type FROM invitations WHERE slug = ?', [slug]);
    if (!r || !r.photo) throw new HttpError(404, "Surat yo'q");
    return send(res, 200, Buffer.from(r.photo), { 'Content-Type': r.photo_type, 'Cache-Control': 'public, max-age=31536000, immutable' });
  }
  if (sub === 'oyin' && (M === 'GET' || M === 'POST')) return send(res, 200, await taxta(req, slug));
  // «Sevgi va tabriklar»: oluvchi ochgani (faqat birinchisi yoziladi) va javobi
  if ((sub === 'ochildi' || sub === 'javob') && M === 'POST') {
    const row = await findInv(slug);
    const d = JSON.parse(row.data);
    if (!isCard(d)) throw new HttpError(404, 'Topilmadi');
    if (!isActive(row)) throw new HttpError(402, 'Sahifa hali faollashtirilmagan');
    limit(req, 'rsvp', 200);
    const a = sub === 'ochildi' ? { yes: false, list: [] } : cleanAnswer(d, await readJson(req, 10_000));
    if (!a) throw new HttpError(400, 'Javobni tanlang yoki yozing');
    const [cond, args] = sub === 'ochildi' ? ["NOT EXISTS (SELECT 1 FROM rsvps WHERE slug = ? AND prefs = '[]')", [slug]] : ['(SELECT COUNT(*) FROM rsvps WHERE slug = ?) < 30', [slug]];
    const { rowsAffected } = await db.run(`INSERT INTO rsvps (slug, name, phone, attend, prefs, created_at, guests) SELECT ?, ?, '', ?, ?, ?, 0 WHERE ${cond}`, [slug, d.groom, a.yes ? 1 : 0, JSON.stringify(a.list), Date.now(), ...args]);
    if (rowsAffected) later(bot.cardNews(slug, d, a.list));
    return send(res, 201, { ok: true });
  }
  if (sub === 'rsvp' && M === 'POST') {
    const row = await findInv(slug);
    if (!isActive(row)) throw new HttpError(402, 'Taklifnoma hali faollashtirilmagan');
    const inv = JSON.parse(row.data);
    limit(req, 'rsvp', 200);
    const b = await readJson(req, 10_000);
    const name = str(b.name, 80);
    if (!name) throw new HttpError(400, 'Ismingizni yozing');
    if (typeof b.attend !== 'boolean') throw new HttpError(400, 'Kelish-kelmasligingizni belgilang');
    const prefs = Array.isArray(b.prefs) ? inv.prefs.filter((p) => b.prefs.includes(p)) : [];
    const guests = b.attend ? Math.max(1, Math.min(5, Math.floor(Number(b.guests)) || 1)) : 0;
    const phone = str(b.phone, 25);
    await db.run('INSERT INTO rsvps (slug, name, phone, attend, prefs, created_at, guests) VALUES (?, ?, ?, ?, ?, ?, ?)', [slug, name, phone, b.attend ? 1 : 0, JSON.stringify(prefs), Date.now(), guests]);
    later(bot.guestAnswered(slug, inv, { name, phone, attend: b.attend, guests, prefs }));
    return send(res, 201, { ok: true });
  }
  if (sub === 'rsvp' && M === 'GET') {
    await owner(req, slug);
    const rows = await db.all('SELECT id, name, phone, attend, prefs, created_at, guests FROM rsvps WHERE slug = ? ORDER BY id DESC', [slug]);
    return send(res, 200, rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone, attend: !!r.attend, guests: r.guests, prefs: JSON.parse(r.prefs), at: r.created_at })));
  }
  if (sub === 'wishes' && !id && M === 'GET') return send(res, 200, await db.all('SELECT id, name, text FROM wishes WHERE slug = ? ORDER BY id DESC LIMIT 300', [slug]));
  if (sub === 'wishes' && !id && M === 'POST') {
    if (!isActive(await findInv(slug))) throw new HttpError(402, 'Taklifnoma hali faollashtirilmagan');
    limit(req, 'wish', 100);
    const b = await readJson(req, 10_000);
    const name = str(b.name, 60);
    const text = str(b.text, 600);
    if (!name || !text) throw new HttpError(400, 'Ismingiz va tilagingizni yozing');
    await db.run('INSERT INTO wishes (slug, name, text, created_at) VALUES (?, ?, ?, ?)', [slug, name, text, Date.now()]);
    return send(res, 201, { ok: true });
  }
  if ((sub === 'wishes' || sub === 'rsvp') && id && M === 'DELETE') {
    await owner(req, slug);
    await db.run(`DELETE FROM ${sub === 'wishes' ? 'wishes' : 'rsvps'} WHERE slug = ? AND id = ?`, [slug, Number(id) || 0]);
    return send(res, 200, { ok: true });
  }
  throw new HttpError(404, 'Topilmadi');
}

async function invitePage(req, res, slug) {
  let title = 'Taklifnoma';
  let desc = 'Sizga taklifnoma keldi.';
  let status = 200;
  let page = 'invite.html';
  if (slug !== 'namuna') {
    try {
      const d = view(await findInv(slug));
      if (isCard(d)) {
        page = 'tabrik.html';
        title = Cards.CARDS[d.theme].tur === 'taxta' ? `${d.groom}, kel, o'ynaymiz! ${Cards.CARDS[d.theme].name}` : Cards.CARDS[d.theme].tur === 'oyin' ? `${d.groom}, senga o'yin bor 🎮` : `${d.groom}, sizga maktub bor 💌`;
        desc = "Ochish uchun bosing";
      } else {
        title = `${Events.names(d)} — ${Events.of(d).og}`;
        desc = Events.of(d).sizni;
      }
    } catch (e) {
      if (e.status !== 404) throw e;
      status = 404;
    }
  }
  const html = fs.readFileSync(path.join(PUBLIC, page), 'utf8').replaceAll('{{title}}', () => esc(title)).replaceAll('{{desc}}', () => esc(desc));
  send(res, status, html, { ...pageHeaders(), 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache' });
}

const server = http.createServer(async (req, res) => {
  try {
    let p;
    try {
      p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      throw new HttpError(400, "Manzil noto'g'ri");
    }
    if (p.startsWith('/api/')) return await api(req, res, p.slice(5).split('/').filter(Boolean));
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, "Bu amal yo'q");
    const inv = /^\/t\/([a-z0-9-]+)\/?$/.exec(p);
    if (inv) return await invitePage(req, res, inv[1]);
    const file = path.join(PUBLIC, { '/': 'index.html', '/yangi': 'create.html', '/admin': 'admin.html', '/tabrik': 'tabrik-yarat.html', '/tabrik/namuna': 'tabrik.html' }[p] || p);
    const type = TYPES[path.extname(file)];
    if (!file.startsWith(PUBLIC + path.sep) || !type || p === '/invite.html' || p === '/tabrik.html' || !fs.existsSync(file)) throw new HttpError(404, 'Sahifa topilmadi');
    if (/^(audio|video)/.test(type)) return sendAudio(req, res, fs.readFileSync(file), { ...HEADERS, 'Content-Type': type, 'Cache-Control': 'public, max-age=604800' });
    if (p.startsWith('/ai/')) { // katta fayllar: siqilgani xotirada turadi, brauzer bir hafta saqlaydi
      const h = { 'Content-Type': type, 'Cache-Control': 'public, max-age=604800', Vary: 'Accept-Encoding' };
      if (!/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return send(res, 200, fs.readFileSync(file), h);
      packed[file] ||= new Promise((ok, no) => zlib.gzip(fs.readFileSync(file), (e, b) => (e ? no(e) : ok(b))));
      return send(res, 200, await packed[file], { ...h, 'Content-Encoding': 'gzip' });
    }
    send(res, 200, fs.readFileSync(file), { ...(p === '/' || p === '/yangi' || p.startsWith('/tabrik') ? pageHeaders() : {}), 'Content-Type': type, 'Cache-Control': type === 'image/webp' ? 'public, max-age=86400' : 'no-cache' });
  } catch (e) {
    if (!e.status) console.error(e);
    if (res.headersSent) return res.end();
    send(res, e.status || 500, { error: e.status ? e.message : "Serverda xato. Qayta urinib ko'ring" });
  }
});

if (require.main === module) {
  const bad = configError();
  if (bad) {
    console.error(bad);
    process.exit(1);
  }
  const port = process.env.PORT || 3000;
  db.ready.then(settings.load).then(
    () => server.listen(port, () => {
      console.log(`Taklifnoma: http://localhost:${port}`);
      bot.start();
      require('./uygoq.js').start();
    }),
    (e) => {
      console.error('Bazaga ulanib bo\'lmadi:', e);
      process.exit(1);
    }
  );
}
module.exports = { server, slugPart, configError };
