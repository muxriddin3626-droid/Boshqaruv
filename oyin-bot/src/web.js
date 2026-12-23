// Mini App fayllari va doska uchun WebSocket.
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { WebSocketServer } = require('ws');
const games = require('./games');
const local = require('./local');
const avatar = require('./avatar');

const DIR = path.join(__dirname, '..', 'public');
const FILES = {
  '/app/': ['index.html', 'text/html; charset=utf-8'],
  '/app/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/app/pieces.js': ['pieces.js', 'text/javascript; charset=utf-8'],
  '/app/style.css': ['style.css', 'text/css; charset=utf-8'],
};
const MAX_AGE_S = 24 * 60 * 60;

// Telegram imzosini tekshiradi va foydalanuvchi ID sini qaytaradi (yoki null).
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
function verifyInitData(initData, token, now = Date.now()) {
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
    return JSON.parse(params.get('user')).id || null;
  } catch {
    return null;
  }
}

// loadPhoto(file_id) -> Buffer. Telegram havolasida bot tokeni bor, shuning
// uchun rasm brauzerga faqat shu server orqali beriladi.
function photoServer(loadPhoto) {
  const cache = new Map();
  return async (res, gameId, color, sig) => {
    const g = games.get(gameId);
    const id = g && sig === avatar.sign(gameId, color) && avatar.photoOf(g, color);
    try {
      if (!id) throw new Error("rasm yo'q");
      if (!cache.has(id)) {
        if (cache.size >= 50) cache.delete(cache.keys().next().value);
        cache.set(id, loadPhoto(id));
      }
      const body = await cache.get(id);
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=3600' });
      res.end(body);
    } catch {
      if (id) cache.delete(id);
      res.writeHead(404);
      res.end();
    }
  };
}

function createServer({ token, webhook, loadPhoto, offerSub }) {
  const servePhoto = photoServer(loadPhoto);
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    if (req.method === 'POST') return webhook(req, res);
    const photo = url.match(/^\/app\/photo\/(\w+)\/([wb])\/(\w+)$/);
    if (photo) return servePhoto(res, photo[1], photo[2], photo[3]);
    const file = FILES[url];
    if (file) {
      res.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-cache' });
      return fs.createReadStream(path.join(DIR, file[0])).pipe(res);
    }
    res.writeHead(url === '/' ? 200 : 404, { 'Content-Type': 'text/plain' });
    return res.end(url === '/' ? 'ok' : 'not found');
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32768 });
  const send = (ws, data) => ws.readyState === 1 && ws.send(JSON.stringify(data));

  games.events.on('update', (g) => {
    for (const ws of wss.clients) if (ws.game === g) send(ws, { t: 'state', g: games.view(g, ws.color) });
  });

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

  wss.on('connection', (ws) => {
    ws.alive = true;
    ws.on('pong', () => (ws.alive = true));
    ws.on('error', () => {});
    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      if (!ws.game) {
        if (msg.t === 'local') openLocal(ws, msg);
        else if (ws.local && msg.t === 'move') {
          local.move(ws.local, msg.id);
          send(ws, { t: 'state', g: local.view(ws.local) });
        } else if (msg.t === 'join') join(ws, msg);
        return;
      }
      const { game: g, color } = ws;
      if (msg.t === 'move' && !games.move(g, color, msg.id)) send(ws, { t: 'state', g: games.view(g, color) });
      if (msg.t === 'resign') games.resign(g, color);
      if (msg.t === 'draw') games.offerDraw(g, color);
      if (msg.t === 'pay' && g.freeChat && Date.now() - (ws.payAt || 0) > 2000) {
        ws.payAt = Date.now();
        // Karta raqami va chek yuborish - bot suhbatida.
        offerSub(g.players[color])
          .then((ok) => send(ws, { t: 'notice', text: ok ? "Karta raqami botga yuborildi. To'lab, chekni o'sha yerga yuboring." : "Botga xabar yuborib bo'lmadi. Botda Profil bo'limidan obuna oling." }))
          .catch((e) => console.error('Obuna taklifi ketmadi:', e.message));
      }
      if (msg.t === 'chat' && Date.now() - (ws.chatAt || 0) > 700) {
        ws.chatAt = Date.now();
        games.say(g, color, msg.text);
      }
    });
  });

  // Uzilib qolgan telefonlarni aniqlash.
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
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
