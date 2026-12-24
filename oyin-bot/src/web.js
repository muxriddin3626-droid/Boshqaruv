// Mini App fayllari va doska uchun WebSocket.
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { WebSocketServer } = require('ws');
const games = require('./games');
const local = require('./local');
const avatar = require('./avatar');
const love = require('./love');
const party = require('./party');
const friends = require('./friends');
const stream = require('./stream');

const DIR = path.join(__dirname, '..', 'public');
const FILES = {
  '/app/': ['index.html', 'text/html; charset=utf-8'],
  '/app/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/app/pieces.js': ['pieces.js', 'text/javascript; charset=utf-8'],
  '/app/love': ['love.html', 'text/html; charset=utf-8'],
  '/app/club': ['club.html', 'text/html; charset=utf-8'],
  '/app/club.js': ['club.js', 'text/javascript; charset=utf-8'],
  '/app/club.css': ['club.css', 'text/css; charset=utf-8'],
  '/app/skins.css': ['skins.css', 'text/css; charset=utf-8'],
  '/app/how.js': ['how.js', 'text/javascript; charset=utf-8'],
  '/app/fx.js': ['fx.js', 'text/javascript; charset=utf-8'],
  '/app/party': ['party.html', 'text/html; charset=utf-8'],
  '/app/party.js': ['party.js', 'text/javascript; charset=utf-8'],
  '/app/p-durak.js': ['p-durak.js', 'text/javascript; charset=utf-8'],
  '/app/p-rang.js': ['p-rang.js', 'text/javascript; charset=utf-8'],
  '/app/p-ludo.js': ['p-ludo.js', 'text/javascript; charset=utf-8'],
  '/app/p-bilimdon.js': ['p-bilimdon.js', 'text/javascript; charset=utf-8'],
  '/app/p-mafiya.js': ['p-mafiya.js', 'text/javascript; charset=utf-8'],
  '/app/p-billiard.js': ['p-billiard.js', 'text/javascript; charset=utf-8'],
  '/app/pool-sim.js': ['pool-sim.js', 'text/javascript; charset=utf-8'],
  '/app/cards.js': ['cards.js', 'text/javascript; charset=utf-8'],
  '/app/table.js': ['table.js', 'text/javascript; charset=utf-8'],
  '/app/pay.js': ['pay.js', 'text/javascript; charset=utf-8'],
  '/app/love-app.js': ['love-app.js', 'text/javascript; charset=utf-8'],
  '/app/cast.js': ['cast.js', 'text/javascript; charset=utf-8'],
  '/app/voice.js': ['voice.js', 'text/javascript; charset=utf-8'],
  '/app/love.css': ['love.css', 'text/css; charset=utf-8'],
  '/app/style.css': ['style.css', 'text/css; charset=utf-8'],
};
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

function createServer({ token, webhook, loadPhoto, writeHelp, social }) {
  const servePhoto = photoServer(loadPhoto);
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
    const url = req.url.split('?')[0];
    if (req.method === 'POST' && url.startsWith('/api/')) return api(req, res, url.slice(5));
    if (req.method === 'POST') return webhook(req, res);
    const photo = url.match(/^\/app\/photo\/(\w+)\/([wb0-9])\/(\w+)$/);
    if (photo) return servePhoto(res, () => gamePhoto(photo[1], photo[2], photo[3]));
    const face = url.match(/^\/app\/face\/(\w+)\/(\w+)$/);
    if (face) return servePhoto(res, () => love.facePhoto(face[1], face[2]));
    const voice = url.match(/^\/app\/voice\/(\d+)\/(\w+)$/);
    if (voice) return serveVoice(res, () => love.voiceFile(Number(voice[1]), voice[2]));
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

  games.events.on('react', (g, from, emoji) => {
    for (const ws of wss.clients) if (ws.game === g) send(ws, { t: 'react', emoji, mine: ws.color === from });
  });

  // Tanishuv ilovasi ochiq turganlarga o'yin boshlanganini bildirish.
  games.events.on('start', (g) => {
    for (const id of Object.values(g.players)) push(id, { t: 'game', id: g.id });
  });

  // ---------- Davra stollari ----------

  const online = (t, i) => [...wss.clients].some((ws) => ws.party === t && ws.seat === t.seats[i] && ws.readyState === 1);
  const partyState = (ws) => {
    const i = party.seatOf(ws.party, ws.seat);
    if (i < 0 || ws.party.left?.has(ws.seat)) return send(ws, { t: 'left' });
    if (ws.party.status === 'cancelled') return send(ws, { t: 'error', text: 'Stol yopildi.' });
    return send(ws, { t: 'party', g: party.view(ws.party, i) });
  };
  party.events.on('update', (t) => {
    for (const ws of wss.clients) if (ws.party === t) partyState(ws);
  });
  party.events.on('say', (t, from, text) => {
    for (const ws of wss.clients) if (ws.party === t) send(ws, { t: 'say', seat: from, text });
  });
  party.events.on('react', (t, from, emoji) => {
    for (const ws of wss.clients) if (ws.party === t) send(ws, { t: 'react', emoji, seat: from });
  });

  function partyMessage(ws, msg) {
    const t = ws.party;
    const i = party.seatOf(t, ws.seat);
    if (i < 0 || t.left?.has(ws.seat)) return;
    if (msg.t === 'move' && !party.move(t, i, msg.id)) partyState(ws);
    if (msg.t === 'fill' && i === 0) party.fill(t).catch((e) => console.error('Stol toʻlmadi:', e.message));
    if (msg.t === 'leave') party.leave(ws.seat).then(() => partyState(ws)).catch((e) => console.error('Stoldan chiqmadi:', e.message));
    if (msg.t === 'chat' && Date.now() - (ws.chatAt || 0) > 700) {
      ws.chatAt = Date.now();
      party.say(t, i, msg.text);
    }
    if (msg.t === 'react' && Date.now() - (ws.reactAt || 0) > 700) {
      ws.reactAt = Date.now();
      party.react(t, i, msg.emoji);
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
    return partyState(ws);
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

  wss.on('connection', (ws) => {
    ws.alive = true;
    ws.on('pong', () => {
      ws.alive = true;
      const id = ws.userId || ws.seat || ws.game?.players[ws.color];
      if (id) friends.touch(id); // oyna ochiq ekan, do'stlariga "onlayn" ko'rinadi
    });
    ws.on('error', () => {});
    ws.on('close', () => ws.userId && stream.closed(ws));
    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      if (ws.party) return partyMessage(ws, msg);
      if (!ws.game) {
        if (msg.t === 'party') return joinParty(ws, msg);
        if (msg.t === 'app') ws.userId ||= verifyInitData(msg.initData, token);
        else if (msg.t === 'cast' && ws.userId) stream.handle(ws, msg);
        else if (msg.t === 'local') openLocal(ws, msg);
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
      if (msg.t === 'friend' && !g.robot && !ws.asked) {
        ws.asked = true;
        const rival = g.players[color === 'w' ? 'b' : 'w'];
        social.befriend(g.users[color], rival).then((text) => send(ws, { t: 'notice', text })).catch((e) => console.error('Doʻstlik soʻrovi ketmadi:', e.message));
      }
      if (msg.t === 'react' && Date.now() - (ws.reactAt || 0) > 700) {
        ws.reactAt = Date.now();
        games.react(g, color, msg.emoji);
      }
      if (msg.t === 'pay' && !g.robot && Date.now() - (ws.payAt || 0) > 2000) {
        ws.payAt = Date.now();
        // Obuna kerak bo'lsa doskada to'lov oynasi ochiladi, aks holda sababi aytiladi.
        writeHelp(g, color)
          .then((text) => send(ws, text ? { t: 'notice', text } : { t: 'pay' }))
          .catch((e) => console.error('Yozish yordami ketmadi:', e.message));
      }
      if (msg.t === 'chat' && Date.now() - (ws.chatAt || 0) > 700) {
        ws.chatAt = Date.now();
        games.say(g, color, msg.text).catch((e) => console.error('Chat xatosi:', e.message));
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
