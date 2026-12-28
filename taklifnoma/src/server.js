require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');
const { str, cleanInvitation, cleanPhoto } = require('./validate');

const PUBLIC = path.join(__dirname, '..', 'public');
const TRUST_PROXY = Number(process.env.TRUST_PROXY ?? (process.env.RENDER ? 1 : 0)) || 0;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function send(res, status, body, headers = {}) {
  const isJson = !Buffer.isBuffer(body) && typeof body !== 'string';
  res.writeHead(status, { ...HEADERS, ...(isJson ? { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } : {}), ...headers });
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
setInterval(() => {
  const now = Date.now();
  for (const [k, h] of hits) if (h.until < now) hits.delete(k);
}, 600_000).unref();

async function readJson(req, max) {
  const parts = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > max) throw new HttpError(413, "Ma'lumot juda katta");
    parts.push(c);
  }
  let v;
  try {
    v = JSON.parse(Buffer.concat(parts).toString('utf8'));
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
  const row = await db.get('SELECT slug, key_hash, data, photo IS NOT NULL AS has_photo, updated_at FROM invitations WHERE slug = ?', [slug]);
  if (!row) throw new HttpError(404, 'Taklifnoma topilmadi');
  return row;
};
const view = (row) => ({ ...JSON.parse(row.data), slug: row.slug, photo: row.has_photo ? `/api/t/${row.slug}/photo?v=${row.updated_at}` : '' });
const owner = async (req, slug) => {
  const row = await findInv(slug);
  if (same(sha(String(req.headers['x-edit-key'] || '')), row.key_hash)) return row;
  throw new HttpError(403, "Tahrirlash kaliti noto'g'ri");
};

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
  if (parts[0] === 'config' && M === 'GET') return send(res, 200, { password: !!process.env.CREATE_PASSWORD });
  if (parts[0] !== 't') throw new HttpError(404, 'Topilmadi');
  const [, slug, sub, id] = parts;

  if (!slug && M === 'POST') {
    limit(req, 'create', 20);
    const b = await readJson(req, 2_500_000);
    if (process.env.CREATE_PASSWORD && !same(String(b.password || ''), process.env.CREATE_PASSWORD)) throw new HttpError(403, "Parol noto'g'ri");
    const { data, photo } = parseBody(b);
    const s = `${slugPart(data.groom)}-${slugPart(data.bride)}-${crypto.randomBytes(3).toString('hex')}`;
    const key = crypto.randomBytes(18).toString('base64url');
    const now = Date.now();
    await db.run('INSERT INTO invitations (slug, key_hash, data, updated_at, created_at) VALUES (?, ?, ?, ?, ?)', [s, sha(key), JSON.stringify(data), now, now]);
    await savePhoto(s, photo);
    return send(res, 201, { slug: s, key });
  }
  if (!slug) throw new HttpError(405, "Bu amal yo'q");

  if (!sub && M === 'GET') return send(res, 200, view(await findInv(slug)));
  if (!sub && M === 'PUT') {
    await owner(req, slug);
    const { data, photo } = parseBody(await readJson(req, 2_500_000));
    await db.run('UPDATE invitations SET data = ?, updated_at = ? WHERE slug = ?', [JSON.stringify(data), Date.now(), slug]);
    await savePhoto(slug, photo);
    return send(res, 200, view(await findInv(slug)));
  }
  if (sub === 'photo' && M === 'GET') {
    const r = await db.get('SELECT photo, photo_type FROM invitations WHERE slug = ?', [slug]);
    if (!r || !r.photo) throw new HttpError(404, "Surat yo'q");
    return send(res, 200, Buffer.from(r.photo), { 'Content-Type': r.photo_type, 'Cache-Control': 'public, max-age=31536000, immutable' });
  }
  if (sub === 'rsvp' && M === 'POST') {
    const inv = JSON.parse((await findInv(slug)).data);
    limit(req, 'rsvp', 200);
    const b = await readJson(req, 10_000);
    const name = str(b.name, 80);
    if (!name) throw new HttpError(400, 'Ismingizni yozing');
    if (typeof b.attend !== 'boolean') throw new HttpError(400, 'Kelish-kelmasligingizni belgilang');
    const prefs = Array.isArray(b.prefs) ? inv.prefs.filter((p) => b.prefs.includes(p)) : [];
    await db.run('INSERT INTO rsvps (slug, name, phone, attend, prefs, created_at) VALUES (?, ?, ?, ?, ?, ?)', [slug, name, str(b.phone, 25), b.attend ? 1 : 0, JSON.stringify(prefs), Date.now()]);
    return send(res, 201, { ok: true });
  }
  if (sub === 'rsvp' && M === 'GET') {
    await owner(req, slug);
    const rows = await db.all('SELECT id, name, phone, attend, prefs, created_at FROM rsvps WHERE slug = ? ORDER BY id DESC', [slug]);
    return send(res, 200, rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone, attend: !!r.attend, prefs: JSON.parse(r.prefs), at: r.created_at })));
  }
  if (sub === 'wishes' && !id && M === 'GET') return send(res, 200, await db.all('SELECT id, name, text FROM wishes WHERE slug = ? ORDER BY id DESC LIMIT 300', [slug]));
  if (sub === 'wishes' && !id && M === 'POST') {
    await findInv(slug);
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
  let title = "To'yga taklifnoma";
  let status = 200;
  if (slug !== 'namuna') {
    try {
      const d = view(await findInv(slug));
      title = `${d.groom} va ${d.bride} — to'yga taklifnoma`;
    } catch (e) {
      if (e.status !== 404) throw e;
      status = 404;
    }
  }
  const html = fs.readFileSync(path.join(PUBLIC, 'invite.html'), 'utf8').replaceAll('{{title}}', () => esc(title));
  send(res, status, html, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache' });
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
    const file = path.join(PUBLIC, p === '/' ? 'create.html' : p);
    const type = TYPES[path.extname(file)];
    if (!file.startsWith(PUBLIC + path.sep) || !type || p === '/invite.html' || !fs.existsSync(file)) throw new HttpError(404, 'Sahifa topilmadi');
    send(res, 200, fs.readFileSync(file), { 'Content-Type': type, 'Cache-Control': type === 'image/webp' ? 'public, max-age=86400' : 'no-cache' });
  } catch (e) {
    if (!e.status) console.error(e);
    if (res.headersSent) return res.end();
    send(res, e.status || 500, { error: e.status ? e.message : "Serverda xato. Qayta urinib ko'ring" });
  }
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  db.ready.then(
    () => server.listen(port, () => console.log(`Taklifnoma: http://localhost:${port}`)),
    (e) => {
      console.error('Bazaga ulanib bo\'lmadi:', e);
      process.exit(1);
    }
  );
}
module.exports = { server, slugPart };
