// Botni to'liq ishga tushiradi: soxta Telegram API + haqiqiy webhook va WebSocket.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { WebSocket } = require('ws');

const TOKEN = '123:TEST';
const ADMIN = 900;
const sent = [];
let dropFiles = 0;
let hook = null;
let child;
let port;
let api;
let update = 1;

const edits = [];
const left = new Set(); // botni bloklagan odamlar
// Telegram buzuq HTML xabarni butunlay rad etadi, shuning uchun har bir yuborilgan matn tekshiriladi.
const broken = [];
function checkHtml(body) {
  const text = body.text || body.caption || '';
  const tags = [...text.matchAll(/<(\/?)([a-z]+)([^>]*)>/g)];
  const open = [];
  let bad = body.parse_mode !== 'HTML' && /<\/?(b|i|blockquote|code|a)\b/.test(text);
  if (body.parse_mode === 'HTML') {
    if (/<(?!\/?(b|i|code|a|blockquote)\b)/.test(text)) bad = true;
    for (const [, end, tag] of tags) {
      if (end) bad ||= open.pop() !== tag;
      else if (tag === 'blockquote' && open.includes(tag)) bad = true;
      else open.push(tag);
    }
    bad ||= open.length > 0;
  }
  if (body.caption && body.caption.replace(/<[^>]+>/g, '').length > 1024) bad = true;
  if (bad) broken.push(text);
}
const until = async (fn, what, tries = 200) => {
  for (let i = 0; i < tries; i++) {
    const v = fn();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`Kutilgan hodisa bo'lmadi: ${what}`);
};
const last = (id) => sent.filter((m) => m.chat_id === id).at(-1);
const lastText = (id) => last(id)?.text || last(id)?.caption || '';
const saw = (id, re) => until(() => sent.find((m) => m.chat_id === id && re.test(m.text || m.caption || '')), `${id} ${re}`);
const button = (m, re) => m.reply_markup.inline_keyboard.flat().find((b) => re.test(b.text));

async function post(body) {
  const res = await fetch(`http://localhost:${port}${hook.path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': hook.secret || '' },
    body: JSON.stringify({ update_id: update++, ...body }),
  });
  assert.equal(res.status, 200);
}
const who = (id) => ({ from: { id, first_name: `U<${id}>`, username: id % 2 ? `user${id}` : undefined }, chat: { id, type: 'private' } });
const msg = (id, text, extra = {}) =>
  post({ message: { message_id: update, date: 1, ...who(id), text, ...(text?.startsWith('/') ? { entities: [{ type: 'bot_command', offset: 0, length: text.split(' ')[0].length }] } : {}), ...extra } });
const press = (id, data) =>
  post({ callback_query: { id: String(update), from: who(id).from, chat_instance: '1', data, message: { message_id: 1, date: 1, chat: who(id).chat, text: 'x' } } });

function initData(id) {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id }) });
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const text = [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  p.set('hash', crypto.createHmac('sha256', secret).update(text).digest('hex'));
  return p.toString();
}
async function board(id, game, data = initData(id)) {
  const ws = new WebSocket(`ws://localhost:${port}/ws`);
  const c = { ws, state: null, error: null, send: (m) => ws.send(JSON.stringify(m)) };
  ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    if (m.t === 'state') c.state = m.g;
    else if (m.t === 'notice') c.notice = m.text;
    else if (m.t === 'age') c.age = m;
    else if (m.t === 'pay') c.payOpen = true;
    else if (m.t === 'react') (c.reacts ||= []).push(m);
    else if (['next', 'again', 'wait', 'refused'].includes(m.t)) c[m.t] = m;
    else c.error = m.text;
  });
  await new Promise((r) => ws.on('open', r));
  c.send({ t: 'join', game, initData: data });
  await until(() => c.state || c.error, 'doska');
  return c;
}
const gameIdOf = (m) => new URL(m.reply_markup.inline_keyboard[0][0].web_app.url).searchParams.get('game');

const dbPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
// "Birga oʻynaymiz" vaqti testga toʻgʻri kelmasin: u paytda oddiy takliflar bormaydi.
const later = new Date(Date.now() + 17 * 3600e3).toISOString().slice(11, 16);
async function boot(extra = {}) {
  child = spawn('node', [path.join(__dirname, '../src/index.js')], {
    env: {
      ...process.env, BOT_TOKEN: TOKEN, BOT_RATE: '100000', PUBLIC_URL: 'https://bot.test', ADMIN_IDS: String(ADMIN), FREE_MSGS: '1', ROBOT_PACE: '0.05', SWAP_MS: '0', RATING_MS: '0', GATHER_START: later, PORT: String(port),
      DB_PATH: dbPath, TURSO_DATABASE_URL: '', TELEGRAM_API_ROOT: `http://localhost:${api.address().port}`, ...extra,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((r) => child.stdout.on('data', (d) => /ishga tushdi/.test(d) && r()));
}
const stop = () => new Promise((r) => { child.on('exit', r); child.kill('SIGKILL'); });

test.before(async () => {
  api = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const multipart = /multipart/.test(req.headers['content-type']);
    if (multipart) assert.ok(Number(req.headers['content-length']) > 0, 'fayl hajmi aytiladi');
    if (multipart && dropFiles > 0) return dropFiles--, req.socket.destroy(); // Telegram aloqani uzdi
    const body = raw && !multipart ? JSON.parse(raw) : {};
    if (req.url.startsWith('/file/')) return res.end(`JPEG:${req.url.split('/').pop()}`);
    const method = req.url.split('/').pop();
    if (method === 'setWebhook') hook = { path: new URL(body.url).pathname, secret: body.secret_token };
    if (body.text || body.caption) checkHtml(body);
    if (left.has(body.chat_id)) {
      res.statusCode = 403;
      return res.end(JSON.stringify({ ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' }));
    }
    if (method === 'editMessageText') edits.push(body);
    if (method === 'sendMessage' || method === 'sendPhoto' || method === 'copyMessage' || method === 'sendDocument' || method === 'sendMediaGroup') sent.push(body);
    const result = multipart ? { message_id: 7, photo: [{ file_id: 'yuklangan' }], document: { file_id: 'yuklangan-pdf' } } : method === 'getMe' ? { id: 1, is_bot: true, first_name: 'B', username: 'oyin_test_bot' } : method === 'getFile' ? { file_id: body.file_id, file_path: `photos/${body.file_id}` } : { message_id: 1 };
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: true, result }));
  });
  await new Promise((r) => api.listen(0, r));
  const probe = http.createServer().listen(0);
  port = probe.address().port;
  await new Promise((r) => probe.close(r));
  await boot();
});
test.after(async () => {
  assert.deepEqual(broken, [], 'buzuq xabarlar');
  await stop();
  api.closeAllConnections();
  api.close();
});

async function startGame(a, b, label) {
  await msg(a, label);
  await msg(b, label);
  const id = gameIdOf(await until(() => /Raqib topildi/.test(lastText(a)) && last(a), 'raqib'));
  const [x, y] = [await board(a, id), await board(b, id)];
  await until(() => x.state.status === 'active' && y.state.status === 'active', 'boshlanish');
  return { id, w: x.state.me === 'w' ? x : y, b: x.state.me === 'w' ? y : x, wId: x.state.me === 'w' ? a : b, bId: x.state.me === 'w' ? b : a };
}
async function move(me, id) {
  await until(() => me.state.moves.length, `navbat ${id}`); // raqibning yurishi yetib kelsin
  const n = String(me.state.board);
  me.send({ t: 'move', id });
  await until(() => String(me.state.board) !== n, `yurish ${id}`);
}

test("shaxmat: raqib topish, o'yin, restart, mat, reyting va revansh", async () => {
  await msg(1, '/start');
  let g = await startGame(1, 2, '♟ Shaxmat');

  // begona odam va soxta imzo kira olmaydi
  assert.ok((await board(3, g.id)).error);
  assert.ok((await board(1, g.id, initData(1).replace('%22id%22%3A1', '%22id%22%3A2'))).error);

  await move(g.w, '52-36');
  await until(() => g.b.state.moves.length, 'raqibga navbat');
  assert.equal(g.b.state.moves.length, 20);
  g.w.send({ t: 'move', id: '51-35' }); // navbatsiz yurish
  g.w.send({ t: 'chat', text: 'erkin matn' }); // anketasiz - faqat tayyor iboralar
  await new Promise((r) => setTimeout(r, 800));
  g.w.send({ t: 'chat', text: 'Salom! 👋' });
  await until(() => g.b.state.chat.length, 'chat');
  assert.equal(g.b.state.chat[0].text, 'Salom! 👋');
  assert.equal(g.b.state.chat.length, 1);
  assert.equal(g.b.state.board[35], '');

  await stop();
  await boot();
  g = { ...g, w: await board(g.wId, g.id), b: await board(g.bId, g.id) };
  assert.equal(g.w.state.board[36], 'wp');

  for (const [side, id] of [['b', '12-28'], ['w', '61-34'], ['b', '1-18'], ['w', '59-31'], ['b', '6-21'], ['w', '31-13']]) await move(g[side], id);
  await until(() => g.b.state.delta, 'reyting');
  assert.deepEqual([g.b.state.winner, g.b.state.reason, g.b.state.delta], ['w', 'mat', { w: 16, b: -16 }]);
  await saw(g.wId, /yutdingiz/);
  await saw(g.bId, /yutqazdingiz/);

  await press(1, `rm:${g.id}`);
  await saw(2, /revansh soʻrayapti/);
  await press(2, `rm:${g.id}`);
  const re = await until(() => /Raqib topildi/.test(lastText(2)) && last(2), 'revansh');
  assert.notEqual(gameIdOf(re), g.id);
  await msg(1, '♟ Shaxmat');
  assert.match(lastText(1), /tugallanmagan/);
  const c = await board(1, gameIdOf(re));
  c.send({ t: 'resign' });
  await saw(1, /bekor qilindi/);
});

test('qayta oʻynash: doskaning oʻzida, odam va robot bilan', async () => {
  const g = await startGame(471, 472, '🔴 Toʻrtta qator');
  g.w.send({ t: 'again' }); // o'yin tugamagan - hech narsa bo'lmaydi
  for (const c of ['w', 'b', 'w']) {
    await until(() => g[c].state.moves.length, 'navbat');
    g[c].send({ t: 'move', id: g[c].state.moves[0].id });
    await until(() => !g[c].state.moves.length, 'yurish');
  }
  g.b.send({ t: 'resign' });
  await until(() => g.w.state.status === 'done' && g.b.state.status === 'done', 'tugadi');
  await saw(g.bId, /yutqazdingiz/);
  await new Promise((r) => setTimeout(r, 720));
  assert.equal(g.w.next, undefined);

  g.w.send({ t: 'again' });
  await until(() => g.w.wait && g.b.again, 'taklif');
  const n = sent.length;
  g.b.send({ t: 'again' });
  await until(() => g.w.next && g.b.next, 'yangi oʻyin');
  assert.equal(g.w.next.game, g.b.next.game);
  assert.notEqual(g.w.next.game, g.id);
  assert.equal(sent.slice(n).filter((m) => [471, 472].includes(m.chat_id) && /topildi/.test(m.text)).length, 0, 'ilovadagilarga ortiqcha xabar yoʻq');
  const [x, y] = [await board(471, g.w.next.game), await board(472, g.w.next.game)];
  x.send({ t: 'resign' });
  await until(() => y.state.status === 'cancelled', 'bekor');

  // raqib doskani yopib ketgan: taklif botga boradi, suhbatda rozi bo'lsa ilovadagi odam o'tadi
  y.ws.close();
  for (const side of [g.w, g.b]) side.ws.close();
  await new Promise((r) => setTimeout(r, 100));
  x.send({ t: 'again' });
  await saw(472, /revansh soʻrayapti/);
  await press(472, `rm:${g.w.next.game}`);
  await until(() => x.next, 'oʻtish');
  const z = await board(471, x.next.game);
  z.send({ t: 'resign' });
  await until(() => z.state.status === 'cancelled', 'bekor');

  // boshqa raqib: navbatga turadi, odam chiqishi bilan o'tadi
  z.send({ t: 'search' });
  await until(() => z.wait?.what === 'search', 'qidiruv');
  await msg(473, '🔴 Toʻrtta qator');
  await until(() => z.next, 'yangi raqib');
  (await board(473, z.next.game)).send({ t: 'resign' });

  await msg(474, '⚫ Shashka');
  await press(474, button(last(474), /Kuchli/).callback_data);
  const r = await board(474, gameIdOf(await saw(474, /🤖.*kompyuter raqib/)));
  r.send({ t: 'resign' });
  await until(() => r.state.status === 'cancelled', 'bekor');
  r.send({ t: 'again' });
  await until(() => r.next, 'robot darhol rozi');
  (await board(474, r.next.game)).send({ t: 'resign' });
});

test('jumboq, ulashish va chaqiruv havolasi, krokodil', async () => {
  const call = async (id, name, body = {}, headers = {}) => {
    const file = Buffer.isBuffer(body);
    const res = await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': initData(id), ...headers }, body: file ? body : JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  await msg(481, '/start');
  await msg(481, '♟ Kunlik jumboq');
  await saw(481, /Bitta yurishda mot/);
  const p = await call(481, 'puzzle');
  assert.equal(p.board.length, 64);
  assert.ok(!('answer' in p));
  let solved;
  for (const m of p.moves) {
    await new Promise((r) => setTimeout(r, 75));
    solved = await call(481, 'solve', { move: m.id });
    if (solved.got.ok) break;
  }
  assert.ok(solved.got.ok && solved.puzzle.solved && solved.total === solved.got.coins);
  assert.equal((await call(481, 'solve', { move: p.moves[0].id })).status, 400);

  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(500)]);
  await new Promise((r) => setTimeout(r, 1000));
  const card = await call(481, 'card', jpg, { 'X-Kind': 'four' });
  assert.match(card.photo, /^https:\/\/bot\.test\/app\/card\/\w+\.jpg$/);
  const pic = await fetch(`http://localhost:${port}${new URL(card.photo).pathname}`);
  assert.deepEqual([pic.status, pic.headers.get('content-type'), (await pic.arrayBuffer()).byteLength], [200, 'image/jpeg', 503]);
  assert.equal((await fetch(`http://localhost:${port}/app/card/yoq.jpg`)).status, 404);
  const code = new URL(card.link).searchParams.get('start');
  await msg(481, `/start ${code}`);
  await saw(481, /sizning havolangiz/);
  await msg(482, `/start ${code}`);
  await saw(482, /chaqiruv yuborildi/);
  await press(481, button(await saw(481, /natijangizni koʻrib/), /Oʻynaymiz/).callback_data);
  await saw(482, /Raqib topildi/);
  (await board(482, gameIdOf(last(482)))).send({ t: 'resign' });
  await saw(481, /bekor qilindi/);
  await msg(483, '/start c_buzuq_four');
  assert.match(lastText(483), /Oʻyinni tanlang/);

  await press(483, 'pt:krokodil:3:1');
  await saw(483, /18 yoshdan ochiq/);
  await press(483, 'pt:krokodil:3:0');
  const id = (await saw(483, /start=p_(\w+)/)).text.match(/start=p_(\w+)/)[1];
  for (const u of [484, 485]) await msg(u, `/start p_${id}`);
  const c = [];
  for (const u of [483, 484, 485]) {
    const x = { ws: new WebSocket(`ws://localhost:${port}/ws`), g: null, ink: [], send: (m) => x.ws.send(JSON.stringify(m)) };
    x.ws.on('message', (raw) => {
      const m = JSON.parse(raw);
      if (m.t === 'party') x.g = m.g;
      if (m.t === 'ink') x.ink.push(m.op || m.all);
    });
    await new Promise((r) => x.ws.on('open', r));
    x.send({ t: 'party', id, initData: initData(u) });
    await until(() => x.g, 'stol');
    c.push(x);
  }
  const artist = await until(() => c.find((x) => x.g.choices), 'soʻz tanlash');
  const rest = c.filter((x) => x !== artist);
  const word = artist.g.choices[0];
  artist.send({ t: 'move', id: '0' });
  await until(() => rest.every((x) => x.g.phase === 'draw' && x.g.word === null) && artist.g.word === word, 'chizish');
  artist.send({ t: 'ink', op: ['+', 3, 1, 10, 10, 20, 20] });
  await until(() => rest.every((x) => x.ink.some((op) => op[0] === '+')), 'chiziq yetdi');
  assert.ok(!artist.ink.some((op) => op[0] === '+'));
  rest[0].send({ t: 'move', id: 'gyoqyoq' });
  await until(() => rest[1].g.seats[rest[0].g.me].tries === 1, 'xato javob');
  assert.ok(!JSON.stringify(rest[1].g).includes('yoqyoq'), 'yozgani boshqalarga koʻrinmaydi');
  for (const x of rest) x.send({ t: 'move', id: `g${word.toUpperCase()}` });
  await until(() => c.every((x) => x.g.phase === 'show' && x.g.word === word), 'topildi');
  const seat = artist.g.me;
  assert.equal((await call(483 + c.indexOf(rest[0]), 'reportdraw', jpg, { 'X-Table': id, 'X-Seat': String(seat) })).status, 200);
  await saw(ADMIN, /Krokodil rasmi/);
  for (const u of [483, 484, 485]) await press(u, 'ptleave');
});

test("do'st havolasi va shashkada durang", async () => {
  await press(11, 'inv:checkers');
  const code = lastText(11).match(/start=(g_\w+)/)[1];
  await msg(11, `/start ${code}`);
  assert.match(lastText(11), /sizning taklifingiz/);
  await msg(12, `/start ${code}`);
  await saw(12, /Raqib topildi/);
  await msg(13, `/start ${code}`);
  assert.match(lastText(13), /eskirgan/);
  const id = gameIdOf(last(12));
  const [x, y] = [await board(11, id), await board(12, id)];
  await until(() => y.state.status === 'active' && x.state.status === 'active', 'start');
  const [w, b] = x.state.me === 'w' ? [x, y] : [y, x];
  assert.equal(w.state.moves.length, 7);
  await move(w, w.state.moves[0].id);
  await until(() => b.state.moves.length, 'navbat');
  await move(b, b.state.moves[0].id);
  w.send({ t: 'draw' });
  await until(() => b.state.drawFrom === 'w', 'taklif');
  b.send({ t: 'draw' });
  await saw(11, /Durang/);
});

test('robot bilan oʻynayotganga jonli raqib taklif qilinadi: yoʻq desa qoladi, ha desa 0 dan', async () => {
  await msg(475, '⚫ Shashka');
  await press(475, button(last(475), /Kuchli/).callback_data);
  const h = await board(475, gameIdOf(await saw(475, /🤖.*kompyuter raqib/)));
  await until(() => h.state.status === 'active', 'boshlanish');
  assert.equal(h.state.visit, false);
  await msg(476, '♟ Shaxmat'); // boshqa oʻyin: bezovta qilinmaydi
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(h.state.visit, false);
  await press(476, 'stop');
  await msg(476, '⚫ Shashka');
  await until(() => h.state.visit, 'jonli raqib');
  await press(476, 'stop');
  await until(() => !h.state.visit, 'ketdi');
  await msg(476, '⚫ Shashka');
  await until(() => h.state.visit, 'qayta keldi');
  await until(() => h.state.moves.length, 'navbat');
  await move(h, h.state.moves[0].id);
  const n = sent.length;
  h.send({ t: 'visit', yes: true });
  await until(() => h.next, 'yangi doska');
  const [x, y] = [await board(475, h.next.game), await board(476, h.next.game)];
  assert.deepEqual([x.state.robot, x.state.last ?? null, x.state.visit], [false, null, false]);
  assert.match((await until(() => sent.slice(n).find((m) => m.chat_id === 476 && /Raqib topildi/.test(m.text)), 'xabar')).text, /U&lt;475&gt;/);
  assert.ok(!sent.slice(n).some((m) => m.chat_id === 475 && /bekor|yutqazdingiz/.test(m.text)), 'robot oʻyini jim yopiladi');
  x.send({ t: 'resign' });
  await until(() => y.state.status === 'cancelled', 'bekor');

  // "Robot bilan qolaman": shu oʻyinda boshqa soʻralmaydi
  await press(475, 'bot:checkers:easy');
  const k = await board(475, gameIdOf(await until(() => sent.slice(n).find((m) => m.chat_id === 475 && /kompyuter raqib,/.test(m.text)), 'robot')));
  await msg(476, '⚫ Shashka');
  await until(() => k.state.visit, 'taklif');
  k.send({ t: 'visit', yes: false });
  await until(() => !k.state.visit, 'yoʻq');
  await press(476, 'stop');
  await msg(476, '⚫ Shashka');
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(k.state.visit, false);
  assert.equal(k.state.status, 'active');
  await press(476, 'stop');
  k.send({ t: 'resign' });
  await until(() => ['cancelled', 'done'].includes(k.state.status), 'tugadi');
});
test('stolda robot bilan oʻynayotganga ham jonli raqib taklif qilinadi: yoʻq desa qoladi, ha desa 0 dan', async () => {
  const open = async (user, id) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    const c = { ws, g: null, next: null, send: (m) => ws.send(JSON.stringify(m)) };
    ws.on('message', (raw) => {
      const m = JSON.parse(raw);
      if (m.t === 'party') c.g = m.g;
      if (m.t === 'next') c.next = m;
    });
    await new Promise((r) => ws.on('open', r));
    c.send({ t: 'party', id, initData: initData(user) });
    await until(() => c.g, 'stol');
    return c;
  };
  const idOf = (m) => m.reply_markup.inline_keyboard.flat().map((b) => b.web_app?.url).filter(Boolean).map((u) => new URL(u).searchParams.get('id'))[0];
  const seat = async (user, data) => {
    const n = sent.length;
    await press(user, data);
    return open(user, idOf(await until(() => sent.slice(n).find((m) => m.chat_id === user && m.reply_markup?.inline_keyboard && idOf(m)), 'stol xabari')));
  };
  const alone = async (kind) => {
    const c = await seat(475, `pt:${kind}:2:1`);
    c.send({ t: 'fill' });
    await until(() => c.g.status === 'active', 'robot bilan');
    assert.equal(c.g.visit, false);
    return c;
  };
  const h = await alone('kubik');
  const v = await seat(476, 'pt:kubik:2:1');
  await until(() => h.g.visit, 'taklif');
  h.send({ t: 'visit', yes: false });
  await until(() => !h.g.visit, 'yoʻq');
  assert.deepEqual([h.g.status, v.g.status], ['active', 'open']);
  await press(476, 'ptleave');
  await press(475, 'ptleave');

  const k = await alone('kubik');
  const w = await seat(476, 'pt:kubik:2:1');
  await until(() => k.g.visit, 'taklif');
  await press(476, 'ptleave');
  await until(() => !k.g.visit, 'ketdi');
  const x = await seat(476, 'pt:kubik:2:1');
  await until(() => k.g.visit, 'yana keldi');
  const n = sent.length;
  k.send({ t: 'visit', yes: true });
  await until(() => k.next && x.g.status === 'active', 'ulandi');
  assert.match(k.next.came, /U<476>/);
  const y = await open(475, k.next.party);
  assert.deepEqual([y.g.seats.some((s) => /🤖/.test(s.name)), y.g.seats.map((s) => s.score), y.g.visit], [false, [0, 0], false]);
  assert.ok(!sent.slice(n).some((m) => m.chat_id === 475), 'ortiqcha xabar yoʻq');
  for (const c of [h, v, k, w, x, y]) c.ws.close();
  for (const u of [475, 476]) await press(u, 'ptleave');
});
test('robot: darhol tanlash, restartdan keyin davom etish va odam topilmaganda qo‘shilish', async () => {
  await msg(41, '⚫ Shashka');
  await press(41, button(last(41), /Kuchli/).callback_data);
  const id = gameIdOf(await saw(41, /🤖.*kompyuter raqib/));
  let c = await board(41, id);
  const myMove = async () => {
    await until(() => c.state.moves.length, 'navbat');
    await move(c, c.state.moves[0].id);
  };
  await myMove();
  await stop(); // robot o'ylayotgan paytda
  await boot();
  c = await board(41, id);
  await myMove();
  await until(() => c.state.moves.length, 'robot yurishi');
  c.send({ t: 'resign' });
  const end = await saw(41, /yutqazdingiz/);
  assert.doesNotMatch(end.text, /Reyting/);
  assert.equal(c.state.delta, null);
  const n = sent.length;
  await press(41, `rm:${id}`);
  await until(() => sent.slice(n).some((m) => /kompyuter raqib,/.test(m.text)), 'robot revansh');
  (await board(41, gameIdOf(last(41)))).send({ t: 'resign' });
  await saw(41, /bekor qilindi/);

  await msg(42, '♟ Shaxmat');
  const { createClient } = require('@libsql/client');
  const client = createClient({ url: `file:${dbPath}` });
  await client.execute('UPDATE oyin_queue SET since = 0 WHERE user_id = 42');
  client.close();
  const auto = await until(() => sent.find((m) => m.chat_id === 42 && /jonli raqib topilmadi/.test(m.text)), 'avto robot', 400);
  const d = await board(42, gameIdOf(auto));
  assert.equal(d.state.status, 'active');
  await msg(42, '🏆 Reyting');
  assert.doesNotMatch(lastText(42), /🤖|&lt;41&gt;/);
});

test("to'rtta qator: onlayn o'yin va reyting", async () => {
  const g = await startGame(51, 52, '🔴 Toʻrtta qator');
  assert.equal(g.w.state.clock.b, 180000);
  for (const [side, col] of [['w', '0'], ['b', '1'], ['w', '0'], ['b', '1'], ['w', '0'], ['b', '1'], ['w', '0']]) {
    await until(() => g[side].state.moves.length, 'navbat');
    await move(g[side], col);
  }
  assert.match((await saw(g.wId, /yutdingiz/)).text, /toʻrtta qator yigʻildi[^]*\+16/);
  await msg(51, '🏆 Reyting');
  assert.match(lastText(51), /Toʻrtta qator<\/b>\n<blockquote>🥇 U&lt;5[12]&gt; - <b>1216<\/b>/);
});

test("tugallanmagan o'yin boshqasini to'smaydi: tugatib, yangisini boshlash", async () => {
  await press(57, 'bot:chess:easy');
  const first = await until(() => last(57)?.reply_markup?.inline_keyboard && last(57), 'shaxmat');
  assert.match(button(first, /doskani ochish/).text, /Shaxmat/);
  await msg(57, '🎲 Nardi');
  assert.match(lastText(57), /tugallanmagan oʻyin bor: ♟ Shaxmat/);
  const quit = button(last(57), /Tugatish/).callback_data;
  await press(57, quit);
  await saw(57, /bekor qilindi/);
  await press(57, 'bot:nardi:easy');
  await until(() => /Nardi/.test(lastText(57)), 'nardi');
  assert.match(button(last(57), /doskani ochish/).text, /Nardi/);
  await press(57, quit);
  assert.match(lastText(57), /allaqachon tugagan/);
  await msg(57, '♟ Shaxmat');
  assert.match(lastText(57), /oʻyin bor: 🎲 Nardi/);
});

test('doskadagi rasm: figura, 18+ rasm va himoyalangan havola', async () => {
  const photo = { photo: [{ file_id: 'kichik', width: 90 }, { file_id: 'orta', width: 320 }, { file_id: 'katta', width: 1280 }] };
  const setPhoto = async (id, age) => {
    await msg(id, '👤 Profil');
    await press(id, button(last(id), /Doskadagi rasm/).callback_data);
    await press(id, button(last(id), /Rasm qoʻyish/).callback_data);
    await msg(id, String(age));
    if (age >= 18) await msg(id, undefined, photo);
  };
  await setPhoto(91, 25);
  assert.match(lastText(91), /Rasm qoʻyildi/);
  await setPhoto(92, 15);
  assert.match(lastText(92), /18 yoshdan/);
  await press(92, 'fig:f');

  const face = (c, id) => Object.values(c.state.players).find((p) => p.name === `U<${id}>`);
  let g = await startGame(91, 92, '🔴 Toʻrtta qator');
  assert.deepEqual([face(g.w, 91).photo, face(g.w, 91).figure], [null, 'm'], '18 ga toʻlmaganga rasm koʻrinmaydi');
  assert.equal(face(g.w, 92).figure, 'f');
  g.w.send({ t: 'resign' });
  await saw(91, /bekor qilindi/);

  await setPhoto(93, 30);
  g = await startGame(91, 93, '🔴 Toʻrtta qator');
  const url = face(g.b, 91).photo;
  const get = (u) => fetch(`http://localhost:${port}/app/${u}`);
  const res = await get(url);
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.equal(await res.text(), 'JPEG:orta');
  assert.equal((await get(url.slice(0, -1) + (url.endsWith('0') ? '1' : '0'))).status, 404);
  assert.ok(!JSON.stringify(g.b.state).includes(TOKEN));
  g.w.send({ t: 'resign' });
});

test('obuna: karta, chek, admin ruxsati, rad etish va bekor qilish', async () => {
  await form(65, 30, 'm', 'any', false);
  await form(66, 28, 'm', 'any', false);
  await press(65, 'live');
  await press(66, 'live');
  const count = () => sent.filter((m) => m.chat_id === 66).length;
  assert.match(lastText(65), /1 ta xabar bepul/);
  await msg(65, 'bepul salom');
  assert.match(lastText(66), /bepul salom/);
  const n = count();
  await msg(65, 'salom');
  assert.match(lastText(65), /obuna kerak:\n7 kun - 20 000 soʻm\n15 kun - 30 000 soʻm\n30 kun - 45 000 soʻm/);
  await msg(65, undefined, { voice: { file_id: 'v', duration: 1 } });
  assert.equal(count(), n, 'obunasiz xabar yetib bormaydi');

  const buy = button(last(65), /Obuna olish/).callback_data;
  await press(65, buy);
  assert.match(lastText(65), /hozircha ulanmagan/, 'karta kiritilmagan');
  await msg(65, '/karta 1111222233334444 Soxta Odam');
  await press(65, buy);
  assert.match(lastText(65), /hozircha ulanmagan/, 'faqat admin karta kiritadi');
  await msg(ADMIN, '/karta 123 Ism');
  assert.match(lastText(ADMIN), /Shunday yozing/);
  await msg(ADMIN, '/karta 1111 2222 3333 4444 Test <Egasi>');
  await press(65, buy);
  assert.deepEqual(last(65).reply_markup.inline_keyboard.flat().map((b) => b.text).slice(0, 3), ['7 kun - 20 000 soʻm', '15 kun - 30 000 soʻm', '30 kun - 45 000 soʻm']);
  await press(65, 'buy:15');
  assert.match(lastText(65), /15 kun[^]*30 000 soʻm/);
  assert.match(lastText(65), /<code>1111 2222 3333 4444<\/code>\n👤 Test &lt;Egasi&gt;/);
  // ikkinchi karta: Visa
  await msg(ADMIN, '/karta 4111 1111 1111 1112 Test Visa');
  assert.match(lastText(ADMIN), /raqamida xato/);
  await msg(ADMIN, '/karta 4111 1111 1111 1111 Test Visa');
  assert.match(lastText(ADMIN), /2 ta karta/);
  await press(65, 'buy:15');
  assert.match(lastText(65), /kartalardan biriga[^]*1111 2222 3333 4444[^]*Visa: <code>4111 1111 1111 1111/);
  await msg(65, 'toʻladim');
  assert.match(lastText(65), /skrinshotini rasm/);

  const cheque = (u) => ({ photo: [{ file_id: `f-${u}`, file_unique_id: u, width: 900 }] });
  await msg(65, undefined, cheque('chek1'));
  const date = (await saw(65, /obuna ochildi/)).text.match(/!<\/b> (\S+)/)[1];
  const first = last(ADMIN);
  assert.equal(first.photo, 'f-chek1');
  assert.match(first.caption, /Chek №[^]*darrov ochildi[^]*Obuna: 15 kun[^]*(25|30) 000/);
  assert.doesNotMatch(first.caption, /avval ham/);
  const no = button(first, /Bekor/).callback_data;
  await press(66, no);
  await msg(65, 'chek bilan yozaman');
  assert.match(lastText(66), /chek bilan yozaman/, 'begona odam bekor qila olmaydi');

  // tekshirilmagan cheki bor odamning ikkinchi cheki va bekor qilingandan keyingisi adminni kutadi
  await press(65, 'buy:15');
  await msg(65, undefined, cheque('chek2'));
  assert.match(lastText(65), /adminga yuborildi/);
  await press(ADMIN, button(last(ADMIN), /Rad/).callback_data);
  await Promise.all([press(ADMIN, no), press(ADMIN, no)]);
  await saw(65, /tushmagani uchun obuna bekor qilindi/);
  await msg(65, 'endi yozolmayman');
  assert.match(lastText(65), /obuna kerak/);
  await press(65, 'buy:15');
  await msg(65, undefined, cheque('chek3'));
  assert.match(lastText(65), /adminga yuborildi/);
  await press(65, buy);
  assert.match(lastText(65), /adminda/);
  const ok = button(last(ADMIN), /Ruxsat/).callback_data;
  await press(65, ok);
  await msg(65, 'oʻzimga ruxsat');
  assert.match(lastText(65), /obuna kerak/, 'odam oʻziga ruxsat bera olmaydi');
  await press(ADMIN, ok);
  await saw(65, /Toʻlov tasdiqlandi/);
  await press(ADMIN, ok);
  assert.match(lastText(ADMIN), /allaqachon/);
  await msg(65, '👤 Profil');
  assert.ok(lastText(65).includes(`Obuna: ${date}`), 'muddat bir marta qoʻshiladi');
  await msg(65, 'endi yozaman');
  assert.match(lastText(66), /endi yozaman/);

  // doskada: 65 yozadi, 66 ga karta botga yuboriladi, tayyor ibora bepul
  const g = await startGame(65, 66, '🔴 Toʻrtta qator');
  const [a, b] = g.wId === 65 ? [g.w, g.b] : [g.b, g.w];
  assert.deepEqual([a.state.canWrite, b.state.canWrite, b.state.freeMsgs], [true, true, 1]);
  b.send({ t: 'chat', text: 'bitta bepul' });
  await until(() => !b.state.canWrite && a.state.chat.length, 'bepul xabar');
  await new Promise((r) => setTimeout(r, 750));
  b.send({ t: 'chat', text: 'tekin matn' });
  await new Promise((r) => setTimeout(r, 750));
  b.send({ t: 'chat', text: 'Omad! 🍀' });
  await until(() => a.state.chat.length > 1, 'ibora');
  assert.deepEqual(a.state.chat.map((x) => x.text), ['bitta bepul', 'Omad! 🍀']);
  b.send({ t: 'pay' });
  await until(() => b.payOpen, 'doskada toʻlov oynasi');
  await press(66, 'buy:7');
  assert.match(lastText(66), /1111 2222/);

  // boshqa odamning cheki: ogohlantirish va rad etish, keyin PDF chek
  await msg(66, undefined, cheque('chek1'));
  assert.match(last(ADMIN).caption, /avval ham yuborilgan/);
  await press(ADMIN, button(last(ADMIN), /Rad/).callback_data);
  assert.match(lastText(66), /tasdiqlanmadi/);
  assert.equal(b.state.canWrite, false);
  await press(66, 'buy:7');
  await msg(66, undefined, { document: { file_id: 'x', file_unique_id: 'x', mime_type: 'application/zip' } });
  assert.match(lastText(66), /rasm yoki PDF/);
  await msg(66, undefined, { document: { file_id: 'pdf', file_unique_id: 'pdf', mime_type: 'application/pdf' } });
  await until(() => b.state.canWrite, 'doskada darrov ochilishi');
  await msg(ADMIN, '/cheklar');
  assert.equal(last(ADMIN).document, 'pdf');
  await press(ADMIN, button(last(ADMIN), /Pul tushgan/).callback_data);
  assert.equal(b.state.canWrite, true);
  await msg(ADMIN, '/obuna 66 0');
  await until(() => !b.state.canWrite, 'doskada yopilishi');
  await msg(66, '/tolov pulimni qaytaring');
  assert.match(lastText(ADMIN), /pulimni qaytaring/);

  // o'yindagi savolga bitta javob bepul
  for (const [side, col] of [[g.w, '0'], [g.b, '1']]) {
    await until(() => side.state.moves.length, 'navbat');
    await move(side, col);
  }
  b.send({ t: 'resign' });
  const pick = await saw(65, /savol sizdan/);
  await press(65, pick.reply_markup.inline_keyboard[0][0].callback_data);
  await msg(66, 'bepul javobim');
  assert.match(lastText(65), /bepul javobim/);
  await msg(66, 'ikkinchisi');
  assert.match(lastText(66), /obuna kerak/);
  for (const id of [65, 66]) await press(id, 'wipeyes');
});

test('qiz bola yigitga efirda ham, doskada ham bepul yozadi, yigitga esa obuna kerak', async () => {
  await form(75, 30, 'm', 'f', false);
  await form(76, 28, 'f', 'm', false);
  await press(75, 'live');
  await press(76, 'live');
  assert.match(lastText(76), /Matn, ovozli xabar/);
  for (const text of ['bir', 'ikki', 'uch']) {
    await msg(76, text);
    assert.ok(lastText(75).includes(text));
  }
  const g = await startGame(75, 76, '⚫ Shashka');
  const [a, b] = g.wId === 75 ? [g.w, g.b] : [g.b, g.w];
  assert.deepEqual([a.state.freeMsgs, a.state.canWrite, b.state.freeMsgs, b.state.canWrite], [0, false, null, true], 'yigitdan qizga bepul xabar yoʻq');
  a.send({ t: 'chat', text: 'tekin matn' });
  await new Promise((r) => setTimeout(r, 750));
  a.send({ t: 'chat', text: 'Omad! 🍀' });
  await until(() => b.state.asks && a.state.held, 'ruxsat soʻrovi');
  assert.deepEqual([b.state.chat.length, a.state.held], [0, 'Omad! 🍀'], 'ruxsatsiz yetib bormaydi');
  b.send({ t: 'permit', yes: true });
  await until(() => b.state.chat.length, 'yigitning iborasi');
  for (const n of [2, 3]) {
    b.send({ t: 'chat', text: `javob ${n}` });
    await until(() => a.state.chat.length === n, 'qizning xabari');
    await new Promise((r) => setTimeout(r, 750));
  }
  assert.equal(b.state.canWrite, true);
  a.send({ t: 'pay' });
  await until(() => a.payOpen, 'yigitga toʻlov oynasi');
  a.send({ t: 'resign' });
  for (const id of [75, 76]) await press(id, 'wipeyes');
});

test('yosh kiritilmagan ikki oʻyinchi: tugma yoshni soʻraydi, chat oʻyin ichida ochiladi', async () => {
  const g = await startGame(67, 68, '⚫ Shashka');
  const [a, b] = g.wId === 67 ? [g.w, g.b] : [g.b, g.w];
  assert.deepEqual([a.state.canWrite, a.state.freeChat], [false, false]);
  a.send({ t: 'pay' });
  await until(() => a.age, 'yosh savoli');
  assert.ok(!b.age, 'savol faqat bosgan odamga');
  a.send({ t: 'age', age: 25 });
  assert.match(await until(() => a.notice, 'eslatma'), /Raqib tomonda/);
  assert.equal(a.state.subscribed, true, 'bepul xabari bor');
  assert.equal(a.state.canWrite, false, 'raqib yoshi hali nomaʼlum');
  assert.equal((await until(() => b.age, 'raqibga savol')).asked, true);
  b.age = null;
  b.send({ t: 'age', age: 300 });
  await until(() => b.age, 'notoʻgʻri yosh qayta soʻraladi');
  await new Promise((r) => setTimeout(r, 800));
  b.send({ t: 'age', age: 30 });
  await until(() => a.state.canWrite, 'chat ochilishi');
  a.send({ t: 'chat', text: 'salom raqib' });
  await until(() => b.state.chat.length, 'xabar');
  assert.deepEqual([a.state.canWrite, b.state.canWrite], [false, true]);
  a.send({ t: 'resign' });

  const h = await startGame(67, 69, '⚫ Shashka');
  const c = h.wId === 69 ? h.w : h.b;
  c.send({ t: 'pay' });
  await until(() => c.age, 'yosh savoli');
  c.send({ t: 'age', age: 15 });
  assert.match(await until(() => c.notice, 'eslatma'), /Tayyor iboralar/);
  await new Promise((r) => setTimeout(r, 800));
  c.send({ t: 'age', age: 40 }); // yoshni shu yerdan oshirib boʻlmaydi
  c.send({ t: 'chat', text: 'erkin matn' });
  await new Promise((r) => setTimeout(r, 300));
  assert.deepEqual([c.state.freeChat, c.state.chat.length], [false, 0]);
  c.send({ t: 'resign' });
});

test('tanishuv ilovasi: anketa, kartalar, match, suhbat, oʻyinga taklif, himoya', async () => {
  const once = async (id, name, body = {}, data = initData(id)) => {
    const res = await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': data }, body: Buffer.isBuffer(body) ? body : JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  // Test odamdan tez ishlaydi: tezlik cheklovida kutib qayta uradi.
  const call = async (...args) => {
    for (;;) {
      const res = await once(...args);
      if (res.status !== 429) return res;
      await new Promise((r) => setTimeout(r, 250));
    }
  };
  const reg = (id, gender, want, extra = {}) => call(id, 'save', { age: 25, gender, want, city: 'Buxoro', about: '', ...extra });
  for (const id of [301, 302, 303, 304]) await msg(id, '/start');
  assert.equal((await call(301, 'me', {}, 'soxta')).status, 401);
  assert.equal((await call(301, 'constructor')).status, 404);
  assert.equal((await call(301, 'deck')).status, 403);
  assert.equal((await call(301, 'save', { age: 25, gender: 'x' })).status, 400);
  assert.equal((await call(303, 'save', { age: 16 })).status, 403);
  assert.equal((await reg(303, 'f', 'm')).status, 403, 'yoshni qayta yozib aylanib oʻtib boʻlmaydi');
  assert.ok((await call(303, 'me')).minor);

  const a = await reg(301, 'm', 'f', { interests: ['Kino', 'soxta'], goal: 'friend' });
  assert.deepEqual([a.complete, a.visible, a.interests, a.goal], [true, true, ['Kino'], 'friend']);
  await reg(302, 'f', 'm');
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]);
  assert.equal((await call(302, 'photo', Buffer.alloc(300))).status, 400);
  const pic = (await call(302, 'photo', jpeg)).photo;
  const get = (u) => fetch(`http://localhost:${port}/app/${u}`);
  assert.equal(await (await get(pic)).text(), 'JPEG:yuklangan');
  assert.equal((await get(pic.replace(/.$/, (c) => (c === '0' ? '1' : '0')))).status, 404);

  const deck = await call(301, 'deck');
  assert.equal(deck.people.length, 1);
  assert.ok(!JSON.stringify(deck).includes('302"') && !JSON.stringify(deck).includes('user'), 'Telegram ID va username chiqmaydi');
  const p302 = deck.people[0].id;
  assert.equal((await call(301, 'save', { filters: { min: 30, max: 40 } })).filters.min, 30);
  assert.equal((await call(301, 'deck')).people.length, 0);
  await call(301, 'save', { filters: {} });

  assert.equal((await call(301, 'messages', { id: p302 })).status, 404, 'matchsiz suhbat yoʻq');
  assert.equal((await call(301, 'swipe', { id: 'x' })).status, 404);
  assert.deepEqual(await call(301, 'swipe', { id: p302, like: true }), { status: 200, gone: false });
  await saw(302, /Siz bilan tanishmoqchi/);
  assert.ok(!last(302).photo, 'taklif botga rasmsiz boradi');
  const { likers } = await call(302, 'matches');
  assert.equal(likers.length, 1);
  const p301 = likers[0].id;
  assert.equal((await call(302, 'swipe', { id: p301, like: true })).match.id, p301);
  await saw(301, /bir-biringizga yoqdingiz/);

  // yoqishgandan keyin: eslatma, ikkala tomondan ruxsat, soʻng yozishish
  const allowed = async (who, id) => (await call(who, 'messages', { id })).allow;
  assert.deepEqual(await allowed(301, p302), { state: 'ask', their: false });
  for (const [name, extra] of [['say', { text: 'salom' }], ['typing', {}], ['invite', { kind: 'four' }], ['pay', { gift: 'rose' }]]) {
    assert.equal((await call(301, name, { id: p302, ...extra })).status, 403, `${name} ruxsatsiz oʻtmaydi`);
  }
  assert.deepEqual((await call(301, 'allow', { id: p302 })).allow, { state: 'wait', their: false });
  await saw(302, /suhbatga ruxsat berdi/);
  assert.deepEqual((await call(302, 'matches')).matches[0].allow, { state: 'ask', their: true });
  assert.equal((await call(301, 'say', { id: p302, text: 'salom' })).status, 403, 'bir tomonning ruxsati yetmaydi');
  assert.equal((await call(303, 'allow', { id: p302 })).status, 404, 'begona ruxsat bera olmaydi');
  assert.equal((await call(302, 'allow', { id: p301 })).allow.state, 'open');
  await saw(301, /ham ruxsat berdi/);

  assert.equal((await call(301, 'say', { id: p302, text: 'salom' })).status, 402, 'yigit qizga faqat obuna bilan yozadi');
  const { free } = await call(301, 'me');
  assert.deepEqual([free.msgs, free.girls], [1, 0]);
  await msg(ADMIN, '/obuna 301 30');
  assert.equal((await call(301, 'say', { id: p302, text: 'salom' })).status, 200);
  for (const text of ['901234567', '@sardor_uz', 'insta: sardor']) assert.equal((await call(301, 'say', { id: p302, text })).status, 400, text);
  assert.equal((await call(301, 'save', { about: 'tg: sardor' })).status, 400);
  assert.equal((await fetch(`http://localhost:${port}/app/${pic}`, { headers: { 'Sec-Fetch-Dest': 'document' } })).status, 403);
  assert.equal((await call(301, 'say', { id: p302, text: 'salom <b>' })).status, 200);
  await saw(302, /sizga yozdi/);
  let m = (await call(302, 'matches')).matches[0];
  assert.deepEqual([m.unread, m.last.text, m.last.mine], [2, 'salom <b>', false]);
  const { messages } = await call(302, 'messages', { id: p301 });
  assert.equal(messages[1].text, 'salom <b>');
  m = (await call(302, 'matches')).matches[0];
  assert.equal(m.unread, 0);

  // sovg'a: to'lov, admin ruxsati, yetkazish
  const jpegOf = (text) => Buffer.concat([jpeg, Buffer.from(text)]);
  const pay = (gift, file) => fetch(`http://localhost:${port}/api/receipt`, {
    method: 'POST', headers: { 'X-Init-Data': initData(301), ...(gift && { 'X-Gift': gift, 'X-Peer': p302 }) }, body: file,
  }).then(async (r) => {
    if (r.status !== 429) return r.status;
    await new Promise((done) => setTimeout(done, 500)); // API chegarasi: soniyasiga 15 ta
    return pay(gift, file);
  });
  assert.equal((await call(301, 'pay', { id: p302, gift: 'soxta' })).status, 400);
  assert.equal((await call(303, 'pay')).status, 403, 'oʻsmirga toʻlov yoʻq');
  assert.equal((await call(303, 'age', { age: 30 })).ok, false, 'toʻlov oynasidan yoshni oshirib boʻlmaydi');
  const order = await call(301, 'pay', { id: p302, gift: 'bear' });
  assert.match(order.title, /Ayiqcha/);
  assert.deepEqual([order.price, order.card.number], ['10 000 soʻm', '1111222233334444']);
  assert.deepEqual(order.cards.map((c) => c.brand), ['Karta', 'Visa']);
  assert.deepEqual((await call(301, 'pay')).plans.map((p) => p.days), [7, 15, 30]);
  dropFiles = 2; // chek yuborilayotganda aloqa ikki marta uziladi - bot o'zi qayta yuboradi
  assert.equal(await pay('bear', Buffer.alloc(300)), 400, 'chek emas');
  await new Promise((r) => setTimeout(r, 1100)); // tezlik cheklovi ikkinchi chekni kechiktirmasin
  assert.deepEqual((await Promise.all([pay('bear', jpegOf('g1')), pay('bear', jpegOf('g1'))])).sort(), [200, 400], 'ikki marta bosilsa bitta chek');
  assert.match(last(ADMIN).caption, /darrov ochildi[^]*Sovgʻa: 🧸[^]*10 000/);
  const giftNo = button(last(ADMIN), /Bekor/).callback_data;
  await saw(302, /sizga 🧸 Ayiqcha sovgʻa qildi/);
  const gifts = (await call(302, 'messages', { id: p301, after: messages[1].id })).messages;
  assert.deepEqual(gifts.map((x) => [x.kind, x.text]), [['gift', 'bear']], 'bir marta yetkaziladi');
  assert.deepEqual((await call(302, 'me')).gifts, [{ gift: 'bear', n: 1 }]);

  // javob berish va oʻchirish: birovning xabarini oʻchirib boʻlmaydi
  const own = (await call(302, 'say', { id: p301, text: 'xato yozdim', reply: messages[1].id })).id;
  const sees = async () => (await call(301, 'messages', { id: p302 })).messages;
  assert.equal((await sees()).at(-1).reply.id, messages[1].id);
  assert.equal((await call(301, 'erase', { id: p302, msg: own })).status, 404, 'birovniki oʻchmaydi');
  assert.equal((await call(302, 'erase', { id: p301, msg: own })).status, 200);
  assert.ok(!(await sees()).some((x) => x.id === own), 'ikkalasida ham yoʻqoladi');
  assert.equal((await call(302, 'erase', { id: p301, msg: own })).status, 404);
  assert.notEqual((await call(301, 'matches')).matches[0].last.text, 'xato yozdim');
  assert.equal((await call(302, 'say', { id: p301, text: 'begona', reply: 999999 })).status, 200);
  const alien = (await sees()).at(-1);
  assert.equal(alien.reply, undefined, 'yoʻq xabarga javob oddiy xabar boʻladi');
  await call(302, 'erase', { id: p301, msg: alien.id });

  await call(302, 'say', { id: p301, text: 'rahmat' });
  await press(ADMIN, giftNo);
  await saw(301, /Ayiqcha sovgʻasi bekor qilindi/);
  const rest = (await call(302, 'messages', { id: p301, after: messages[1].id })).messages;
  assert.deepEqual(rest.map((x) => x.text), ['rahmat'], 'faqat sovgʻa olib tashlanadi');
  assert.deepEqual((await call(302, 'me')).gifts, []);

  // 3 ta ❤️ bepul, keyin obuna
  for (const id of [305, 306, 307, 308]) {
    await msg(id, '/start');
    await reg(id, 'f', 'm');
  }
  await msg(305, '/start');
  await msg(309, '/start');
  await reg(309, 'm', 'f');
  const girls = (await call(309, 'deck')).people;
  const liked = [];
  for (const p of girls.slice(0, 4)) liked.push(await call(309, 'swipe', { id: p.id, like: true }));
  assert.deepEqual(liked.map((x) => Boolean(x.limit)), [false, false, false, true]);
  assert.equal((await call(309, 'me')).free.likes, 0);
  assert.equal((await call(309, 'swipe', { id: girls[3].id, like: false })).status, 200, 'oʻtkazish cheklanmaydi');
  for (const id of [305, 306, 307, 308, 309]) await press(id, 'wipeyes');

  // begona odam suhbatni oʻqiy olmaydi
  await reg(304, 'm', 'f');
  assert.equal((await call(304, 'messages', { id: p302 })).status, 404);

  // obunasiz ham oʻyinga chaqirish mumkin; ochiq ilovaga signal keladi
  const ws = new WebSocket(`ws://localhost:${port}/ws`);
  const got = [];
  ws.on('message', (raw) => got.push(JSON.parse(raw)));
  await new Promise((r) => ws.on('open', r));
  ws.send(JSON.stringify({ t: 'app', initData: initData(301) }));
  await until(() => got.length === 0, 'ws');
  await new Promise((r) => setTimeout(r, 100));
  assert.equal((await call(302, 'invite', { id: p301, kind: 'four' })).status, 200);
  assert.equal((await call(302, 'invite', { id: p301, kind: 'four' })).status, 400);
  await until(() => got.some((x) => x.t === 'dm'), 'signal');
  const inv = (await call(301, 'messages', { id: p302, after: rest[0].id })).messages[0];
  assert.equal(inv.kind, 'game');
  const { game } = await call(301, 'accept', { code: inv.text.split(':')[1] });
  await until(() => got.some((x) => x.t === 'game' && x.id === game), 'oʻyin signali');
  const c = await board(302, game);
  c.send({ t: 'resign' });
  await saw(302, /bekor qilindi/);
  const burst = await Promise.all(Array.from({ length: 20 }, () => once(301, 'playing')));
  assert.ok(burst.some((x) => x.status === 429), 'juda tez soʻrovlar cheklanadi');
  const play = await call(301, 'play', { kind: 'nardi' });
  assert.equal(play.state, 'waiting', JSON.stringify(play));
  await call(301, 'stop');

  assert.equal(await pay('rose', jpegOf('g1')), 200);
  assert.match(last(ADMIN).caption, /avval ham yuborilgan/);
  await press(ADMIN, button(last(ADMIN), /Rad/).callback_data);
  await until(() => got.some((x) => x.t === 'paid' && !x.ok), 'rad signali');
  assert.equal(await pay('rose', Buffer.concat([Buffer.from('%PDF-1.4'), Buffer.alloc(200)])), 200);
  assert.equal(last(ADMIN).document, 'yuklangan-pdf');
  const late = button(last(ADMIN), /Ruxsat/).callback_data;
  await call(302, 'report', { id: p301 });
  assert.match(lastText(ADMIN), /301: salom &lt;b&gt;/);
  await press(ADMIN, late);
  ws.close();
  assert.match(lastText(ADMIN), /suhbat yopilgan/);
  assert.match(lastText(301), /yetkazilmadi/);
  assert.equal((await call(301, 'say', { id: p302, text: 'yana' })).status, 404);
  assert.equal((await call(301, 'matches')).matches.length, 0);
  for (const id of [301, 302, 304]) await press(id, 'wipeyes');
  assert.equal((await call(301, 'me')).complete, false);
});

test('3 kishilik durak: havola, restart, yakun va robotli stol', async () => {
  const ids = [461, 462, 463];
  await msg(461, '/start');
  // Yangi odamga menyu emas, toʻrtta oʻyin: oʻzi tanlaydi, darrov ochiladi.
  assert.equal(last(461).reply_markup.keyboard, undefined);
  const urls = last(461).reply_markup.inline_keyboard.flat().filter((b) => b.web_app).map((b) => b.web_app.url);
  assert.match(urls.pop(), /\/app\/oyinlar$/, 'qolganlari rasmli menyuda');
  const picks = urls.map((u) => u.split('kind=')[1]);
  assert.deepEqual(picks, ['checkers', 'chess', 'mafiya', 'xokkey']);
  // Doskali oʻyin ham bir bosishda, yengil robot bilan boshlanadi. Tashlab ketsa, bir marta sababi soʻraladi.
  await msg(459, '/start');
  const tap = new WebSocket(`ws://localhost:${port}/ws`);
  let first459 = null;
  tap.on('message', (raw) => (first459 = JSON.parse(raw)));
  await new Promise((r) => tap.on('open', r));
  tap.send(JSON.stringify({ t: 'quick', kind: 'checkers', initData: initData(459) }));
  await until(() => first459, 'doska');
  assert.deepEqual([first459.t, Boolean(first459.game)], ['next', true]);
  tap.close();
  await press(459, `quit:${first459.game}`);
  const asked = await saw(459, /Oʻyin yoqmadimi/);
  assert.equal(asked.reply_markup.inline_keyboard.flat().length, 4);
  await press(459, 'why:qiyin');
  await saw(459, /yengilroq/);
  const total = sent.length;
  await press(459, 'why:odam');
  await press(459, 'why:constructor');
  assert.ok(!sent.slice(total).some((m) => m.chat_id === 459 && /Rahmat/.test(m.text)), 'bitta javob');
  await press(ADMIN, 'adm:gone');
  assert.match(lastText(ADMIN), /😵 Qiyin: 1/);
  const fast = new WebSocket(`ws://localhost:${port}/ws`);
  let opened = null;
  fast.on('message', (raw) => { const m = JSON.parse(raw); if (m.t !== 'frame') opened = m; }); // jonli kadrlar kerakli xabarni bosib ketmasin
  await new Promise((r) => fast.on('open', r));
  await msg(460, '/start');
  fast.send(JSON.stringify({ t: 'quick', initData: initData(460) }));
  await until(() => opened, 'tezkor oʻyin');
  assert.equal(opened.t, 'next');
  fast.send(JSON.stringify({ t: 'party', initData: initData(460), id: opened.party }));
  await until(() => opened.t === 'party', 'stol');
  assert.deepEqual([opened.g.kind, opened.g.status, opened.g.seats.some((s) => /🤖/.test(s.name))], ['xokkey', 'active', true]);
  fast.send(JSON.stringify({ t: 'quick', kind: 'bomba' }));
  await new Promise((r) => setTimeout(r, 300));
  assert.notEqual(opened.t, 'next', 'oʻyin tugamasdan keyingisi ochilmaydi');
  fast.close();
  await press(460, 'ptleave');
  // "Keyingi oʻyin" tugmasi: yangi odamga kutmasdan ochiladi.
  const more = new WebSocket(`ws://localhost:${port}/ws`);
  let after = null;
  more.on('message', (raw) => { const m = JSON.parse(raw); if (m.t !== 'frame') after = m; }); // jonli kadrlar kerakli xabarni bosib ketmasin
  await new Promise((r) => more.on('open', r));
  more.send(JSON.stringify({ t: 'quick', kind: 'bomba', initData: initData(460) }));
  await until(() => after, 'keyingi oʻyin');
  assert.equal(after.t, 'next', after.text);
  more.send(JSON.stringify({ t: 'party', initData: initData(460), id: after.party }));
  await until(() => after.t === 'party', 'keyingi stol');
  assert.deepEqual([after.g.kind, after.g.status], ['bomba', 'active']);
  more.close();
  await press(460, 'ptleave');
  await msg(460, '/start');
  assert.ok(last(460).reply_markup.keyboard, 'oʻynagan odamga menyu');
  await press(461, 'menu');
  assert.match(last(461).reply_markup.inline_keyboard[0][0].web_app.url, /\/app\/oyinlar$/, 'xabarning oʻzida ham tugma');
  // Hamma o'yin menyuda turadi va har bir tugma ishlaydi.
  const keys = sent.findLast((m) => m.chat_id === 461 && m.reply_markup?.keyboard).reply_markup.keyboard.flat().map((b) => b.text);
  for (const { icon, name } of Object.values(require('../src/davra'))) assert.ok(keys.some((k) => k.startsWith(`${icon} ${name}`)), name);
  assert.equal(new Set(keys).size, keys.length, 'bir xil yozuvli tugma yoʻq');
  assert.deepEqual(keys.slice(0, 5).map((k) => k.split(' ')[1]), ['Shaxmat', 'Shashka', 'Mafiya', 'Billiard', 'Aeroxokkey']);
  // Rasmli menyu va tur sarlavhalari: rasm, izoh va sahifa tugmasi.
  await msg(461, keys.find((k) => /Rasmli menyu/.test(k)));
  assert.match(last(461).reply_markup.inline_keyboard[0][0].web_app.url, /\/app\/oyinlar$/);
  for (const head of keys.filter((k) => k.endsWith('👇'))) {
    await msg(461, head);
    assert.match(last(461).reply_markup.inline_keyboard[0][0].web_app.url, /\/app\/oyinlar\?tur=[a-z]+$/, head);
  }
  await msg(461, '👥 Odam bilan oʻynash');
  await saw(461, /raqib qidirilmoqda/);
  await press(461, 'stop');
  // Bir kishilik o'yinlar: har bir tugma o'z sahifasini ochadi, sahifa fayllari bor.
  await msg(461, '🌸 Bir kishilik oʻyinlar');
  const solo = last(461).reply_markup.inline_keyboard.flat();
  assert.equal(solo.length, 8);
  const pageOf = async (name) => (await fetch(`http://localhost:${port}/app/${name}`)).status;
  for (const b of solo) assert.match(b.web_app.url, /\/app\/yakka\?g=[a-z]+$/);
  for (const f of ['yakka', 'yakka.css', 'yakka.js', 'yakka-sim.js', 'rasmlar.js', 'y-suv.js', 'y-uchta.js', 'y-avtobus.js', 'y-kosinka.js', 'y-blok.js', 'y-son.js', 'y-rasm.js', 'y-mushuk.js', 'mushukcha.js', 'cards.js', 'canvas.js', 'share.js']) assert.equal(await pageOf(f), 200, f);
  // Do'st bilan bo'limida ham hamma o'yin bor.
  await msg(461, keys.find((k) => k === "👫 Do'st bilan"));
  const withFriend = last(461).reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
  for (const kind of Object.keys(require('../src/davra'))) assert.ok(withFriend.includes(`pk:${kind}`), kind);
  assert.ok(withFriend.includes('inv:chess'));
  await msg(461, '🐍 Ilonlar jangi');
  assert.match(lastText(461), /Ilonlar jangi/);
  assert.equal(last(461).reply_markup.inline_keyboard[0][0].callback_data, 'pt:ilon:2:1');
  await msg(461, '🃏 Durak, 3-4 kishi');
  // Menyusi eski odamga yangisi bir marta keladi, /start bosganga kelmaydi.
  await msg(499, '🎉 Davra oʻyinlari');
  await msg(499, '⚽️ Penalti');
  const news = (id) => sent.filter((m) => m.chat_id === id && /Menyu yangilandi/.test(m.text || '')).length;
  assert.deepEqual([news(499), news(461)], [1, 0]);
  await press(461, 'pt:durak:3:0');
  const invite = await saw(461, /start=p_\w+/);
  const id = invite.text.match(/start=(p_(\w+))/);
  await msg(462, `/start ${id[1]}`);
  await saw(462, /stolda 2 kishi/);
  const sit = async (user) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    const c = { ws, g: null, send: (m) => ws.send(JSON.stringify(m)) };
    ws.on('message', (raw) => {
      const m = JSON.parse(raw);
      if (m.t === 'party') c.g = m.g;
      else (c.other ||= []).push(m);
    });
    await new Promise((r) => ws.on('open', r));
    c.send({ t: 'party', id: id[2], initData: initData(user) });
    await until(() => c.g || c.other, 'stol');
    return c;
  };
  assert.equal((await sit(463)).g, null, 'stolda oʻtirmagan kira olmaydi');
  await msg(463, `/start ${id[1]}`);
  await saw(461, /Stol toʻldi/);
  await msg(464, `/start ${id[1]}`);
  await saw(464, /toʻlgan yoki yopilgan/);
  await msg(461, '♟ Shaxmat');
  await saw(461, /oʻyin|raqib/i);
  await press(461, 'stop');

  let c = await Promise.all(ids.map(sit));
  for (const x of c) for (const y of c) if (x !== y) assert.ok(y.g.hand.every((card) => card === x.g.trumpCard || !JSON.stringify({ ...x.g, hand: 0 }).includes(`"${card}"`)));
  const step = async () => {
    const x = await until(() => c.find((y) => y.g.status === 'done' || y.g.moves.length), 'navbat');
    if (x.g.status === 'done') return false;
    const before = JSON.stringify([x.g.table, x.g.turn, x.g.hand, x.g.deck, x.g.taking]);
    x.send({ t: 'move', id: x.g.moves[0].id });
    await until(() => x.g.status === 'done' || JSON.stringify([x.g.table, x.g.turn, x.g.hand, x.g.deck, x.g.taking]) !== before, 'yurish');
    return true;
  };
  for (let n = 0; n < 7; n++) await step();
  await until(() => new Set(c.map((x) => x.g.turn)).size === 1, 'bir xil holat');
  await new Promise((r) => setTimeout(r, 100));
  const pick = (g) => JSON.stringify([g.table, g.turn, g.hand, g.deck, g.attacker, g.defender]);
  const before = c.map((x) => pick(x.g));
  await stop();
  await boot({ PARTY_FILL_MS: '300' });
  c = await Promise.all(ids.map(sit));
  assert.deepEqual(c.map((x) => pick(x.g)), before, 'restartdan keyin oʻsha holat');
  c[0].send({ t: 'react', emoji: '😂' });
  await until(() => c[1].other?.some((m) => m.emoji === '😂'), 'reaksiya');
  await until(() => c[0].other?.some((m) => m.t === 'taps' && m.left['😂'] === 4), 'qolgani');
  assert.ok(!c[0].other.some((m) => m.t === 'left'), 'stiker bosgan odam stolda qoladi');
  while (await step());
  for (const user of ids) await saw(user, /durak!|Durang/);
  // yana o'ynash: birinchisi yangi stol ochadi, boshqasi o'sha stolga o'tiradi
  const got = (x, t) => until(() => x.other?.find((m) => m.t === t), t);
  c[0].send({ t: 'again' });
  const { party: fresh } = await got(c[0], 'next');
  assert.ok((await got(c[1], 'again')).name);
  c[1].send({ t: 'again' });
  assert.equal((await got(c[1], 'next')).party, fresh, 'bitta stolga yigʻiladi');
  for (const user of ids.slice(0, 2)) await press(user, 'ptleave');

  await saw(ids[c[0].g.loser === null ? 0 : c.findIndex((x) => x.g.me !== x.g.loser)], /\+(25|12) 🪙/);

  // odam yig'ilmasa robotlar o'tiradi, chiqib ketsa stol yopiladi
  await press(465, 'pt:4:1');
  await saw(465, /Durak boshlandi[^]*🤖/);
  await press(465, 'ptleave');
  await saw(465, /Stoldan chiqdingiz/);

  // qolgan davra o'yinlari: tugmadan ochiladi, kompyuterlar bilan boshlanadi
  let user = 490; // boshqa testlarda ishlatilmagan raqamlar
  for (const [kind, size, name] of [['mafiya', 6, 'Mafiya'], ['rang', 4, 'Rang-barang'], ['ludo', 2, 'Ludo'], ['bilimdon', 2, 'Bilimdon'], ['billiard', 2, 'Billiard'],
    ['xona', 2, 'Uy dizayni'], ['aybdor', 3, 'Kim aybdor[?]'], ['bilasan', 2, 'Meni bilasanmi[?]'], ['soz', 4, 'Soʻz topish'],
    ['kubik', 3, 'Kubiklar jangi'], ['poyga', 2, 'Yugurish poygasi'], ['ilon', 4, 'Ilonlar jangi'], ['penalti', 2, 'Penalti'], ['shar', 8, 'Sharlar poygasi'],
    ['xokkey', 2, 'Aeroxokkey'], ['bomba', 4, 'Bombachi'], ['tank', 3, 'Tanklar jangi'], ['kontra', 4, 'Kontra'], ['savdo', 4, 'Savdogar'],
    ['avto', 3, 'Mashina poygasi'], ['boks', 2, 'Boks'], ['basket', 2, 'Basketbol'],
    ['meva', 2, 'Meva qoʻshish'], ['pufak', 3, 'Pufakchalar jangi'], ['harf', 4, 'Harflardan soʻz'], ['kafe', 2, 'Kafe bekasi'],
    ['mushuk', 2, 'Mushukcha tarbiyasi'], ['makiyaj', 3, 'Makiyaj saloni'], ['yashirin', 4, 'Yashirin buyumlar'],
    ['koprik', 2, 'Koʻprik'], ['oyla', 2, 'Bir xil oʻylaymizmi[?]'], ['ikkirasm', 2, 'Bitta rasm, ikki qoʻl']]) {
    if (['oyla', 'ikkirasm'].includes(kind)) {
      // erkin yozish va chizish: begonalar bilan faqat 18+
      await press(user, `pt:${kind}:${size}:1`);
      await saw(user, /18 yoshdan ochiq/);
      await press(user, 'agecheck');
      await saw(user, /Yoshingiz nechada/);
      await msg(user, '25');
      await new Promise((r) => setTimeout(r, 150));
    }
    await press(user, `pk:${kind}`);
    assert.ok(button(last(user), new RegExp(`${size} kishi`)));
    await press(user, `pt:${kind}:${size}:1`);
    const open = await saw(user, new RegExp(`${name}, ${size} kishilik`));
    await saw(user, new RegExp(`${name} boshlandi[^]*🤖`));
    id[2] = new URL(button(open, /ochish/).web_app.url).searchParams.get('id');
    const seat = await sit(user);
    assert.deepEqual([seat.g.kind, seat.g.seats.length, seat.g.status], [kind, size, 'active']);
    await press(user, 'ptleave');
    user++;
  }
  await press(user, 'pt:mafiya:3:1');
  await press(user, 'pt:yoq:3:1');
  await press(user, 'pk:constructor');
  assert.equal(sent.filter((m) => m.chat_id === user).length, 0, 'notoʻgʻri tugma hech narsa ochmaydi');
  await msg(ADMIN, '/ban 465');
  const count = sent.filter((m) => m.chat_id === 465).length;
  await press(465, 'pt:4:1');
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(sent.filter((m) => m.chat_id === 465).length, count, 'bloklangan odam stolga oʻtira olmaydi');
});

test("tanga, kunlik sovg'a, do'kon va reaksiya", async () => {
  await msg(451, '/start');
  await msg(451, '🎁 Kunlik sovgʻa');
  await saw(451, /\+20 🪙! Ketma-ket 1-kun/);
  await msg(451, '🎁 Kunlik sovgʻa');
  await saw(451, /Bugungi sovgʻani olgansiz/);
  const club = async (name, body) => {
    const res = await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': initData(451) }, body: JSON.stringify(body || {}) });
    return { status: res.status, ...(await res.json()) };
  };
  assert.equal((await club('claim')).status, 400);
  assert.equal((await club('buyskin', { type: 'back', key: 'gold' })).status, 400, 'tanga yetmaydi');
  assert.equal((await club('buyskin', { type: 'constructor', key: 'x' })).status, 400);

  // 7 ta yurishli g'alaba: 4 qator
  const g = await startGame(451, 452, '🔴 Toʻrtta qator');
  g.w.send({ t: 'react', emoji: '😂' });
  await until(() => g.b.reacts?.length && g.w.reacts?.length, 'reaksiya');
  assert.deepEqual([g.b.reacts[0], g.w.reacts[0]], [{ t: 'react', emoji: '😂', mine: false }, { t: 'react', emoji: '😂', mine: true }]);
  assert.ok(!g.w.state.reactions.includes('🌹'), 'yoshi nomaʼlum - gul yoʻq');
  await new Promise((r) => setTimeout(r, 750));
  g.b.send({ t: 'react', emoji: '🌹' });
  g.b.send({ t: 'react', emoji: '<b>' });
  for (const [side, col] of [['w', 0], ['b', 1], ['w', 0], ['b', 1], ['w', 0], ['b', 1], ['w', 0]]) {
    await until(() => g[side].state.moves.length, 'navbat');
    g[side].send({ t: 'move', id: String(col) });
  }
  await saw(g.wId, /yutdingiz.*[^]*\+20 🪙 · \+20 tajriba · liga \+3/);
  await saw(g.bId, /yutqazdingiz.*[^]*\+5 🪙/);
  assert.equal(g.w.reacts.length, 1);
  assert.equal(g.w.state.reward.coins, 20);
  const c = await club('club');
  assert.equal(c.coins, 20 + 100 + (g.wId === 451 ? 20 : 5), 'sovgʻa, birinchi oʻyin va natija');
  const over = await saw(g.wId, /Birinchi oʻyin uchun \+100 🪙![^]*ertaga ham oʻynaysizmi\?/);
  assert.match(button(over, /Keyingi oʻyin: 🏒/).web_app.url, /party\?new=1&kind=xokkey$/);
  assert.deepEqual([g.w.state.next.kind, /\+100/.test(g.w.state.bonus)], ['xokkey', true]);
  await msg(451, '🏆 Reyting');
  await saw(451, /Haftalik liga<\/b>\n<blockquote>🥇 [^]*U&lt;45[12]&gt; - <b>3<\/b>/);
  await msg(451, '👤 Profil');
  await saw(451, /🌱 Yangi · \d+ 🪙/);
});

test('durak, domino, dengiz jangi, besh qator: yashirin qoʻl, restart, yakun va robot', async () => {
  for (const [i, label] of ['🃏 Durak', '🧩 Domino', '🚢 Dengiz jangi', '❌ Besh qator'].entries()) {
    const [p, q] = [401 + i * 2, 402 + i * 2];
    let g = await startGame(p, q, label);
    const kind = g.w.state.kind;
    if (kind === 'durak' || kind === 'domino') {
      for (const [me, foe] of [[g.w, g.b], [g.b, g.w]]) {
        assert.equal(me.state.extra.rival, null);
        const open = JSON.stringify(me.state.extra);
        for (const c of foe.state.extra.hand) if (c !== me.state.extra.trumpCard) assert.ok(!open.includes(`"${c}"`), `${kind} ${c}`);
      }
    }
    const step = async () => {
      const me = await until(() => [g.w, g.b].find((x) => x.state.status === 'done' || x.state.moves.length), 'navbat');
      if (me.state.status === 'done') return false;
      const before = JSON.stringify([me.state.extra, me.state.board, me.state.turn]);
      me.send({ t: 'move', id: me.state.moves[me.state.moves.length >> 1].id });
      await until(() => me.state.status === 'done' || JSON.stringify([me.state.extra, me.state.board, me.state.turn]) !== before, 'yurish');
      return true;
    };
    for (let n = 0; n < 4; n++) await step();
    await new Promise((r) => setTimeout(r, 200)); // yurish raqibning ekraniga ham yetib borsin
    const before = JSON.stringify([g.w.state.extra, g.w.state.board, g.w.state.turn]);
    if (i % 2 === 0) {
      await stop();
      await boot();
      g = { ...g, w: await board(g.wId, g.id), b: await board(g.bId, g.id) };
      assert.equal(JSON.stringify([g.w.state.extra, g.w.state.board, g.w.state.turn]), before, 'restartdan keyin oʻsha holat');
    }
    while (await step());
    await saw(p, /yutdingiz|yutqazdingiz|Durang/);
    if (g.w.state.extra) assert.ok(kind === 'sea' ? g.w.state.extra.rival.ships : g.w.state.extra.rival, 'oxirida ochiladi');
  }
  await msg(401, "📱 Bitta telefonda");
  const local = last(401).reply_markup.inline_keyboard.flat().map((b) => b.text);
  assert.equal(local.length, 5, 'yashirin oʻyinlar bitta telefonda taklif qilinmaydi');
  await msg(401, '🏆 Reyting');
  assert.match(lastText(401), /Durak<\/b>\n<blockquote>🥇/);

  await Promise.all(['durak', 'domino', 'sea', 'gomoku'].map(async (kind, i) => {
    const id = 411 + i;
    await msg(id, '/start');
    await press(id, `bot:${kind}:hard`);
    const c = await board(id, gameIdOf(await until(() => last(id)?.reply_markup?.inline_keyboard?.flat().some((b) => /game=/.test(b.web_app?.url)) && last(id), kind)));
    for (let n = 0; n < 2; n++) {
      await until(() => c.state.moves.length, `${kind}: robot yurishi`);
      c.send({ t: 'move', id: c.state.moves[0].id });
      await new Promise((r) => setTimeout(r, 60));
    }
    await until(() => c.state.moves.length || c.state.status === 'done', `${kind}: robot javobi`);
    c.send({ t: 'resign' });
  }));
});

test('nardi: zarlar restartdan keyin saqlanadi, oʻyin oxirigacha boradi', async () => {
  let g = await startGame(55, 56, '🎲 Nardi');
  const drive = async (limit) => {
    for (let i = 0; i < limit && g.w.state.status === 'active'; i++) {
      const me = await until(() => (g.w.state.status !== 'active' && g.w) || [g.w, g.b].find((x) => x.state.moves.length), 'navbat');
      if (me.state.status !== 'active') return;
      const before = String(me.state.board);
      me.send({ t: 'move', id: me.state.moves[0].id });
      await until(() => String(g.w.state.board) !== before && String(g.b.state.board) !== before, 'yurish');
    }
  };
  await drive(7);
  const { extra, board: cells, turn } = g.w.state;
  await stop();
  await boot();
  g = { ...g, w: await board(g.wId, g.id), b: await board(g.bId, g.id) };
  assert.deepEqual([g.w.state.extra, g.w.state.board, g.w.state.turn], [extra, cells, turn]);
  await drive(1000);
  assert.equal(g.w.state.status, 'done');
  assert.match(g.w.state.reason, /chiqdi|mars/);
  await saw(55, /chiqarildi|mars/);
});

test("bitta telefonda ikki kishi: yurish, qaytarish va mat", async () => {
  await msg(31, '📱 Bitta telefonda');
  assert.match(button(last(31), /Shashka/).web_app.url, /\?local=checkers$/);

  const open = async (data, kind, moves) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    const c = { all: [], send: (m) => ws.send(JSON.stringify(m)) };
    ws.on('message', (raw) => c.all.push(JSON.parse(raw)));
    await new Promise((r) => ws.on('open', r));
    c.ask = async (m) => {
      const n = c.all.length;
      c.send(m);
      return (await until(() => c.all[n], 'javob')).g;
    };
    c.first = await c.ask({ t: 'local', initData: data, kind, moves });
    return c;
  };
  assert.equal((await open('soxta', 'chess', [])).all[0].t, 'error');
  assert.equal((await open(initData(31), 'constructor', [])).all[0].t, 'error');

  const c = await open(initData(31), 'chess', ['53-45', '12-28', '54-38']);
  assert.equal(c.first.turn, 'b');
  assert.equal((await c.ask({ t: 'move', id: '0-1' })).history.length, 3);
  const mate = await c.ask({ t: 'move', id: '3-39' });
  assert.deepEqual([mate.winner, mate.reason, mate.moves.length], ['b', 'mat', 0]);
  const undone = await c.ask({ t: 'local', kind: 'chess', moves: mate.history.slice(0, -1) });
  assert.deepEqual([undone.status, undone.turn], ['active', 'b']);
});

test('videodan kelgan odam: savol, yechim, admin hisobi; jonli oʻyinni tomosha qilish', async () => {
  const open = async (id, first) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    const c = { all: [], send: (m) => ws.send(JSON.stringify(m)), close: () => ws.close() };
    ws.on('message', (raw) => c.all.push(JSON.parse(raw)));
    await new Promise((r) => ws.on('open', r));
    c.see = (fn, what) => until(() => c.all.findLast(fn), what);
    c.send({ initData: initData(id), ...first });
    return c;
  };
  // Yangi odam darrov savolni koʻradi, menyu emas.
  await msg(4701, '/start v_42');
  assert.match(lastText(4701), /Shaxmat: kim yutadi/);
  assert.match(button(last(4701), /Yurib koʻrish/).web_app.url, /\?savol=42$/);
  await msg(4702, '/start v_41');
  assert.match(lastText(4702), /Qaysi birini oʻynaymiz/, 'savolsiz videoda oddiy salomlashuv');
  await msg(4703, '/start v_999');
  assert.match(lastText(4703), /Qaysi birini oʻynaymiz/);

  assert.equal((await (await open(4701, { t: 'savol', id: '42', initData: 'soxta' })).see((m) => m.t, 'javob')).t, 'error');
  const s = await open(4701, { t: 'savol', id: '42' });
  await s.see((m) => m.g?.turn === 'w', 'savol');
  s.send({ t: 'move', id: '41-25' });
  await s.see((m) => /Adashdingiz/.test(m.g?.savol.say), 'xato yurish');
  s.send({ t: 'move', id: '13-23' });
  await s.see((m) => /Toʻgʻri/.test(m.g?.savol.say), 'qoralar javobi');
  s.send({ t: 'move', id: '41-6' });
  await s.see((m) => m.g?.board[6] === 'br', 'ikkinchi javob');
  s.send({ t: 'move', id: '23-13' });
  const end = await s.see((m) => m.g?.status === 'done', 'mot');
  assert.deepEqual([end.g.winner, end.g.savol.coins], ['w', 50]);

  await press(4701, 'adm:src');
  assert.ok(!/videodan/.test(lastText(4701)));
  await press(ADMIN, 'adm:src');
  assert.match(lastText(ADMIN), /Shaxmat: kim yutadi\?<\/b> \(42-video\)\n🆕 Yangi: <b>1<[^]*start=v_43/);
  await press(ADMIN, 'adm:addsrc');
  await msg(ADMIN, 'Telegram <kanal>');
  assert.match(lastText(ADMIN), /start=v_x1/);
  await msg(4704, '/start v_x1');
  await press(ADMIN, 'adm:src');
  assert.match(lastText(ADMIN), /Telegram &lt;kanal&gt;<\/b>\n🆕 Yangi: <b>1</);

  // Tomosha: begona koʻradi, lekin yura olmaydi va yoza olmaydi.
  await msg(4705, '👀 Jonli oʻyinlarni koʻrish');
  assert.match(lastText(4705), /Jonli oʻyinlar/);
  await press(4706, 'bot:checkers:easy');
  const url = button(await saw(4706, /Raqib tayyor/), /doskani ochish/).web_app.url;
  const id = url.split('game=')[1];
  const player = await open(4706, { t: 'join', game: id });
  const mine = await player.see((m) => m.g?.moves.length, 'navbat');
  player.send({ t: 'move', id: mine.g.moves[0].id });
  const list = await fetch(`http://localhost:${port}/api/jonli`, { method: 'POST', headers: { 'X-Init-Data': initData(4705) }, body: '{}' }).then((r) => r.json());
  assert.ok(list.games.some((g) => g.id === id && g.robot));
  const eye = await open(4705, { t: 'watch', id });
  const seen = await eye.see((m) => m.g?.watch, 'tomosha');
  assert.deepEqual([seen.g.moves, seen.g.eyes, 'chat' in seen.g], [[], 1, false]);
  await player.see((m) => m.t === 'eyes' && m.n === 1, 'koʻz soni');
  eye.send({ t: 'react', emoji: '🌹' });
  eye.send({ t: 'resign' });
  eye.send({ t: 'chat', text: 'salom' });
  eye.send({ t: 'react', emoji: '👏' });
  assert.equal((await player.see((m) => m.t === 'cheer', 'stiker')).emoji, '👏');
  assert.ok(!player.all.some((m) => m.g?.status === 'done' || m.g?.chat?.length || m.emoji === '🌹'));
  player.send({ t: 'quit' });
  await eye.see((m) => m.g && m.g.status !== 'active', 'oʻyin yopildi');
  for (const c of [s, eye, player]) c.close();
});

async function form(id, age, gender, want, sub = true) {
  await press(id, 'datebot');
  if (sub) await msg(ADMIN, `/obuna ${id} 30`);
  await msg(id, String(age));
  if (age < 18) return;
  await press(id, `gender:${gender}`);
  await press(id, `want:${want}`);
  await msg(id, 'Toshkent');
  await msg(id, 'Shaxmatni <yaxshi> koʻraman');
  await press(id, 'nophoto');
}

test('efir: ulanish, suhbat, restart, like, keyingisi va shikoyat', async () => {
  await form(61, 30, 'm', 'f');
  await form(62, 28, 'f', 'm');
  await form(63, 27, 'm', 'any');
  await press(61, 'live');
  assert.match(lastText(61), /Siz efirdasiz/);
  await press(63, 'live'); // 61 faqat qizlarni qidiryapti
  assert.match(lastText(63), /Siz efirdasiz/);
  await press(62, 'live');
  assert.match(lastText(61), /Suhbatdosh topildi/);
  assert.match(lastText(62), /&lt;61&gt;/);

  await msg(61, 'salom <b>');
  assert.equal(lastText(62), '<b>U&lt;61&gt;:</b> salom &lt;b&gt;');
  await stop();
  await boot();
  await msg(62, undefined, { voice: { file_id: 'v', duration: 1 } });
  assert.equal(last(61).from_chat_id, 62);
  const n = sent.filter((m) => m.chat_id === 61).length;
  await msg(62, undefined, { photo: [{ file_id: 'p' }] });
  assert.equal(sent.filter((m) => m.chat_id === 61).length, n, 'rasm yetkazilmaydi');

  await msg(61, '❤️ Yoqdi');
  assert.match(lastText(62), /Siz bilan tanishmoqchi/);
  await msg(62, '❤️ Yoqdi');
  assert.match(lastText(62), /bir-biringizga yoqdingiz/);
  assert.ok(!/t\.me|tg:\/\//.test(lastText(62) + lastText(61)), 'Telegram profili chiqmaydi');

  await msg(62, '➡️ Keyingisi'); // endi kutib turgan 63 bilan ulanadi
  await saw(61, /Suhbat tugadi/);
  assert.match(lastText(62), /&lt;63&gt;/);
  await msg(61, 'bu hech kimga bormaydi');
  assert.match(lastText(61), /Menyudan tanlang/);

  await msg(63, 'yomon gap');
  await msg(62, '🚫 Shikoyat');
  assert.match(lastText(ADMIN), /63: yomon gap/);
  assert.match(lastText(63), /gaplashasizmi/);
  await press(62, 'live');
  await press(63, 'live');
  assert.match(lastText(63), /Siz efirdasiz/, 'bloklanganlar ulanmaydi');
  await press(62, 'hide');
  await press(63, 'livestop');
  assert.match(lastText(63), /Efirdan chiqdingiz/);
  for (const id of [61, 62, 63]) await press(id, 'wipeyes');
});

test('oʻyinli uchrashuv: taklif, rad etish, oʻyin, savol va durang', async () => {
  await form(71, 30, 'm', 'f');
  await form(72, 28, 'f', 'm');
  await press(71, 'live');
  await press(72, 'live');
  await press(72, 'duelyes:chess');
  assert.match(lastText(72), /eskirgan/, 'taklifsiz boshlab boʻlmaydi');

  await msg(71, '💘 Oʻyin oʻynaymiz');
  await press(71, button(last(71), /Shaxmat/).callback_data);
  await press(72, button(last(72), /Hozir emas/).callback_data);
  assert.match(lastText(71), /hozir oʻynamoqchi emas/);

  const play = async (finish) => {
    await press(71, 'duel:checkers');
    const n = sent.length;
    await press(72, button(last(72), /Roziman/).callback_data);
    const start = await until(() => sent.slice(n).find((m) => m.chat_id === 71 && /Raqib topildi/.test(m.text)), 'start');
    const [x, y] = [await board(71, gameIdOf(start)), await board(72, gameIdOf(start))];
    const [w, b] = x.state.me === 'w' ? [x, y] : [y, x];
    for (const side of [w, b]) {
      await until(() => side.state.moves.length, 'navbat');
      await move(side, side.state.moves[0].id);
    }
    await msg(71, 'oʻyin paytida ham suhbat');
    assert.match(lastText(72), /oʻyin paytida ham suhbat/);
    await finish(x, y);
  };

  await play((x) => x.send({ t: 'resign' })); // 71 yutqazdi, 72 so'raydi
  const pick = await saw(72, /savol sizdan/);
  const q = pick.reply_markup.inline_keyboard[0][0];
  await press(71, q.callback_data);
  assert.match(lastText(71), /eskirgan/, 'yutqazgan savol bera olmaydi');
  await press(72, q.callback_data);
  assert.ok(lastText(71).includes(pick.text.match(/^1\. (.+)$/m)[1]));
  await press(72, q.callback_data);
  assert.match(lastText(72), /eskirgan/, 'faqat bitta savol');
  await msg(71, 'mening javobim');
  assert.match(lastText(72), /mening javobim/);

  await play(async (x, y) => {
    x.send({ t: 'draw' });
    await until(() => y.state.drawFrom, 'durang');
    y.send({ t: 'draw' });
  });
  assert.equal((await saw(71, /ikkalangiz ham javob/)).text, (await saw(72, /ikkalangiz ham javob/)).text);

  // o'yin natijasi ostidagi shikoyat suhbatni ham uzadi
  const over = sent.findLast((m) => m.chat_id === 72 && /Durang.*kelishuv/.test(m.text));
  await press(72, button(over, /Shikoyat/).callback_data);
  await saw(71, /Suhbat tugadi/);
  for (const id of [71, 72]) await press(id, 'wipeyes');
});

test('turnir: yozilish, jonli oʻyin, natija va toʻxtash', async () => {
  // turnir hozir ketayotgan qilib qayta ishga tushiramiz
  const now = new Date(Date.now() + 5 * 3600e3 - 60e3).toISOString();
  await stop();
  await boot({ TOUR_START: now.slice(11, 16) });
  await msg(81, '👑 Kechki turnir');
  assert.match(lastText(81), /Hozir ketyapti/);
  await press(81, button(last(81), /eslatish/).callback_data);
  assert.match(lastText(81), /eslataman/);
  for (const id of [81, 82]) await press(id, 'tjoin');
  const start = await until(() => sent.find((m) => m.chat_id === 81 && /Turnir oʻyini/.test(m.text)), 'turnir', 400);
  assert.match(start.text, /Har biringizga 3 daqiqa/);
  const [x, y] = [await board(81, gameIdOf(start)), await board(82, gameIdOf(start))];
  const [w, b] = x.state.me === 'w' ? [x, y] : [y, x];
  for (const side of [w, b]) {
    await until(() => side.state.moves.length, 'navbat');
    await move(side, side.state.moves[0].id);
  }
  x.send({ t: 'resign' });
  await saw(82, /\+2 ochko/);
  await press(82, 'ttable');
  assert.match(lastText(82), /🥇 <b>U&lt;82&gt;<\/b> - 2 ochko/);
  await press(82, 'tleave');
  await press(81, 'tleave');
});

test('tanishuv: anketa, oʻzaro like, 18+ cheklovi, shikoyat va ban', async () => {
  await form(21, 25, 'm', 'f');
  assert.match(lastText(21), /yangi anketalar yo'q/);
  await form(22, 24, 'f', 'm');
  assert.match(lastText(22), /&lt;21&gt;/);
  assert.ok(!/t\.me|tg:\/\//.test(lastText(22)), 'kontakt oldindan ochilmasligi kerak');
  await press(22, 'like:21');
  assert.match(lastText(21), /Siz bilan tanishmoqchi/);
  await press(21, button(last(21), /Tanishish/).callback_data);
  assert.ok(!/t\.me|tg:\/\//.test((await saw(22, /bir-biringizga yoqdingiz/)).text), 'Telegram profili chiqmaydi');
  assert.ok(!/t\.me|tg:\/\//.test((await saw(21, /bir-biringizga yoqdingiz/)).text));

  await form(23, 16);
  assert.match(lastText(23), /18 yoshdan/);
  await press(23, 'datebot');
  assert.match(lastText(23), /18 yoshdan/);
  await press(23, 'show');
  assert.match(lastText(23), /18 yoshdan/);

  // ikkala 18+ o'yinchi uchun erkin chat ochiq
  const g = await startGame(21, 22, '⚫ Shashka');
  assert.equal(g.w.state.freeChat, true);
  g.w.send({ t: 'resign' });
  await saw(21, /bekor qilindi/);

  await press(22, 'rep:21');
  await saw(ADMIN, /Shikoyat \(jami 1 ta\)/);
  await msg(21, '⚫ Shashka');
  await msg(22, '⚫ Shashka');
  assert.match(lastText(22), /qidirilmoqda/, 'bloklanganlar juftlashmaydi');
  await press(22, 'ban:21');
  const n = sent.length;
  await msg(21, '👤 Profil');
  assert.ok(sent.length > n, 'oddiy foydalanuvchi ban qila olmaydi');
  await press(ADMIN, 'ban:21');
  const k = sent.length;
  await msg(21, '👤 Profil');
  assert.equal(sent.length, k);
});

const CHAT = -1009000000001;
const inGroup = (id, text) =>
  post({ message: { message_id: update, date: 1, from: who(id).from, chat: { id: CHAT, type: 'supergroup', title: 'G' }, text, ...(text.startsWith('/') ? { entities: [{ type: 'bot_command', offset: 0, length: text.split(' ')[0].length }] } : {}) } });
const tap = (id, data) =>
  post({ callback_query: { id: String(update), from: who(id).from, chat_instance: '1', data, message: { message_id: 1, date: 1, chat: { id: CHAT, type: 'supergroup', title: 'G' }, text: 'x' } } });
const callApi = async (id, name, body) => {
  const res = await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': initData(id) }, body: JSON.stringify(body || {}) });
  return { status: res.status, ...(await res.json()) };
};

test("do'stlar: havola, so'rov, o'yinga chaqirish, topshiriq va taklif sovg'asi", async () => {
  await msg(701, '/start');
  await msg(701, '🤝 Doʻstlarim');
  const link = /start=(r_[0-9a-f]{32})/.exec((await saw(701, /Havolangiz/)).caption)[1];
  await msg(702, `/start ${link}`);
  await saw(702, /taklif qildi, endi doʻstsiz/);
  await saw(701, /Havolangiz orqali <b>U&lt;702&gt;/);
  const mine = await callApi(701, 'friends');
  assert.equal(mine.list.length, 1);
  assert.equal(mine.list[0].state, 'on');
  assert.ok(!/70[12]"|:70[12]/.test(JSON.stringify(mine.list.map(({ name, ...u }) => u))), 'Telegram ID chiqmaydi');

  // begonani chaqirib bo'lmaydi
  await msg(703, '/start');
  assert.equal((await callApi(703, 'challenge', { id: mine.list[0].id, kind: 'four' })).status, 400);
  assert.equal((await callApi(701, 'challenge', { id: mine.list[0].id, kind: 'constructor' })).status, 400);
  assert.equal((await callApi(701, 'challenge', { id: mine.list[0].id, kind: 'four' })).status, 200);
  assert.equal((await callApi(701, 'challenge', { id: mine.list[0].id, kind: 'four' })).status, 400, 'daqiqasiga bitta');
  const call = await saw(702, /sizni chaqiryapti: 🔴/);
  await press(702, button(call, /Oʻynaymiz/).callback_data);
  const id = gameIdOf(await saw(702, /Raqib topildi/));
  const [x, y] = [await board(701, id), await board(702, id)];
  const side = { [x.state.me]: x, [y.state.me]: y };
  await until(() => x.state.status === 'active' && y.state.status === 'active', 'boshlanish');
  for (const [c, col] of [['w', 0], ['b', 1], ['w', 0], ['b', 1], ['w', 0], ['b', 1], ['w', 0]]) {
    await until(() => side[c].state.moves.length, 'navbat');
    side[c].send({ t: 'move', id: String(col) });
  }
  await saw(701, /Taklif qilgan doʻstingiz <b>U&lt;702&gt;<\/b> birinchi oʻyinini oʻynadi: \+100/);
  await saw(702, /Birinchi oʻyin uchun \+50/);
  assert.equal((await callApi(701, 'quests')).list.length, 3);
  assert.equal((await callApi(701, 'quest', { key: 'chest' })).status, 400);
  await msg(701, '🎯 Topshiriqlar');
  await saw(701, /Bugungi topshiriqlar/);
  await msg(702, `/start ${link}`);
  await saw(702, /roʻyxatingizda/);

  // o'yindan keyingi so'rov
  const g = await startGame(704, 705, '🔴 Toʻrtta qator');
  for (const [c, col] of [['w', 0], ['b', 1], ['w', 0], ['b', 1], ['w', 0], ['b', 1], ['w', 0]]) {
    await until(() => g[c].state.moves.length, 'navbat');
    g[c].send({ t: 'move', id: String(col) });
  }
  await press(704, button(await saw(704, /yutdingiz|yutqazdingiz/), /doʻst boʻlamiz/).callback_data);
  const ask = await saw(705, /doʻstlikka qoʻshmoqchi/);
  assert.equal((await callApi(705, 'friends')).asks.length, 1);
  await press(705, button(ask, /Qoʻshish/).callback_data);
  await saw(704, /endi doʻstsiz/);
  assert.equal((await callApi(704, 'friends')).list.length, 1);
});

test("guruhda stol: ochish, qo'shilish, restart va natija", async () => {
  const seen = () => sent.filter((m) => m.chat_id === CHAT);
  await inGroup(711, 'salom hammaga');
  await inGroup(711, '/start@boshqa_bot');
  await inGroup(711, '🎁 Kunlik sovgʻa');
  assert.equal(seen().length, 0, 'guruh gaplariga aralashmaydi');
  await inGroup(711, '/oyin@oyin_test_bot');
  const hello = await saw(CHAT, /Guruhda oʻynaymiz/);
  assert.ok(!hello.reply_markup.keyboard, 'guruhga menyu klaviaturasi chiqmaydi');
  await tap(711, 'gk:ludo');
  await until(() => edits.some((m) => m.chat_id === CHAT && /Ludo[^]*Necha kishi/.test(m.text)), 'oʻlcham');
  await tap(711, 'gn:ludo:99');
  await tap(711, 'gn:constructor:2');
  await tap(711, 'gn:ludo:3');
  const poster = await saw(CHAT, /Stolda \(0\/3\)/);
  assert.ok(!JSON.stringify(poster.reply_markup).includes('web_app'), 'guruhda ilova tugmasi ishlamaydi');
  const payload = /start=(p_\w+)/.exec(button(poster, /Qoʻshilish/).url)[1];
  await tap(711, `gs:${payload.slice(2)}`);
  await msg(711, `/start ${payload}`);
  await saw(711, /stolda 1 kishi/);
  await until(() => edits.some((m) => /Stolda \(1\/3\): U&lt;711&gt;/.test(m.text) && m.message_id === 1), 'guruh xabari');
  await stop();
  await boot({ PARTY_TURN_MS: '20' });
  await msg(712, `/start ${payload}`);
  await saw(712, /stolda 2 kishi/);
  assert.equal((await callApi(711, 'friends')).list.length, 0, 'guruh stoli doʻst qilib qoʻymaydi');
  await tap(713, `gs:${payload.slice(2)}`);
  assert.ok(!edits.some((m) => /boshlandi/.test(m.text)), 'stolda yoʻq odam boshlay olmaydi');
  await tap(712, `gs:${payload.slice(2)}`);
  await until(() => edits.some((m) => m.chat_id === CHAT && /Ludo boshlandi/.test(m.text)), 'boshlandi');
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(!seen().some((m) => /natija/.test(m.text)), 'ochmagan odam oʻrniga robot oʻynamaydi');
  for (const user of [711, 712]) {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    ws.on('error', () => {});
    ws.on('open', () => ws.send(JSON.stringify({ t: 'party', id: payload.slice(2), initData: initData(user) })));
    ws.on('message', (raw) => {
      const m = JSON.parse(raw);
      if (m.t === 'party' && m.g.moves?.length) ws.send(JSON.stringify({ t: 'move', id: m.g.moves[0].id }));
    });
  }
  await until(() => seen().some((m) => /Ludo: natija[^]*🥇/.test(m.text)), 'natija', 1600);
  assert.equal(seen().length, 3);
  await stop();
  await boot();
});

test('tanishuv 2: rasm, moslik, juftlik, super like, qaytarish, ovoz, reaksiya va belgi', async () => {
  const call = async (id, name, body = {}, headers = {}) => {
    const res = await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': initData(id), ...headers }, body: Buffer.isBuffer(body) ? body : JSON.stringify(body) });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 300));
      return call(id, name, body, headers);
    }
    return { status: res.status, ...(await res.json()) };
  };
  const reg = async (id, gender, want, extra = {}) => {
    await msg(id, '/start');
    return call(id, 'save', { age: 25, gender, want, city: 'Termiz', about: '', ...extra });
  };
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]);
  await reg(801, 'm', 'f', { filters: { city: true } });
  const zero = [0, 0, 0, 0, 0, 0, 0];
  for (const bad of [[0], [0, 0, 0, 0, 0, 0, 3], 'x', { length: 7 }]) assert.equal((await call(801, 'save', { quiz: bad })).status, 400);
  assert.deepEqual((await call(801, 'save', { quiz: zero })).quiz, zero);
  assert.equal((await call(801, 'save', { name: 'Ali 90 123' })).status, 400);
  assert.equal((await call(801, 'save', { name: 'U<801>' })).name, 'U<801>', 'oʻzgarmagan ism oʻtadi');
  assert.equal((await call(801, 'save', { name: 'Jasur' })).name, 'Jasur');
  await msg(801, '/start');
  assert.equal((await call(801, 'me')).name, 'Jasur');
  await reg(802, 'f', 'm', { quiz: zero });
  await reg(803, 'f', 'm', { quiz: [2, 2, 2, 2, 2, 2, 2] });
  await reg(804, 'f', 'm');

  // rasmlar
  assert.ok((await call(802, 'photo', jpeg)).photo);
  assert.equal((await call(802, 'photodel')).photo, null);
  for (let i = 0; i < 2; i++) assert.ok((await call(802, 'photo', jpeg)).photo, 'yangisi eskisining oʻrniga');
  const get = (u) => fetch(`http://localhost:${port}/app/${u}`);

  // moslik, kun juftligi
  let d = await call(801, 'deck');
  assert.deepEqual(d.people.map((p) => p.fit).sort(), [0, 100, null].sort());
  assert.equal(d.people[0].fit, 100, 'moslari oldinda');
  assert.equal(d.pair.id, d.people[0].id);
  assert.equal((await get(d.people[0].photo)).status, 200);
  const [p802, p804, p803] = d.people.map((p) => p.id);

  // o'tkazish va qaytarish
  await call(801, 'swipe', { id: p803, like: false });
  assert.equal((await call(801, 'undo', { id: p803 })).person.id, p803);
  assert.equal((await call(801, 'undo', { id: p803 })).person, null);

  // super like kuniga 1 ta, juftlik javobdan keyin yo'qoladi
  const twice = await Promise.all([call(801, 'swipe', { id: p802, like: true, super: true }), call(801, 'swipe', { id: p804, like: true, super: true })]);
  assert.deepEqual(twice.map((r) => r.status).sort(), [200, 400]);
  const [star, other] = twice[0].status === 200 ? [802, 804] : [804, 802];
  await saw(star, /Super like!/);
  assert.equal((await call(801, 'me')).supers, 0);
  const mine = (await call(star, 'matches')).likers[0];
  assert.equal(mine.sup, true);
  assert.equal((await call(star, 'deck')).people[0].sup, true, 'super like bosgan birinchi chiqadi');
  if (star !== 802) await call(801, 'swipe', { id: p802, like: true });
  assert.equal((await call(801, 'deck')).pair, null);
  const p801 = (await call(802, 'matches')).likers[0].id;
  assert.equal((await call(802, 'swipe', { id: p801, like: true })).match.fit, 100);
  await call(801, 'allow', { id: p802 });
  await call(802, 'allow', { id: p801 });

  // ovozli xabar
  const wav = (sec, rate = 16000) => {
    const b = Buffer.alloc(44 + sec * 32000);
    b.write('RIFF', 0); b.write('WAVEfmt ', 8); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt16LE(16, 34);
    return b;
  };
  const to = (id) => ({ 'X-Peer': id });
  assert.equal((await call(801, 'voice', jpeg, to(p802))).status, 400);
  assert.equal((await call(801, 'voice', wav(3, 8000), to(p802))).status, 400);
  assert.equal((await call(801, 'voice', wav(3), to(p804))).status, 404, 'matchsiz yuborib boʻlmaydi');
  assert.equal((await call(801, 'voice', wav(3), to(p802))).status, 402, 'yigitdan qizga ovoz ham obuna bilan');
  await msg(ADMIN, '/obuna 801 30');
  assert.equal((await call(801, 'voice', wav(3), to(p802))).status, 200);
  await msg(ADMIN, '/obuna 801 0');
  await saw(802, /ovozli xabar yubordi/);
  assert.equal((await call(801, 'messages', { id: p802 })).read, 0);

  const ws = new WebSocket(`ws://localhost:${port}/ws`);
  const got = [];
  ws.on('message', (raw) => got.push(JSON.parse(raw)));
  await new Promise((r) => ws.on('open', r));
  ws.send(JSON.stringify({ t: 'app', initData: initData(801) }));
  await new Promise((r) => setTimeout(r, 100));
  const v = (await call(802, 'messages', { id: p801 })).messages[0];
  assert.deepEqual([v.kind, v.sec, v.text], ['voice', 3, '']);
  assert.ok(!JSON.stringify(v).includes('yuklangan'), 'file_id chiqmaydi');
  const sound = await get(v.url);
  assert.deepEqual([sound.status, sound.headers.get('content-type')], [200, 'audio/wav']);
  assert.equal((await get(v.url.replace(/.$/, (c) => (c === '0' ? '1' : '0')))).status, 404);
  await until(() => got.some((x) => x.t === 'read' && x.id === v.id), 'oʻqildi');
  assert.equal((await call(801, 'messages', { id: p802 })).read, v.id);

  // yozmoqda va reaksiya
  await call(802, 'typing', { id: p801 });
  await until(() => got.some((x) => x.t === 'typing' && x.from === p802), 'yozmoqda');
  assert.equal((await call(803, 'typing', { id: p801 })).status, 404);
  assert.equal((await call(802, 'react', { id: p801, msg: v.id, emoji: '<b>' })).status, 400);
  assert.deepEqual((await call(802, 'react', { id: p801, msg: v.id, emoji: '🔥' })).react, ['🔥']);
  await until(() => got.some((x) => x.t === 'mreact' && x.id === v.id), 'reaksiya');
  assert.equal((await call(802, 'messages', { id: p801 })).messages[0].my, '🔥');
  assert.deepEqual((await call(802, 'react', { id: p801, msg: v.id, emoji: null })).react, []);

  // haqiqiy odam belgisi
  assert.equal((await call(804, 'verify')).status, 400, 'avval rasm');
  const { pose } = await call(802, 'verify');
  assert.equal((await call(802, 'verify')).pose, pose, 'holat almashtirib olinmaydi');
  const both = await Promise.all([call(802, 'selfie', jpeg), call(802, 'selfie', jpeg)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 400]);
  const ask = await saw(ADMIN, /Tasdiqlash №/);
  assert.ok(ask.caption.includes(pose));
  // Belgi darrov beriladi, admin keyin bekor qila oladi.
  await saw(802, /belgisi qoʻyildi/);
  assert.equal((await call(802, 'me')).verified, true);
  await press(802, button(ask, /Belgini olish/).callback_data);
  assert.equal((await call(802, 'me')).verified, true, 'faqat admin');
  await press(ADMIN, button(ask, /Toʻgʻri/).callback_data);
  assert.ok(!sent.some((m) => m.chat_id === 802 && /Tasdiqlandingiz/.test(m.text || '')), 'ikkinchi xabar ketmaydi');
  await press(ADMIN, button(ask, /Belgini olish/).callback_data);
  assert.equal((await call(802, 'me')).verified, true, 'ikkinchi qaror oʻtmaydi');
  assert.equal((await call(802, 'photo', jpeg)).verified, false, 'yangi rasm - qayta tasdiqlash');
  // so'rov kutayotganda rasm almashtirilsa, eski tugma ishlamaydi
  await call(803, 'photo', jpeg);

  // suhbatdagi rasm: qizga bepul, yigitda bepul xabar tugagan
  assert.equal((await call(802, 'pic', Buffer.alloc(300), to(p801))).status, 400, 'rasm emas');
  assert.equal((await call(804, 'pic', jpeg, to(p803))).status, 404, 'matchsiz rasm ketmaydi');
  assert.equal((await call(801, 'pic', jpeg, to(p802))).status, 402, 'rasm ham xabar');
  for (let i = 0; i < 2; i++) assert.equal((await call(802, 'pic', jpeg, to(p801))).status, 200);
  const pic = (await call(801, 'messages', { id: p802 })).messages.at(-1);
  assert.deepEqual([pic.kind, pic.text, pic.mine], ['pic', '', false]);
  assert.ok(!JSON.stringify(pic).includes('yuklangan'), 'file_id chiqmaydi');
  const seen = await get(pic.url);
  assert.deepEqual([seen.status, seen.headers.get('content-type')], [200, 'image/jpeg']);
  assert.equal((await get(pic.url.replace(/.$/, (c) => (c === '0' ? '1' : '0')))).status, 404);
  assert.equal((await get(pic.url.replace('pic/', 'voice/'))).status, 404);
  assert.equal((await call(801, 'matches')).matches.find((p) => p.id === p802).last.text, '📷 Rasm');
  await call(803, 'verify');
  await call(803, 'selfie', jpeg);
  const old = await until(() => sent.filter((m) => m.chat_id === ADMIN && /Tasdiqlash №/.test(m.caption || '')).at(1), 'ikkinchi soʻrov');
  await call(803, 'photo', jpeg);
  await press(ADMIN, button(old, /Toʻgʻri/).callback_data);
  assert.equal((await call(803, 'me')).verified, false);

  const files = () => sent.filter((m) => m.chat_id === ADMIN && /Shikoyatdagi ovozli/.test(m.caption || '')).length;
  await call(802, 'report', { id: p801 });
  await until(() => files() === 1, 'ovoz adminga boradi');
  await call(801, 'report', { id: p802 });
  await until(() => sent.filter((m) => m.chat_id === ADMIN && /Shikoyatdagi rasm/.test(m.caption || '')).length === 2, 'rasmlar adminga boradi');
  ws.close();
  for (const id of [801, 802, 803, 804]) await press(id, 'wipeyes');
  const gone = await call(802, 'me');
  assert.deepEqual([gone.photo, gone.quiz, gone.verified], [null, null, false]);
  assert.ok(other);
});

test('video efir: boshlash, koʻrish, oʻtkazish, oʻzi ulanish, signal, yozish va shikoyat', async () => {
  const call = async (id, name, body = {}, headers = {}) => {
    const res = await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': initData(id), ...headers }, body: Buffer.isBuffer(body) ? body : JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  const join = async (id) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    const c = { got: [], ws, send: (a, data) => ws.send(JSON.stringify({ t: 'cast', a, ...data })) };
    c.last = (a) => c.got.filter((m) => m.a === a).at(-1);
    c.count = (a) => c.got.filter((m) => m.a === a).length;
    c.wait = (a, n = 1) => until(() => c.count(a) >= n && c.last(a), `${id}: ${a} ${n}`);
    ws.on('message', (raw) => {
      const m = JSON.parse(raw);
      if (m.t === 'cast') c.got.push(m);
    });
    await new Promise((r) => ws.on('open', r));
    ws.send(JSON.stringify({ t: 'app', initData: initData(id) }));
    return c;
  };
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const id of [901, 902, 903, 904, 905, 906]) {
    await msg(id, '/start');
    if (id < 906) await call(id, 'save', { age: 25, gender: id % 2 ? 'm' : 'f', want: 'any', city: 'Nukus', about: '' });
  }
  await msg(901, '📡 Efirda tanishish');
  await saw(901, /Video efir/);
  const [a, b, v, w, teen] = await Promise.all([901, 902, 903, 904, 906].map(join));
  teen.send('start');
  assert.match((await teen.wait('error')).text, /18\+/);
  v.send('next');
  await v.wait('none');
  a.send('start');
  assert.ok((await a.wait('live')).config.iceServers.length);
  const first = await v.wait('watch'); // kutib turgan odam o'zi ulanadi
  assert.equal(first.person.name, 'U<901>');
  assert.ok(!JSON.stringify(first).includes('901,') && !JSON.stringify(first).includes('user901'));
  const { peer } = await a.wait('viewer');

  // signal faqat shu ikki kishi orasida
  a.send('sig', { peer, data: { sdp: 'x' } });
  assert.deepEqual((await v.wait('sig')).data, { sdp: 'x' });
  v.send('sig', { data: { candidate: 1 } });
  assert.equal((await a.wait('sig')).peer, peer);
  w.send('sig', { peer, data: { sdp: 'begona' } });
  await pause(100);
  assert.equal(v.count('sig'), 1);

  v.send('heart');
  await a.wait('heart');
  v.send('say', { text: 'Salom! 👋' });
  assert.equal((await a.wait('say')).peer, peer);
  assert.equal((await v.wait('say')).peer, undefined);
  await pause(750);
  v.send('say', { text: 'bepul' });
  await a.wait('say', 2);
  await pause(750);
  v.send('say', { text: 'pullik' });
  await v.wait('pay');

  // yagona efirni o'tkazdi: qaytarilmaydi, yangisi boshlansa ulanadi
  v.send('next');
  assert.equal((await v.wait('none', 2)).only, true);
  await a.wait('gone');
  w.send('next');
  await w.wait('watch');
  w.send('leave');
  await a.wait('gone', 2);
  await pause(150);
  assert.equal(v.count('watch'), 1);
  assert.equal((await call(903, 'streams')).n, 1);
  b.send('start');
  assert.equal((await v.wait('watch', 2)).person.name, 'U<902>');
  await pause(320);
  v.send('next');
  assert.equal((await v.wait('watch', 3)).person.name, 'U<901>', 'navbat bilan aylanadi');
  // efirchi bloklasa, qayta kirolmaydi
  a.send('kick', { peer: a.last('viewer').peer });
  await v.wait('end');
  v.send('next');
  assert.equal((await v.wait('watch', 4)).person.name, 'U<902>');
  // efirchi uzilib qolsa, tomoshabin xabar oladi
  b.ws.close();
  await v.wait('end', 2);

  // 3 ta shikoyat: efir o'chadi va 24 soat yopiladi
  const p901 = first.person.id;
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]);
  assert.equal((await call(905, 'snap', jpeg, { 'X-Peer': p901 })).status, 400, 'koʻrmagan odam shikoyat qila olmaydi');
  const x = await join(905);
  x.send('next');
  await x.wait('watch');
  for (const id of [903, 904]) assert.equal((await call(id, 'snap', jpeg, { 'X-Peer': p901 })).status, 200);
  assert.equal((await call(903, 'snap', jpeg, { 'X-Peer': p901 })).status, 200);
  assert.equal(a.count('over'), 0, 'bir odamning ikki shikoyati bitta sanaladi');
  assert.equal((await call(905, 'snap', Buffer.alloc(0), { 'X-Peer': p901 })).status, 200);
  assert.match((await a.wait('over')).text, /shikoyat/);
  await x.wait('end');
  await saw(ADMIN, /24 soat efir qila olmaydi/);
  a.send('start');
  assert.match((await a.wait('error')).text, /Shikoyatlar/);
  for (const c of [a, v, w, x, teen]) c.ws.close();
  for (const id of [901, 902, 903, 904, 905]) await press(id, 'wipeyes');
});

test('/id oʻz raqamini aytadi, /efir faqat adminga javob beradi', async () => {
  await msg(951, '/start');
  await msg(951, '/id');
  await saw(951, /ID raqamingiz: 951/);
  await msg(951, '/efir');
  assert.ok(!/Cloudflare/.test(lastText(951)));
  await msg(ADMIN, '/start');
  await msg(ADMIN, '/efir');
  await saw(ADMIN, /Cloudflare/);
});

test('admin boʻlimi: tugmalar, odamlar, shikoyat, karta; begonaga yopiq', async () => {
  for (const id of [961, 962]) await msg(id, '/start');
  const n = sent.length;
  await msg(961, '🛠 Admin');
  await msg(961, '/admin');
  await msg(961, '/odam 962');
  await msg(961, '/online');
  for (const data of ['adm:home', 'adm:on', 'adm:bots:0', 'adm:gone', 'adm:pay', 'adm:card', 'adm:new', 'adm:u:962', 'unban:962', 'ban:962', 'adm:s:961:30', 'adm:rep']) await press(961, data);
  assert.ok(!sent.slice(n).some((m) => /Admin boʻlimi|Hozir botda|962|obuna|Karta/i.test(m.text || '')), 'begona hech narsa koʻrmaydi');
  assert.ok(!JSON.stringify(last(961).reply_markup || {}).includes('🛠'));

  await msg(ADMIN, '/start');
  assert.match(JSON.stringify(last(ADMIN).reply_markup), /🛠 Admin/);
  await msg(ADMIN, '🛠 Admin');
  assert.match(lastText(ADMIN), /Hozir botda: <b>[1-9]\d*<[^]*Odamlar: <b>\d+/);
  await press(ADMIN, 'adm:on');
  assert.match(lastText(ADMIN), /Hozir botda: [1-9]\d* kishi[^]*Oʻynayapti: \d+[^]*Bugun oʻyin oʻynagan: \d+/);
  await msg(ADMIN, '/odam U<962');
  await press(ADMIN, button(last(ADMIN), /962/).callback_data);
  assert.match(lastText(ADMIN), /Obuna: yoʻq/);
  await press(ADMIN, button(last(ADMIN), /\+30 kun/).callback_data);
  await saw(962, /obunasi berildi/);
  await press(ADMIN, 'ban:962');
  await press(ADMIN, 'adm:ban');
  await press(ADMIN, button(last(ADMIN), /962/).callback_data);
  assert.match(lastText(ADMIN), /Bloklangan/);
  await press(ADMIN, button(last(ADMIN), /Blokdan/).callback_data);
  assert.match(lastText(ADMIN), /962: blokdan/);
  await press(ADMIN, `ban:${ADMIN}`);
  assert.match(lastText(ADMIN), /bloklab boʻlmaydi/);

  await press(ADMIN, 'adm:card');
  await msg(ADMIN, 'xato');
  assert.match(lastText(ADMIN), /Shunday yozing/);
  await msg(ADMIN, '8600 6666 7777 8888 Yangi Ega');
  assert.match(lastText(ADMIN), /Karta saqlandi/);
  await press(ADMIN, 'adm:card');
  assert.match(lastText(ADMIN), /8600 6666 7777 8888, Yangi Ega/);
  await press(961, 'adm:delcard:8600666677778888');
  await press(ADMIN, 'adm:card');
  assert.match(lastText(ADMIN), /7777 8888/, 'faqat admin oʻchiradi');
  await press(ADMIN, 'adm:delcard:8600666677778888');
  assert.match(lastText(ADMIN), /8888 oʻchirildi/);
  await press(ADMIN, 'adm:nocard');

  for (const [id, g] of [[963, 'm'], [964, 'f']]) await form(id, 25, g, g === 'm' ? 'f' : 'm', true);
  await fetch(`http://localhost:${port}/api/deck`, { method: 'POST', headers: { 'X-Init-Data': initData(963) }, body: '{}' })
    .then((r) => r.json()).then((d) => fetch(`http://localhost:${port}/api/report`, { method: 'POST', headers: { 'X-Init-Data': initData(963) }, body: JSON.stringify({ id: (d.people || d.list || d.deck).find((p) => p.name === 'U<964>').id }) }));
  await press(ADMIN, 'adm:rep');
  const seen = sent.filter((m) => m.chat_id === ADMIN && /Shikoyatlar: 1/.test(m.text || '') && /964/.test(m.text)).at(-1);
  assert.ok(seen, 'shikoyat roʻyxatda');
  const k = sent.length;
  await press(ADMIN, button(seen, /Koʻrib/).callback_data);
  await press(ADMIN, 'adm:rep');
  assert.ok(!sent.slice(k).some((m) => /964/.test(m.text || '')));
});

test('onlayn odamga taklif: rozi boʻlsa oʻyin boshlanadi, kech qolsa boshqa raqib qidiriladi, oʻchirsa kelmaydi', async () => {
  // 482 va 483 besh qatorni o'ynab ko'rgan, hozir bo'sh.
  for (const id of [482, 483]) {
    await msg(id, '/start');
    await press(id, 'bot:gomoku:easy');
    await until(() => last(id).reply_markup?.inline_keyboard?.[0][0].web_app, 'robot oʻyini');
    await press(id, `quit:${gameIdOf(last(id))}`);
    await saw(id, /bekor qilindi/);
  }
  await msg(481, '/start');
  await msg(481, '❌ Besh qator');
  const [a, b] = [await saw(482, /raqib qidiryapti\. Oʻynaysizmi/), await saw(483, /Oʻynaysizmi/)];
  assert.match(a.text, /Besh qator/);
  assert.doesNotMatch(a.text + b.text, /481/, 'taklifda ism yoʻq');
  const code = button(a, /Oʻynayman/).callback_data;
  await press(482, code);
  assert.match((await saw(482, /Raqib topildi/)).text, /U&lt;481&gt;/);
  await saw(481, /Raqib topildi/);
  assert.ok(!edits.some((e) => e.chat_id === 483 && /Besh qator/.test(e.text)), 'taklif oʻchib qolmaydi');
  await press(483, button(b, /Oʻynayman/).callback_data);
  await saw(483, /Besh qator: raqib qidirilmoqda/);
  await press(483, 'stop');
  await press(483, 'calls:1');
  assert.match(lastText(483), /endi kelmaydi/);
  await msg(483, '👤 Profil');
  assert.ok(button(last(483), /takliflarini yoqish/));
});

test('botni bloklagan odam tanishuvda koʻrinmaydi, qaytsa yana chiqadi', async () => {
  const ask = async (id, name, body = {}) =>
    (await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': initData(id) }, body: JSON.stringify(body) })).json();
  const member = (id, status) => post({ my_chat_member: { ...who(id), date: 1, old_chat_member: { user: { id: 1 }, status: 'member' }, new_chat_member: { user: { id: 1 }, status } } });
  await form(971, 25, 'm', 'f');
  await form(972, 25, 'f', 'm');
  // Anketa ko'p bo'lsa kartalar aralash keladi, shuning uchun bir necha marta qaraladi (soniyasiga so'rov cheklangan).
  const sees = async (id, other) => {
    for (let k = 0; k < 8; k++) {
      const { people } = await ask(id, 'deck');
      assert.ok(people, 'kartalar keldi');
      const found = people.find((p) => p.name === `U<${other}>`);
      if (found) return found.id;
      await new Promise((r) => setTimeout(r, 150));
    }
    return null;
  };
  const target = await sees(971, 972);
  assert.ok(target);

  await member(972, 'kicked');
  assert.equal(await sees(971, 972), null, 'bloklagach yoʻqoladi');
  assert.equal((await ask(971, 'swipe', { id: target, like: true })).gone, true);
  await member(972, 'member');
  assert.ok(await sees(971, 972), 'blokdan chiqarsa yana koʻrinadi');

  // Xabar kelmay qolgan holat: 403 dan bilinadi, odam o'zi yozsa qaytadi.
  left.add(972);
  await ask(971, 'swipe', { id: target, like: true });
  await msg(ADMIN, '/odam 972');
  await press(ADMIN, 'adm:u:972');
  assert.match(lastText(ADMIN), /Botni bloklab ketgan/);
  await press(ADMIN, 'adm:home');
  assert.match(edits.at(-1).text, /bloklab ketgan: 1/);
  await press(ADMIN, 'adm:gone');
  assert.match(lastText(ADMIN), /Nega ketishyapti[^]*bloklagan 1 /);
  assert.deepEqual((await ask(972, 'matches')).likers.map((p) => p.name), ['U<971>']);
  left.delete(972);
  await msg(972, '/start');
  await press(ADMIN, 'adm:u:972');
  assert.doesNotMatch(lastText(ADMIN), /Botni bloklab ketgan/);

  // Yoqtirgan odam ketsa, "sizni yoqtirganlar"da turmaydi.
  await member(971, 'kicked');
  assert.deepEqual((await ask(972, 'matches')).likers, []);
  await member(971, 'member');
});

test('admin anketa tayyorlaydi: egasi rozi boʻladi, admin ruxsat beradi, sovgʻa keladi', async () => {
  await msg(3001, '/start');
  await press(3001, 'adm:form');
  await press(ADMIN, 'adm:form');
  await saw(ADMIN, /Anketa qoʻshish/);
  await msg(ADMIN, 'Malika');
  await saw(ADMIN, /Hammasi yozilmagan/);
  await msg(ADMIN, undefined, { caption: 'Malika, 22, qiz, Samarqand, <b>Kitob', photo: [{ file_id: 'ph', width: 300, height: 300 }] });
  const made = await saw(ADMIN, /Shu havolani oʻsha odamga yuboring/);
  const code = made.text.match(/start=a_(\w+)/)[1];
  await press(ADMIN, `dr:${code}`);
  await press(ADMIN, `adm:fok:${code}`);
  await saw(ADMIN, /allaqachon hal qilingan/);
  await msg(3002, `/start a_${code}`);
  const offer = await saw(3002, /Siz uchun anketa tayyorlandi/);
  assert.ok(button(offer, /Toʻgʻri/));
  await press(3002, `dr:${code}`);
  await saw(3002, /Admin koʻrib chiqadi/);
  assert.ok(!sent.some((m) => m.chat_id === 3002 && /Anketangiz tayyor/.test(m.text || '')));
  assert.ok(button(await saw(ADMIN, /Anketa ruxsat kutyapti/), /Ruxsat/));
  await press(3002, `adm:fok:${code}`);
  await press(ADMIN, `adm:fok:${code}`);
  await saw(3002, /Anketangiz tayyor/);
  await saw(3002, /Anketangiz uchun sovgʻa/);
  assert.equal(sent.filter((m) => m.chat_id === 3001 && /ruxsat kutyapti|Anketa qoʻshish/.test(m.text || '')).length, 0);
  assert.deepEqual(broken, []);
});

test('himoya: sarlavhalar, begona webhook, buzilgan xabarlar va bloklangan odam', async () => {
  const page = await fetch(`http://localhost:${port}/app/love`);
  const policy = page.headers.get('content-security-policy');
  assert.match(policy, /script-src 'self' https:\/\/telegram.org;/);
  assert.match(policy, /frame-ancestors https:\/\/telegram.org/);
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(hook.secret?.length >= 32);
  const forged = await fetch(`http://localhost:${port}${hook.path}`, { method: 'POST', body: '{"update_id":1}' });
  assert.equal(forged.status, 403);
  for (const bad of ['%2e%2e/src/index.js', '..%2f.env', 'photo/a/w/b', 'face/x/y', 'constructor']) assert.equal((await fetch(`http://localhost:${port}/app/${bad}`)).status, 404, bad);

  // Har xil buzilgan xabar serverni yiqitmaydi.
  await msg(3101, '/start');
  const open = () => new Promise((ok) => { const ws = new WebSocket(`ws://localhost:${port}/ws`); ws.on('open', () => ok(ws)); ws.on('error', () => {}); });
  const odd = [undefined, null, 0, -1, 1e99, '', '__proto__', 'constructor', [], [[]], {}, { length: 5 }, true];
  const init = initData(3101);
  const KEYS = ['id', 'game', 'party', 'kind', 'moves', 'size', 'text', 'emoji', 'op', 'yes', 'age', 'a', 'peer', 'to', 'data', 'seed'];
  const TYPES = ['app', 'cast', 'local', 'join', 'party', 'move', 'again', 'search', 'quick', 'ink', 'chat', 'react', 'pay', 'visit', 'permit', 'draw', 'friend', 'leave', 'fill', 'constructor', null];
  for (const first of [{ t: 'app' }, { t: 'local', kind: 'chess', moves: [] }, { t: 'local', kind: 'nardi', moves: [] }]) {
    for (const x of odd) {
      const ws = await open();
      ws.send(JSON.stringify({ ...first, initData: init }));
      for (const t of TYPES) ws.send(JSON.stringify({ initData: init, ...Object.fromEntries(KEYS.map((k) => [k, x])), t, ...(t === 'cast' && { a: ['start', 'next', 'sig', 'say', 'heart', 'leave'][odd.indexOf(x) % 6] }) }));
      ws.send('{');
      ws.send('null');
      await new Promise((r) => setTimeout(r, 15));
      ws.close();
    }
  }
  for (const init of ['', 'hash=zz', 'hash=&user=%7B%22id%22%3A900%7D&auth_date=9999999999']) {
    const res = await fetch(`http://localhost:${port}/api/me`, { method: 'POST', headers: { 'X-Init-Data': init }, body: '{}' });
    assert.equal(res.status, 401);
  }
  assert.equal((await fetch(`http://localhost:${port}/`)).status, 200, 'server tirik');
  assert.equal(child.exitCode, null);

  // Bloklangan odamning ochiq oynasi yopiladi, yangisi ham ochilmaydi.
  const closes = (ws) => new Promise((ok, no) => { ws.on('close', ok); setTimeout(() => no(new Error('oyna yopilmadi')), 4000).unref(); });
  const ws = await open();
  ws.send(JSON.stringify({ t: 'app', initData: init }));
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(ws.readyState, 1);
  const gone = closes(ws);
  await press(ADMIN, 'ban:3101');
  await gone;
  const later = await open();
  const again = closes(later);
  later.send(JSON.stringify({ t: 'app', initData: init }));
  await again;

  // Xabar yogʻdirgan ulanish uziladi.
  const flood = await open();
  const cut = closes(flood);
  for (let i = 0; i < 3000; i++) flood.send('{"t":"x"}');
  await cut;
  // Tugmalarda Telegram ID yoʻq.
  const shown = sent.flatMap((m) => m.reply_markup?.inline_keyboard?.flat() || []).map((b) => b.callback_data).filter((d) => /^(like|skip|rep|fy|fn):/.test(d));
  for (const d of shown) assert.match(d, /:[0-9a-f]{32}$/);
});

test('sevishganlar uyi: havola, rozilik, xabarlar va sahifa', async () => {
  const call = async (id, name, body = {}) => (await fetch(`http://localhost:${port}/api/${name}`, { method: 'POST', headers: { 'X-Init-Data': initData(id) }, body: JSON.stringify(body) })).json();
  for (const f of ['juftlik', 'juftlik.css', 'juftlik.js', 'juftlik-rasm.js']) assert.equal((await fetch(`http://localhost:${port}/app/${f}`)).status, 200, f);
  for (const id of [3301, 3302]) {
    await msg(id, '/uy');
    await saw(id, /avval yoshingizni/);
    await press(id, 'agecheck');
    await saw(id, /Yoshingiz nechada/);
    await msg(id, '25');
    await new Promise((r) => setTimeout(r, 100));
  }
  await msg(3301, '/uy');
  const share = button(await saw(3301, /Sevganingizga havolani/), /yuborish/).url;
  const start = new URL(new URL(share).searchParams.get('url')).searchParams.get('start');
  assert.match(start, /^j_[0-9a-f]{32}$/);
  await msg(3302, `/start ${start}`);
  const asked = await saw(3302, /birga uy qurmoqchi/);
  assert.equal((await call(3302, 'couple')).pair, null, 'rozilik bermaguncha ochilmaydi');
  await press(3302, button(asked, /Roziman/).callback_data);
  await saw(3301, /rozi boʻldi/);
  assert.ok((await call(3301, 'couple')).pair.mate.name);
  await call(3301, 'coupleput', { item: 'devor', color: 1 });
  await saw(3302, /uyingizga <b>Devor<\/b>/);
  await call(3302, 'coupleanswer', { text: 'Kulishing' });
  await saw(3301, /savolga javob berdi/);
  assert.ok(!(sent.filter((m) => m.chat_id === 3301).some((m) => /Kulishing/.test(m.text || ''))), 'javob xabarda aytilmaydi');
});

test('kunlik oʻyin: botdan ulanish, doskada yurish va "navbat sizda" xabari', async () => {
  await msg(4901, '📨 Kunlik oʻyin');
  assert.match(lastText(4901), /albatta odam bilan/);
  await press(4901, 'ku:checkers');
  assert.match(lastText(4901), /joyingiz tayyor/);
  await press(4902, 'ku:checkers');
  const told = [await saw(4901, /Raqib topildi/), await saw(4902, /Raqib topildi/)];
  const id = new URL(told[0].reply_markup.inline_keyboard[0][0].web_app.url).searchParams.get('kunlik');
  const first = /Birinchi siz/.test(told[0].text) ? 4901 : 4902;
  const open = async (who, game = id) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    const got = [];
    ws.on('message', (raw) => got.push(JSON.parse(raw)));
    await new Promise((r) => ws.on('open', r));
    ws.send(JSON.stringify({ t: 'kunlik', id: game, initData: initData(who) }));
    await until(() => got.length, 'kunlik doska');
    return { ws, got };
  };
  const stranger = await open(4903);
  assert.equal(stranger.got[0].t, 'error');
  stranger.ws.close();
  const a = await open(first);
  const { g } = a.got[0];
  assert.ok(g.kunlik && g.moves.length);
  assert.ok(!/490[12]/.test(JSON.stringify({ ...g, id: 0, until: 0 }).replace(/U<\d+>/g, '')), 'Telegram ID chiqmaydi');
  a.ws.send(JSON.stringify({ t: 'move', id: g.moves[0].id }));
  await until(() => a.got.find((m) => m.g?.turn === 'b'), 'yurildi');
  await saw(first === 4901 ? 4902 : 4901, /yurdi, navbat sizda/);
  a.ws.send(JSON.stringify({ t: 'resign' }));
  await saw(first, /bekor qilindi/);
  a.ws.close();
  for (const [text, re] of [['🏅 Ustozlar yoʻli', /20 ta kompyuter raqib/], ['🗺 Viloyatlar jangi', /viloyatingizni tanlang/], ['🎁 Sandiq va sovgʻa', /7-kuni sandiqdan/]]) {
    await msg(4901, text);
    assert.match(lastText(4901), re);
  }
});
