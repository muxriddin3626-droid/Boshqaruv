// Mini App fayllari va doska uchun WebSocket.
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');
const { promisify } = require('util');
const { WebSocketServer } = require('ws');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const swap = require('./swap');
const away = require('./away');
const local = require('./local');
const avatar = require('./avatar');
const love = require('./love');
const party = require('./party');
const friends = require('./friends');
const stream = require('./stream');
const share = require('./share');
const aloqa = require('./aloqa');
const taps = require('./taps');
const next = require('./next');
const starter = require('./starter');
const guard = require('./guard');
const nazorat = require('./nazorat');
const farq = require('./farq');
const savol = require('./savol');
const koruvchi = require('./koruvchi');
const kunlik = require('./kunlik');

const DIR = path.join(__dirname, '..', 'public');
const FILES = {
  '/app/': ['index.html', 'text/html; charset=utf-8'],
  '/app/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/app/maydon.js': ['maydon.js', 'text/javascript; charset=utf-8'],
  '/app/mehmon.js': ['mehmon.js', 'text/javascript; charset=utf-8'],
  '/app/mashina.js': ['mashina.js', 'text/javascript; charset=utf-8'],
  '/app/manzara.js': ['manzara.js', 'text/javascript; charset=utf-8'],
  '/app/rul.js': ['rul.js', 'text/javascript; charset=utf-8'],
  '/app/trassa.js': ['trassa.js', 'text/javascript; charset=utf-8'],
  '/app/tomosha.js': ['tomosha.js', 'text/javascript; charset=utf-8'],
  '/app/stadion.js': ['stadion.js', 'text/javascript; charset=utf-8'],
  '/app/sahna.js': ['sahna.js', 'text/javascript; charset=utf-8'],
  '/app/sahna2.js': ['sahna2.js', 'text/javascript; charset=utf-8'],
  '/app/ustki.js': ['ustki.js', 'text/javascript; charset=utf-8'],
  '/app/odam.js': ['odam.js', 'text/javascript; charset=utf-8'],
  // Odam gavdalari: ichi o'zgarsa nomidagi raqam ham o'zgaradi (telefonda 30 kun saqlanadi)
  '/app/odam-m-1.bin': ['odam-m-1.bin.gz', 'application/octet-stream', 'public, max-age=2592000', 'gzip'],
  '/app/odam-f-1.bin': ['odam-f-1.bin.gz', 'application/octet-stream', 'public, max-age=2592000', 'gzip'],
  '/app/odam-m-1.jpg': ['odam-m-1.jpg', 'image/jpeg', 'public, max-age=2592000'],
  '/app/odam-f-1.jpg': ['odam-f-1.jpg', 'image/jpeg', 'public, max-age=2592000'],
  '/app/muhit.js': ['muhit.js', 'text/javascript; charset=utf-8'],
  '/app/kirish.js': ['kirish.js', 'text/javascript; charset=utf-8'],
  '/app/olam.css': ['olam.css', 'text/css; charset=utf-8'],
  '/app/hajm.js': ['hajm.js', 'text/javascript; charset=utf-8'],
  '/app/doska3d.js': ['doska3d.js', 'text/javascript; charset=utf-8'],
  '/app/three-188-3.js': ['three-188-3.js', 'text/javascript; charset=utf-8', 'public, max-age=2592000'], // three.js r188 (MIT), faqat kerakli qismi
  '/app/pieces.js': ['pieces.js', 'text/javascript; charset=utf-8'],
  '/app/love': ['love.html', 'text/html; charset=utf-8'],
  '/app/club': ['club.html', 'text/html; charset=utf-8'],
  '/app/club.js': ['club.js', 'text/javascript; charset=utf-8'],
  '/app/club.css': ['club.css', 'text/css; charset=utf-8'],
  '/app/skins.css': ['skins.css', 'text/css; charset=utf-8'],
  '/app/yakka': ['yakka.html', 'text/html; charset=utf-8'],
  '/app/yakka.css': ['yakka.css', 'text/css; charset=utf-8'],
  '/app/yakka.js': ['yakka.js', 'text/javascript; charset=utf-8'],
  '/app/yakka-sim.js': ['yakka-sim.js', 'text/javascript; charset=utf-8'],
  '/app/y-suv.js': ['y-suv.js', 'text/javascript; charset=utf-8'],
  '/app/y-uchta.js': ['y-uchta.js', 'text/javascript; charset=utf-8'],
  '/app/y-avtobus.js': ['y-avtobus.js', 'text/javascript; charset=utf-8'],
  '/app/y-kosinka.js': ['y-kosinka.js', 'text/javascript; charset=utf-8'],
  '/app/y-blok.js': ['y-blok.js', 'text/javascript; charset=utf-8'],
  '/app/y-son.js': ['y-son.js', 'text/javascript; charset=utf-8'],
  '/app/y-rasm.js': ['y-rasm.js', 'text/javascript; charset=utf-8'],
  '/app/y-mushuk.js': ['y-mushuk.js', 'text/javascript; charset=utf-8'],
  '/app/rasmlar.js': ['rasmlar.js', 'text/javascript; charset=utf-8'],
  '/app/oyinlar': ['oyinlar.html', 'text/html; charset=utf-8'],
  '/app/oyinlar.js': ['oyinlar.js', 'text/javascript; charset=utf-8'],
  '/app/oyinlar.css': ['oyinlar.css', 'text/css; charset=utf-8'],
  '/app/how.js': ['how.js', 'text/javascript; charset=utf-8'],
  '/app/fx.js': ['fx.js', 'text/javascript; charset=utf-8'],
  '/app/party': ['party.html', 'text/html; charset=utf-8'],
  '/app/party.js': ['party.js', 'text/javascript; charset=utf-8'],
  '/app/p-durak.js': ['p-durak.js', 'text/javascript; charset=utf-8'],
  '/app/p-rang.js': ['p-rang.js', 'text/javascript; charset=utf-8'],
  '/app/p-ludo.js': ['p-ludo.js', 'text/javascript; charset=utf-8'],
  '/app/p-bilimdon.js': ['p-bilimdon.js', 'text/javascript; charset=utf-8'],
  '/app/p-mafiya.js': ['p-mafiya.js', 'text/javascript; charset=utf-8'],
  '/app/p-koprik.js': ['p-koprik.js', 'text/javascript; charset=utf-8'],
  '/app/p-oyla.js': ['p-oyla.js', 'text/javascript; charset=utf-8'],
  '/app/p-ikkirasm.js': ['p-ikkirasm.js', 'text/javascript; charset=utf-8'],
  '/app/juftlik.css': ['juftlik.css', 'text/css; charset=utf-8'],
  '/app/juftlik.js': ['juftlik.js', 'text/javascript; charset=utf-8'],
  '/app/juftlik-rasm.js': ['juftlik-rasm.js', 'text/javascript; charset=utf-8'],
  '/app/juftlik': ['juftlik.html', 'text/html; charset=utf-8'],
  '/app/p-krokodil.js': ['p-krokodil.js', 'text/javascript; charset=utf-8'],
  '/app/p-haqiqat.js': ['p-haqiqat.js', 'text/javascript; charset=utf-8'],
  '/app/p-moda.js': ['p-moda.js', 'text/javascript; charset=utf-8'],
  '/app/p-shirinlik.js': ['p-shirinlik.js', 'text/javascript; charset=utf-8'],
  '/app/p-tort.js': ['p-tort.js', 'text/javascript; charset=utf-8'],
  '/app/p-juft.js': ['p-juft.js', 'text/javascript; charset=utf-8'],
  '/app/p-kubik.js': ['p-kubik.js', 'text/javascript; charset=utf-8'],
  '/app/p-poyga.js': ['p-poyga.js', 'text/javascript; charset=utf-8'],
  '/app/p-ilon.js': ['p-ilon.js', 'text/javascript; charset=utf-8'],
  '/app/p-shar.js': ['p-shar.js', 'text/javascript; charset=utf-8'],
  '/app/shar-sim.js': ['shar-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-avto.js': ['p-avto.js', 'text/javascript; charset=utf-8'],
  '/app/avto-sim.js': ['avto-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-boks.js': ['p-boks.js', 'text/javascript; charset=utf-8'],
  '/app/p-basket.js': ['p-basket.js', 'text/javascript; charset=utf-8'],
  '/app/basket-sim.js': ['basket-sim.js', 'text/javascript; charset=utf-8'],
  '/app/korik.js': ['korik.js', 'text/javascript; charset=utf-8'],
  '/app/p-makiyaj.js': ['p-makiyaj.js', 'text/javascript; charset=utf-8'],
  '/app/salon3.js': ['salon3.js', 'text/javascript; charset=utf-8'],
  '/app/tirik3.js': ['tirik3.js', 'text/javascript; charset=utf-8'],
  '/app/davra3.js': ['davra3.js', 'text/javascript; charset=utf-8'],
  '/app/xona3.js': ['xona3.js', 'text/javascript; charset=utf-8'],
  '/app/farq.js': ['farq.js', 'text/javascript; charset=utf-8'],
  '/app/jonli.js': ['jonli.js', 'text/javascript; charset=utf-8'],
  '/app/yuz3.js': ['yuz3.js', 'text/javascript; charset=utf-8'],
  '/app/moda3.js': ['moda3.js', 'text/javascript; charset=utf-8'],
  '/app/mato3.js': ['mato3.js', 'text/javascript; charset=utf-8'],
  '/app/bezak3.js': ['bezak3.js', 'text/javascript; charset=utf-8'],
  '/app/fon3.js': ['fon3.js', 'text/javascript; charset=utf-8'],
  '/app/soch3.js': ['soch3.js', 'text/javascript; charset=utf-8'],
  '/app/makiyaj-1.bin': ['makiyaj-1.bin.gz', 'application/octet-stream', 'public, max-age=2592000', 'gzip'],
  '/app/moda-1.bin': ['moda-1.bin.gz', 'application/octet-stream', 'public, max-age=2592000', 'gzip'],
  '/app/yuzcha.js': ['yuzcha.js', 'text/javascript; charset=utf-8'],
  '/app/p-mushuk.js': ['p-mushuk.js', 'text/javascript; charset=utf-8'],
  '/app/mushukcha.js': ['mushukcha.js', 'text/javascript; charset=utf-8'],
  '/app/mushuk-sim.js': ['mushuk-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-yashirin.js': ['p-yashirin.js', 'text/javascript; charset=utf-8'],
  '/app/yashirin-sim.js': ['yashirin-sim.js', 'text/javascript; charset=utf-8'],
  '/app/race.js': ['race.js', 'text/javascript; charset=utf-8'],
  '/app/p-meva.js': ['p-meva.js', 'text/javascript; charset=utf-8'],
  '/app/meva-sim.js': ['meva-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-pufak.js': ['p-pufak.js', 'text/javascript; charset=utf-8'],
  '/app/pufak-sim.js': ['pufak-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-harf.js': ['p-harf.js', 'text/javascript; charset=utf-8'],
  '/app/p-kafe.js': ['p-kafe.js', 'text/javascript; charset=utf-8'],
  '/app/kafe-sim.js': ['kafe-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-xokkey.js': ['p-xokkey.js', 'text/javascript; charset=utf-8'],
  '/app/xokkey-sim.js': ['xokkey-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-bomba.js': ['p-bomba.js', 'text/javascript; charset=utf-8'],
  '/app/p-tank.js': ['p-tank.js', 'text/javascript; charset=utf-8'],
  '/app/tank3.js': ['tank3.js', 'text/javascript; charset=utf-8'],
  '/app/tank-sim.js': ['tank-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-kontra.js': ['p-kontra.js', 'text/javascript; charset=utf-8'],
  '/app/kontra3.js': ['kontra3.js', 'text/javascript; charset=utf-8'],
  '/app/qurol3.js': ['qurol3.js', 'text/javascript; charset=utf-8'],
  '/app/kontra-sim.js': ['kontra-sim.js', 'text/javascript; charset=utf-8'],
  '/app/p-savdo.js': ['p-savdo.js', 'text/javascript; charset=utf-8'],
  '/app/p-penalti.js': ['p-penalti.js', 'text/javascript; charset=utf-8'],
  '/app/canvas.js': ['canvas.js', 'text/javascript; charset=utf-8'],
  '/app/p-bilasan.js': ['p-bilasan.js', 'text/javascript; charset=utf-8'],
  '/app/p-aybdor.js': ['p-aybdor.js', 'text/javascript; charset=utf-8'],
  '/app/p-xona.js': ['p-xona.js', 'text/javascript; charset=utf-8'],
  '/app/p-soz.js': ['p-soz.js', 'text/javascript; charset=utf-8'],
  '/app/xona.js': ['xona.js', 'text/javascript; charset=utf-8'],
  '/app/yuz.js': ['yuz.js', 'text/javascript; charset=utf-8'],
  '/app/doll.js': ['doll.js', 'text/javascript; charset=utf-8'],
  '/app/sweets.js': ['sweets.js', 'text/javascript; charset=utf-8'],
  '/app/share.js': ['share.js', 'text/javascript; charset=utf-8'],
  '/app/puzzle.js': ['puzzle.js', 'text/javascript; charset=utf-8'],
  '/app/p-billiard.js': ['p-billiard.js', 'text/javascript; charset=utf-8'],
  '/app/pool-sim.js': ['pool-sim.js', 'text/javascript; charset=utf-8'],
  '/app/cards.js': ['cards.js', 'text/javascript; charset=utf-8'],
  '/app/table.js': ['table.js', 'text/javascript; charset=utf-8'],
  '/app/pay.js': ['pay.js', 'text/javascript; charset=utf-8'],
  '/app/love-app.js': ['love-app.js', 'text/javascript; charset=utf-8'],
  '/app/cast.js': ['cast.js', 'text/javascript; charset=utf-8'],
  '/app/voice.js': ['voice.js', 'text/javascript; charset=utf-8'],
  '/app/love.css': ['love.css', 'text/css; charset=utf-8'],
  '/app/chat.css': ['chat.css', 'text/css; charset=utf-8'],
  '/app/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app/font.css': ['font.css', 'text/css; charset=utf-8'],
};
// Oʻzgarmaydigan fayllar: shrift, bot suhbatidagi boʻlim rasmlari va muxlislar ovozi.
for (const [dir, ext, type] of [['font', 'woff2', 'font/woff2'], ['img', 'jpg', 'image/jpeg'], ['img', 'webp', 'image/webp'], ['ovoz', 'mp3', 'audio/mpeg']]) {
  for (const f of fs.readdirSync(path.join(DIR, dir)).filter((x) => x.endsWith(`.${ext}`))) FILES[`/app/${dir}/${f}`] = [`${dir}/${f}`, type, 'public, max-age=2592000'];
}
// Trafik pullik: matnlar bir marta siqilib xotirada turadi, oʻzgarmagan fayl esa qayta yuborilmaydi (304).
const pack = promisify(zlib.brotliCompress);
for (const f of Object.values(FILES)) {
  const body = fs.readFileSync(path.join(DIR, f[0]));
  f.tag = `"${crypto.createHash('sha1').update(body).digest('base64url').slice(0, 16)}"`;
  if (f[1].startsWith('text/')) f.body = body;
}
const same = (file, asked) => String(asked || '').split(',').some((x) => x.trim().replace(/^W\//, '') === file.tag);
async function serveFile(req, res, file) {
  const head = { 'Cache-Control': file[2] || 'no-cache', ETag: file.tag, ...(file.body && { Vary: 'Accept-Encoding' }) };
  if (same(file, req.headers['if-none-match'])) {
    res.writeHead(304, head);
    return res.end();
  }
  head['Content-Type'] = file[1];
  if (file[3]) head['Content-Encoding'] = file[3];
  if (!file.body) {
    res.writeHead(200, head);
    return fs.createReadStream(path.join(DIR, file[0])).pipe(res);
  }
  if (!/\bbr\b/.test(req.headers['accept-encoding'] || '')) {
    res.writeHead(200, head);
    return res.end(file.body);
  }
  file.br ||= pack(file.body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } });
  const small = await file.br;
  res.writeHead(200, { ...head, 'Content-Encoding': 'br' });
  return res.end(small);
}

const reports = guard.limiter(40, 60 * 1000);
const MAX_AGE_S = 24 * 60 * 60;

// Telegram imzosini tekshiradi va foydalanuvchini qaytaradi (yoki null).
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
function verifyUser(initData, token, now = Date.now()) {
  const params = new URLSearchParams(String(initData));
  const hash = params.get('hash') || '';
  params.delete('hash');
  const text = [...params].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  const expected = crypto.createHmac('sha256', secret).update(text).digest();
  const given = Buffer.from(hash, 'hex');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  if (now / 1000 - Number(params.get('auth_date')) > MAX_AGE_S) return null;
  try {
    const user = JSON.parse(params.get('user'));
    return user?.id ? user : null;
  } catch {
    return null;
  }
}

const verifyInitData = (initData, token) => verifyUser(initData, token)?.id || null;

// loadPhoto(file_id) -> Buffer. Telegram havolasida bot tokeni bor, shuning
// uchun rasm brauzerga faqat shu server orqali beriladi.
function photoServer(loadPhoto, type = 'image/jpeg', max = 100) {
  const cache = new Map();
  return async (res, find) => {
    let id;
    try {
      id = await find();
      if (!id) throw new Error("rasm yo'q");
      if (!cache.has(id)) {
        if (cache.size >= max) cache.delete(cache.keys().next().value);
        cache.set(id, loadPhoto(id));
      }
      const body = await cache.get(id);
      res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=3600' });
      res.end(body);
    } catch {
      if (id) cache.delete(id);
      res.writeHead(404);
      res.end();
    }
  };
}

function createServer({ token, webhook, loadPhoto, writeHelp, setAge, social }) {
  const servePhoto = photoServer(loadPhoto);
  const servePic = photoServer(loadPhoto, 'image/jpeg', 40); // suhbatdagi rasmlar
  const serveVoice = photoServer(loadPhoto, 'audio/wav', 8);
  const gamePhoto = (gameId, color, sig) => {
    const g = games.get(gameId) || party.get(gameId);
    return g?.users[color] && sig === avatar.sign(gameId, color) && avatar.photoOf(g, color);
  };
  const appSockets = (userId) => [...wss.clients].filter((ws) => ws.userId === userId && ws.readyState === 1);
  const push = (userId, data) => appSockets(userId).forEach((ws) => send(ws, data));
  const api = love.createApi({
    auth: (initData) => verifyUser(initData || '', token),
    social, push, online: (userId) => appSockets(userId).length > 0,
  });

  stream.init({ person: love.person, fans: love.matchIds, notify: (me, id, sealed) => social.notifyLive(me, id, sealed) });

  const server = http.createServer((req, res) => {
    guard.headers(req, res);
    const url = req.url.split('?')[0];
    if (req.method === 'POST' && url.startsWith('/api/')) return api(req, res, url.slice(5));
    if (req.method === 'POST') return webhook(req, res);
    const card = url.match(/^\/app\/card\/(\w+)\.jpg$/);
    if (card) {
      const buf = share.get(card[1]);
      res.writeHead(buf ? 200 : 404, buf ? { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=3600' } : {});
      return res.end(buf || undefined);
    }
    // Rasm havolasi alohida sahifa qilib ochilmaydi (saqlab olish qiyinlashadi).
    if (/^\/app\/(photo|face|pic)\//.test(url) && req.headers['sec-fetch-dest'] === 'document') {
      res.writeHead(403);
      return res.end();
    }
    const photo = url.match(/^\/app\/photo\/(\w+)\/([wb0-9])\/(\w+)$/);
    if (photo) return servePhoto(res, () => gamePhoto(photo[1], photo[2], photo[3]));
    const face = url.match(/^\/app\/face\/(\w+)\/(\w+)$/);
    if (face) return servePhoto(res, () => love.facePhoto(face[1], face[2]));
    const voice = url.match(/^\/app\/voice\/(\d+)\/(\w+)$/);
    if (voice) return serveVoice(res, () => love.voiceFile(Number(voice[1]), voice[2]));
    const pic = url.match(/^\/app\/pic\/(\d+)\/(\w+)$/);
    if (pic) return servePic(res, () => love.picFile(Number(pic[1]), pic[2]));
    // Hajmli koʻrinish telefonda ochildimi: faqat natija va telefon turi yoziladi, kimligi emas.
    if (url === '/app/3d') {
      const how = (req.url.split('?r=')[1] || '').replace(/[^\w-]/g, ' ').slice(0, 90);
      const phone = /iPhone|iPad|Android \d+|Windows|Macintosh/.exec(req.headers['user-agent'] || '')?.[0] || 'boshqa';
      if (how && reports(1)) console.log(`3D: ${how} (${phone})`);
      res.writeHead(204);
      return res.end();
    }
    const file = FILES[url];
    if (file) {
      return serveFile(req, res, file).catch(() => res.destroy());
    }
    res.writeHead(url === '/' ? 200 : 404, { 'Content-Type': 'text/plain' });
    return res.end(url === '/' ? 'ok' : 'not found');
  });

  server.headersTimeout = 20000; // sekin yuborib ulanishni band qilib turish
  server.requestTimeout = 120000; // sekin internetdan 5 MB chek ham ulgursin

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32768 });
  nazorat.track(server);
  server.windows = () => wss.clients.size;
  const send = (ws, data) => ws.readyState === 1 && ws.send(farq.pack(ws, data));

  games.events.on('update', (g) => {
    for (const ws of wss.clients) if (ws.game === g) send(ws, { t: 'state', g: games.view(g, ws.color) });
    showWatchers(g);
  });

  // ---------- Tomosha ----------

  // Tomoshabin ws.watch orqali koʻradi: ws.game faqat oʻyinchiniki, shuning uchun yurish ham, yozish ham unga yopiq.
  const watchers = (g) => [...wss.clients].filter((ws) => ws.watch === g && ws.readyState === 1);
  function showWatchers(g) {
    const list = watchers(g);
    if (!list.length) return;
    const v = koruvchi.view(g, list.length);
    for (const ws of list) send(ws, { t: 'state', g: v });
  }
  games.events.on('dropped', showWatchers);
  function eyes(g) {
    const n = watchers(g).length;
    for (const ws of wss.clients) if (ws.game === g) send(ws, { t: 'eyes', n });
    showWatchers(g);
  }
  async function watch(ws, msg) {
    const id = verifyInitData(msg.initData, token);
    if (!id) return send(ws, { t: 'error', text: 'Oʻyinni bot ichidagi tugma orqali qayta oching.' });
    ws.viewer = id;
    admitted(ws);
    const g = games.get(String(msg.id));
    if (!koruvchi.can(g)) return send(ws, { t: 'over', text: 'Bu oʻyin tugab boʻldi.' });
    if (games.colorOf(g, id)) return send(ws, { t: 'next', game: g.id }); // oʻzining oʻyini
    for (const p of Object.values(g.players)) if (!games.isRobot(p) && (await db.blocked(id, p))) return send(ws, { t: 'over', text: 'Bu oʻyinni koʻrib boʻlmaydi.' });
    if (ws.readyState !== 1) return undefined;
    ws.watch = g;
    return eyes(g);
  }
  function cheer(ws, emoji) {
    const g = ws.watch;
    if (!koruvchi.CHEERS.includes(emoji) || g.status !== 'active' || Date.now() - (ws.reactAt || 0) < 700) return;
    ws.reactAt = Date.now();
    g.cheers ||= new Map();
    const n = g.cheers.get(ws.viewer) || 0;
    if (n >= koruvchi.MOST) return send(ws, { t: 'notice', text: `Bu oʻyinda ${koruvchi.MOST} ta stiker bosdingiz. Keyingi oʻyinda yana bosasiz 🙂` });
    g.cheers.set(ws.viewer, n + 1);
    for (const x of wss.clients) if (x.game === g || x.watch === g) send(x, { t: 'cheer', emoji });
  }
  // Tomosha qilib turganga raqib topilsa, oʻz oʻyiniga oʻtadi.
  games.events.on('start', (g) => {
    for (const ws of wss.clients) if (ws.watch && Object.values(g.players).includes(ws.viewer)) send(ws, { t: 'next', game: g.id });
  });

  // ---------- Kunlik oʻyin ----------

  const dailyOf = (id) => [...wss.clients].filter((ws) => ws.kunlik === id && ws.readyState === 1);
  kunlik.setOnline((id, userId) => dailyOf(id).some((ws) => ws.viewer === userId));
  async function openKunlik(ws, msg) {
    const id = verifyInitData(msg.initData, token);
    if (!id) return send(ws, { t: 'error', text: 'Oʻyinni bot ichidagi tugma orqali qayta oching.' });
    ws.viewer = id;
    admitted(ws);
    const r = await kunlik.get(msg.id);
    if (!r || !r.black || !kunlik.colorOf(r, id)) return send(ws, { t: 'error', text: 'Bu oʻyin topilmadi.' });
    ws.kunlik = r.id;
    return send(ws, { t: 'state', g: await kunlik.view(r, id) });
  }
  kunlik.events.on('change', (r, got) => {
    for (const ws of dailyOf(r.id)) kunlik.view(r, ws.viewer, got).then((g) => send(ws, { t: 'state', g })).catch((e) => console.error('Kunlik oʻyin koʻrsatilmadi:', e.message));
  });
  async function kunlikMove(ws, step) {
    if (!(await kunlik.move(ws.viewer, ws.kunlik, step))) send(ws, { t: 'state', g: await kunlik.view(await kunlik.get(ws.kunlik), ws.viewer) });
  }

  // ---------- Videodagi savol ----------

  const showSavol = (ws) => send(ws, { t: 'state', g: savol.view(ws.savol) });
  async function openSavol(ws, msg) {
    const id = verifyInitData(msg.initData, token);
    if (!id) return send(ws, { t: 'error', text: 'Savolni bot ichidagi tugma orqali qayta oching.' });
    ws.viewer = id;
    const s = savol.open(msg.id);
    if (!s) return send(ws, { t: 'error', text: 'Bu savol topilmadi.' });
    s.others = await savol.others(s.id);
    ws.savol = s;
    return showSavol(ws);
  }
  async function savolMove(ws, id) {
    const s = ws.savol;
    const step = s.step;
    const res = savol.move(s, id);
    s.say = '';
    if (res === 'no') {
      showSavol(ws); // tosh joyida qoladi
      const tries = await savol.miss(ws.viewer, s.id);
      s.say = tries >= savol.HINT ? `❌ Adashdingiz. 💡 ${s.q.hints[step / 2]}` : '❌ Adashdingiz, yana oʻylab koʻring';
    }
    if (res === 'ok') {
      setTimeout(() => {
        if (ws.savol !== s) return;
        savol.reply(s);
        s.say = '✅ Toʻgʻri! Davom eting';
        showSavol(ws);
      }, 900).unref();
    }
    if (res === 'done') {
      s.coins = await savol.solved(ws.viewer, s.id);
      s.others = await savol.others(s.id);
    }
    return ws.savol === s && showSavol(ws);
  }

  // Stiker yoki ibora bosildi: qolgani yangilanadi, tugagan bo'lsa to'lov oynasi ochiladi.
  const tapped = (ws, res, t, seat, list) => {
    if (res === 'ok') return send(ws, { t: 'taps', left: taps.left(t, seat, list) });
    if (res !== 'limit') return null;
    const u = t.users[seat];
    if (u.age && !db.isAdult(u)) return send(ws, { t: 'notice', text: taps.withGirl(t, seat) ? 'Bu hozircha siz uchun yopiq 🙂' : 'Bu oʻyinda 5 tasi tugadi. Yangi oʻyinda yana 5 tadan beriladi 🙂' });
    return send(ws, { t: 'pay' });
  };

  games.events.on('age', (g, color, seen) => {
    for (const ws of wss.clients) {
      if (ws.game !== g || ws.color !== color || ws.readyState !== 1) continue;
      seen.n++;
      send(ws, { t: 'age', asked: true });
    }
  });

  games.events.on('react', (g, from, emoji) => {
    for (const ws of wss.clients) if (ws.game === g) send(ws, { t: 'react', emoji, mine: ws.color === from });
  });

  // Tanishuv ilovasi ochiq turganlarga o'yin boshlanganini bildirish.
  games.events.on('start', (g) => {
    for (const id of Object.values(g.players)) push(id, { t: 'game', id: g.id });
  });

  // ---------- Qayta o'ynash ----------

  // ws.again - tugagan o'yinda "Qayta o'ynash" yoki "Boshqa raqib"ni bosgan odam.
  const waiters = (id) => [...wss.clients].filter((ws) => ws.again === id && ws.readyState === 1);
  games.setWatching((id, chat) => {
    // Odam bot suhbatiga qaytdi: endi yangi o'yin haqida ilovaga emas, suhbatga yoziladi.
    if (chat) for (const ws of waiters(id)) ws.again = null;
    return waiters(id).length > 0;
  });
  games.events.on('start', (g) => {
    for (const id of Object.values(g.players)) for (const ws of waiters(id)) send(ws, { t: 'next', game: g.id });
  });
  const REFUSED = { busy: 'Raqib hozir boshqa oʻyinda.', expired: 'Bu raqib bilan qayta oʻynab boʻlmaydi. Boshqasini qidiring.' };

  const refuse = (ws, text) => {
    ws.again = null;
    send(ws, { t: 'refused', text });
  };

  async function again(ws, msg) {
    const id = ws.seat || ws.game?.players[ws.color] || verifyInitData(msg.initData, token);
    if (!id) return send(ws, { t: 'error', text: 'Oʻyinni bot ichidagi tugma orqali qayta oching.' });
    // O'yin hali tugamagan bo'lsa, bu xabar e'tiborga olinmaydi.
    if (['waiting', 'active'].includes(ws.game?.status) || ['open', 'active'].includes(ws.party?.status)) return undefined;
    ws.again = id;
    if (ws.party || msg.party) return againParty(ws, msg, id);
    const old = String(ws.game?.id || msg.game);
    if (msg.t === 'search') {
      const rival = await lobby.rivalIn(old, id);
      if (!rival || (await db.getUser(id))?.banned) return refuse(ws, REFUSED.expired);
      const state = await lobby.search(id, rival.kind);
      if (state === 'playing') return send(ws, { t: 'next', game: games.activeOf(id)?.id });
      return state === 'waiting' && send(ws, { t: 'wait', what: 'search' });
    }
    const { state, rival } = await lobby.rematch(id, old);
    if (state === 'started') return undefined; // 'start' hodisasi xabar berdi
    if (state === 'playing') return send(ws, { t: 'next', game: games.activeOf(id)?.id });
    if (state !== 'offered') return refuse(ws, REFUSED[state]);
    send(ws, { t: 'wait', what: 'again' });
    if (!rival) return undefined;
    const open = [...wss.clients].filter((x) => x.readyState === 1 && x.game?.id === old && x.game.players[x.color] === rival);
    for (const x of open) send(x, { t: 'again' });
    return open.length ? undefined : social.askRematch(await db.getUser(id), rival, old);
  }

  async function againParty(ws, msg, id) {
    const kind = Object.hasOwn(party.KINDS, msg.kind) && party.KINDS[msg.kind].sizes.includes(msg.size);
    const old = ws.party || party.get(msg.party) || (kind && { kind: msg.kind, size: msg.size, open: false, seats: [id] });
    if (!old || old.left?.has(id) || !old.seats.includes(id)) return refuse(ws, 'Stol topilmadi. Botdan yangisini oching.');
    const { state, table: t } = await party.again(id, old);
    if (state === 'playing') return refuse(ws, 'Avval boshlangan oʻyiningizni tugating.');
    if (!t) return refuse(ws, 'Yangi stol ochilmadi. Botdan oching.');
    t.online ||= (seat) => online(t, seat) || waiters(t.seats[seat]).length > 0;
    if (state === 'ok' && t.status === 'open') {
      const mates = old.seats.filter((x) => party.human(x) && x !== id && !old.left?.has(x));
      if (!mates.length) await party.fill(t); // yolg'iz o'ynagan odam kutmaydi
      else for (const x of wss.clients) if (x.party === old && mates.includes(x.seat)) send(x, { t: 'again', name: t.users[0].name });
    }
    return send(ws, { t: 'next', party: t.id });
  }

  // "Hozir oʻynash": yangi odamga stol darrov ochiladi va oʻyin boshlanadi.
  // "Keyingi oʻyin": yangi odam kutmaydi, qolganlarga avval jonli raqib qidiriladi.
  const QUICK = 'xokkey';
  async function quick(ws, msg) {
    if (['waiting', 'active'].includes(ws.game?.status) || ['open', 'active'].includes(ws.party?.status)) return undefined;
    const id = ws.seat || ws.game?.players[ws.color] || verifyInitData(msg.initData, token);
    if (!id) return send(ws, { t: 'error', text: 'Oʻyinni bot ichidagi tugma orqali qayta oching.' });
    ws.again = id;
    if (Object.hasOwn(next.FIRST, msg.kind) && !party.KINDS[msg.kind]) {
      const table = party.activeOf(id);
      if (table) return send(ws, { t: 'next', party: table.id });
      const g = await lobby.quick(id, msg.kind);
      return g ? send(ws, { t: 'next', game: g.id }) : refuse(ws, 'Oʻyin ochilmadi. Botga /start yozing.');
    }
    const kind = next.LIST.includes(msg.kind) || Object.hasOwn(next.FIRST, msg.kind) ? msg.kind : QUICK;
    const { sizes, usual } = party.KINDS[kind];
    const u = await db.getUser(id);
    const now = !msg.kind || !u || starter.isNew(u);
    const { state, table: t } = await (now ? party.quick : party.find)(id, kind, usual ?? sizes[0]);
    if (state === 'playing') return refuse(ws, 'Avval boshlangan oʻyiningizni tugating.');
    if (!t) return refuse(ws, 'Oʻyin ochilmadi. Botga /start yozing.');
    t.online ||= (seat) => online(t, seat) || waiters(t.seats[seat]).length > 0;
    if (now && state === 'ok' && t.status === 'open') await party.fill(t);
    return send(ws, { t: 'next', party: t.id });
  }

  // ---------- Davra stollari ----------

  const online = (t, i) => [...wss.clients].some((ws) => ws.party === t && ws.seat === t.seats[i] && ws.readyState === 1);
  const partyState = (ws) => {
    const i = party.seatOf(ws.party, ws.seat);
    if (i < 0 || ws.party.left?.has(ws.seat)) return send(ws, { t: 'left', idle: Boolean(ws.party.idle?.has(ws.seat)) });
    if (ws.party.win?.id === ws.seat) return send(ws, { t: 'won', reward: ws.party.win.reward });
    if (ws.party.status === 'cancelled') return send(ws, { t: 'error', text: ws.party.rules.team && ws.party.left ? 'Sherigingiz chiqib ketdi, oʻyin tugadi.' : 'Stol yopildi.' });
    return send(ws, { t: 'party', g: party.view(ws.party, i) });
  };
  party.events.on('update', (t) => {
    for (const ws of wss.clients) if (ws.party === t) partyState(ws);
  });
  party.events.on('late', (t, i) => {
    for (const ws of wss.clients) if (ws.party === t && ws.seat === t.seats[i]) send(ws, { t: 'late', text: '⏳ Navbatingiz oʻtib ketdi! Yana bir marta kechiksangiz, stoldan chiqarilasiz.' });
  });
  party.events.on('won', (t) => {
    for (const ws of wss.clients) if (ws.party === t) partyState(ws);
  });
  // Jonli o'yin: sekin internetda eskirgan qadamlar yig'ilib qolmasin.
  party.events.on('frame', (t) => {
    for (const ws of wss.clients) {
      const i = ws.party === t && ws.bufferedAmount < 20000 ? party.seatOf(t, ws.seat) : -1;
      if (i >= 0 && !t.left?.has(ws.seat)) send(ws, { t: 'frame', g: party.frame(t, i) });
    }
  });
  party.events.on('say', (t, from, text) => {
    for (const ws of wss.clients) if (ws.party === t) send(ws, { t: 'say', seat: from, text });
  });
  // Robot oʻrniga jonli odam oʻtirdi. Oʻyin 0 dan boshlansa, sahifa qayta ochiladi: eski hisob va shar joyi qolib ketmasin. Holat ham birga ketadi: ilovasi eski nusxada ochiqlar adashmasin.
  party.events.on('joined', (t, from, reset) => {
    for (const ws of wss.clients) {
      const i = ws.party === t ? party.seatOf(t, ws.seat) : -1;
      if (i >= 0 && i !== from && !t.left?.has(ws.seat)) send(ws, reset ? { t: 'next', party: t.id, came: t.users[from].name } : { t: 'joined', name: t.users[from].name, g: party.view(t, i) });
    }
  });
  party.events.on('react', (t, from, emoji) => {
    for (const ws of wss.clients) if (ws.party === t) send(ws, { t: 'react', emoji, seat: from });
  });

  party.events.on('ink', (t, from, op) => {
    for (const ws of wss.clients) if (ws.party === t && ws.seat !== t.seats[from]) send(ws, { t: 'ink', op });
  });
  const fullInk = (ws) => ws.party.ink?.length && send(ws, { t: 'ink', all: ws.party.ink });

  // ws.again tufayli yangi oʻyinga shu sahifaning oʻzi oʻtadi, botdan ortiqcha xabar bormaydi.
  const watched = (t) => (t.online = (seat) => online(t, seat) || waiters(t.seats[seat]).length > 0);
  party.events.on('made', watched);
  swap.events.on('moved', (id, old, t) => {
    const mate = t.users.find((u) => party.human(u.id) && u.id !== id);
    for (const ws of wss.clients) if (old.seats ? ws.party === old && ws.seat === id : ws.game === old && old.players[ws.color] === id) send(ws, { t: 'next', party: t.id, came: mate?.name });
  });
  function visit(ws, room, id, yes) {
    if (yes) ws.again = id;
    if (yes && room.visitor?.seats) watched(room.visitor);
    swap.answer(room, id, yes).then((res) => {
      if (res === 'started' || res === 'wait') return;
      if (ws.again === id) ws.again = null;
      if (res === 'late') send(ws, { t: 'notice', text: 'Raqib boshqa oʻyinga kirib ketdi. Oʻyiningiz davom etadi.' });
    }).catch((e) => console.error('Raqib almashmadi:', e.message));
  }

  function partyMessage(ws, msg) {
    const t = ws.party;
    const i = party.seatOf(t, ws.seat);
    if (i < 0 || t.left?.has(ws.seat)) return;
    if (msg.t === 'move' && !party.move(t, i, msg.id)) partyState(ws);
    if (msg.t === 'ink') {
      const sec = Math.floor(Date.now() / 1000);
      ws.inks = ws.inkAt === sec ? ws.inks + 1 : 1;
      ws.inkAt = sec;
      if (ws.inks <= 40) party.draw(t, i, msg.op);
    }
    if (msg.t === 'fill' && i === 0) party.fill(t).catch((e) => console.error('Stol toʻlmadi:', e.message));
    if (msg.t === 'leave') party.leave(ws.seat).then(() => partyState(ws)).catch((e) => console.error('Stoldan chiqmadi:', e.message));
    if (msg.t === 'chat' && Date.now() - (ws.chatAt || 0) > 700) {
      ws.chatAt = Date.now();
      if (aloqa.leaks(`stol:${ws.seat}`, msg.text)) send(ws, { t: 'notice', text: aloqa.TEXT });
      else party.say(t, i, msg.text);
    }
    if (msg.t === 'visit') visit(ws, t, ws.seat, msg.yes === true);
    if (msg.t === 'react' && Date.now() - (ws.reactAt || 0) > 700) {
      ws.reactAt = Date.now();
      party.react(t, i, msg.emoji).then((res) => tapped(ws, res, t, i, games.reactions(t))).catch((e) => console.error('Reaksiya xatosi:', e.message));
    }
  }

  function joinParty(ws, msg) {
    const userId = verifyInitData(msg.initData, token);
    if (!userId) return send(ws, { t: 'error', text: 'Stolni bot ichidagi tugma orqali qayta oching.' });
    const t = party.get(msg.id);
    const i = t ? party.seatOf(t, userId) : -1;
    if (i < 0 || t.left?.has(userId)) return send(ws, { t: 'error', text: "Stol topilmadi yoki o'yin tugagan." });
    ws.party = t;
    ws.seat = userId;
    t.online = (seat) => online(t, seat);
    party.back(t, i);
    partyState(ws);
    return fullInk(ws);
  }

  function join(ws, msg) {
    const userId = verifyInitData(msg.initData, token);
    if (!userId) return send(ws, { t: 'error', text: "Doskani bot ichidagi tugma orqali qayta oching." });
    const g = games.get(msg.game);
    const color = g && games.colorOf(g, userId);
    if (!color) return send(ws, { t: 'error', text: "O'yin topilmadi yoki allaqachon tugagan." });
    ws.game = g;
    ws.color = color;
    g.online = (c) => [...wss.clients].some((s) => s.game === g && s.color === c && s.readyState === 1);
    games.join(g, color);
    return send(ws, { t: 'state', g: games.view(g, color) });
  }

  // Bitta telefondagi o'yin: ochish, yurishni qaytarish va yangidan boshlash ham shu xabar orqali.
  function openLocal(ws, msg) {
    ws.verified ||= Boolean(verifyInitData(msg.initData, token));
    if (!ws.verified) return send(ws, { t: 'error', text: 'Doskani bot ichidagi tugma orqali qayta oching.' });
    ws.local = local.open(msg.kind, msg.moves, msg.seed);
    if (!ws.local) return send(ws, { t: 'error', text: "O'yin turi noto'g'ri." });
    return send(ws, { t: 'state', g: local.view(ws.local) });
  }

  // ---------- Himoya ----------

  const PER_SECOND = 120; // chizish va jonli o'yinlar 40-60 ta yuboradi
  const PER_USER = 10; // bir odamning ochiq oynalari
  const idOf = (ws) => ws.userId || ws.seat || ws.game?.players[ws.color] || ws.viewer || null;
  function kick(id) {
    for (const ws of wss.clients) if (idOf(ws) === id) ws.terminate();
  }
  // Admin bloklagan odamning ochiq oynalari darrov yopiladi.
  games.events.on('user', (u) => u.banned && kick(u.id));
  // Yangi tanilgan ulanish: bloklangan bo'lsa yopiladi, eng eski ortiqcha oynalar ham.
  function admitted(ws) {
    const id = idOf(ws);
    if (!id || ws.checked === id) return;
    ws.checked = id;
    const mine = [...wss.clients].filter((x) => idOf(x) === id);
    for (const x of mine.slice(0, Math.max(0, mine.length - PER_USER))) x.terminate();
    db.getUser(id).then((u) => u?.banned && ws.terminate()).catch((e) => console.error('Ulanish tekshirilmadi:', e.message));
  }
  // false - shu soniyada juda ko'p yuborgan, xabar tashlanadi; to'xtamasa ulanish uziladi.
  function paced(ws) {
    const sec = Math.floor(Date.now() / 1000);
    ws.sent = ws.sentAt === sec ? ws.sent + 1 : 1;
    ws.sentAt = sec;
    if (ws.sent > PER_SECOND * 5) ws.terminate();
    return ws.sent <= PER_SECOND;
  }

  wss.on('connection', (ws) => {
    ws.alive = true;
    ws.since = Date.now();
    ws.on('pong', () => {
      ws.alive = true;
      const id = idOf(ws);
      if (id) friends.touch(id); // oyna ochiq ekan, do'stlariga "onlayn" ko'rinadi
    });
    ws.on('error', () => {});
    ws.on('close', () => {
      if (ws.userId) stream.closed(ws);
      if (ws.watch) eyes(ws.watch);
      if (ws.quits) return;
      if (ws.game) away.left(ws.game, ws.game.players[ws.color]);
      if (ws.party && !ws.party.left?.has(ws.seat)) away.left(ws.party, ws.seat);
    });
    ws.on('message', (raw) => {
      if (!paced(ws)) return;
      // Buzilgan xabar faqat o'zi bekor bo'ladi, serverni yiqitmaydi.
      try {
        onMessage(ws, raw);
        admitted(ws);
      } catch (e) {
        console.error('Notoʻgʻri xabar:', e);
      }
    });
  });

  function onMessage(ws, raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.d === 1) ws.thin = true;
    if (msg.t === 'again' || msg.t === 'search') {
      if (Date.now() - (ws.againAt || 0) < 700) return;
      ws.againAt = Date.now();
      again(ws, msg).catch((e) => console.error('Qayta oʻynash xatosi:', e.message));
      return;
    }
    if (msg.t === 'quick') {
      if (Date.now() - (ws.againAt || 0) < 700) return;
      ws.againAt = Date.now();
      quick(ws, msg).catch((e) => console.error('Tezkor oʻyin ochilmadi:', e.message));
      return;
    }
    if (ws.party) return partyMessage(ws, msg);
    if (!ws.game) {
      if (msg.t === 'party') return joinParty(ws, msg);
      if (msg.t === 'app') ws.userId ||= verifyInitData(msg.initData, token);
      else if (msg.t === 'watch' && !ws.watch) watch(ws, msg).catch((e) => console.error('Tomosha ochilmadi:', e.message));
      else if (msg.t === 'react' && ws.watch) cheer(ws, msg.emoji);
      else if (msg.t === 'savol' && Date.now() - (ws.askedAt || 0) > 300) {
        ws.askedAt = Date.now();
        openSavol(ws, msg).catch((e) => console.error('Savol ochilmadi:', e.message));
      } else if (msg.t === 'kunlik' && !ws.kunlik && Date.now() - (ws.askedAt || 0) > 300) {
        ws.askedAt = Date.now();
        openKunlik(ws, msg).catch((e) => console.error('Kunlik oʻyin ochilmadi:', e.message));
      } else if (msg.t === 'move' && ws.kunlik) kunlikMove(ws, String(msg.id)).catch((e) => console.error('Kunlik yurish xatosi:', e.message));
      else if (msg.t === 'resign' && ws.kunlik) kunlik.resign(ws.viewer, ws.kunlik).catch((e) => console.error('Kunlik oʻyin yopilmadi:', e.message));
      else if (msg.t === 'move' && ws.savol) savolMove(ws, String(msg.id)).catch((e) => console.error('Savol xatosi:', e.message));
      else if (msg.t === 'hint' && ws.savol && !(ws.savol.step % 2)) {
        ws.savol.say = `💡 ${ws.savol.q.hints[ws.savol.step / 2]}`;
        showSavol(ws);
      }
      else if (msg.t === 'cast' && ws.userId) stream.handle(ws, msg);
      else if (msg.t === 'local') {
        ws.opened = ws.openedAt === ws.sentAt ? ws.opened + 1 : 1; // butun oʻyin qayta hisoblanadi, shuning uchun soniyasiga 10 ta
        ws.openedAt = ws.sentAt;
        if (ws.opened <= 10) openLocal(ws, msg);
      }
      else if (ws.local && msg.t === 'move') {
        local.move(ws.local, msg.id);
        send(ws, { t: 'state', g: local.view(ws.local) });
      } else if (msg.t === 'join') join(ws, msg);
      return;
    }
    const { game: g, color } = ws;
    if (msg.t === 'move' && !games.move(g, color, msg.id)) send(ws, { t: 'state', g: games.view(g, color) });
    if (msg.t === 'resign') games.resign(g, color);
    if (msg.t === 'quit' && away.solo(g)) {
      ws.quits = true;
      away.quit(g, g.players[color]).then(() => send(ws, { t: 'left' })).catch((e) => console.error('Oʻyindan chiqmadi:', e.message));
    }
    if (msg.t === 'draw') games.offerDraw(g, color);
    if (msg.t === 'friend' && !g.robot && !ws.asked) {
      ws.asked = true;
      const rival = g.players[color === 'w' ? 'b' : 'w'];
      social.befriend(g.users[color], rival).then((text) => send(ws, { t: 'notice', text })).catch((e) => console.error('Doʻstlik soʻrovi ketmadi:', e.message));
    }
    if (msg.t === 'react' && Date.now() - (ws.reactAt || 0) > 700) {
      ws.reactAt = Date.now();
      games.react(g, color, msg.emoji).then((res) => tapped(ws, res, g, color, [...games.reactions(g), ...games.PHRASES])).catch((e) => console.error('Reaksiya xatosi:', e.message));
    }
    if (msg.t === 'pay' && !g.robot && Date.now() - (ws.payAt || 0) > 2000) {
      ws.payAt = Date.now();
      // Obuna kerak bo'lsa doskada to'lov oynasi ochiladi, aks holda sababi aytiladi.
      writeHelp(g, color)
        .then((reply) => send(ws, reply))
        .catch((e) => console.error('Yozish yordami ketmadi:', e.message));
    }
    if (msg.t === 'age' && !g.robot && Date.now() - (ws.ageAt || 0) > 700) {
      ws.ageAt = Date.now();
      setAge(g, color, msg.age).then((reply) => reply && send(ws, reply)).catch((e) => console.error('Yosh saqlanmadi:', e.message));
    }
    if (msg.t === 'visit') visit(ws, g, g.players[color], msg.yes === true);
    if (msg.t === 'permit') games.permit(g, color, msg.yes === true).catch((e) => console.error('Ruxsat xatosi:', e.message));
    if (msg.t === 'chat' && Date.now() - (ws.chatAt || 0) > 700) {
      ws.chatAt = Date.now();
      if (aloqa.leaks(`doska:${g.players[color]}`, msg.text)) send(ws, { t: 'notice', text: aloqa.TEXT });
      else games.say(g, color, msg.text).then((res) => res === 'limit' && tapped(ws, res, g, color)).catch((e) => console.error('Chat xatosi:', e.message));
    }
  }

  // Uzilib qolgan telefonlarni aniqlash.
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive || (!idOf(ws) && !ws.verified && !ws.again && Date.now() - ws.since > 60000)) { // kimligini aytmagan ulanish band qilib turmaydi
        ws.terminate();
        continue;
      }
      ws.alive = false;
      ws.ping();
    }
  }, 20000).unref();

  return server;
}

module.exports = { createServer, verifyInitData };
