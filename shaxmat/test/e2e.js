// Mahalliy MQTT server va ikkita alohida brauzer bilan to'liq o'yinni sinaydi.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import { Aedes } from 'aedes';
import { WebSocketServer, createWebSocketStream } from 'ws';
const { chromium } = createRequire(import.meta.url)('playwright');

await import('./rules.js');
const broker = await Aedes.createBroker();
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json' };
const http = createServer((q, r) => {
  const f = q.url === '/' ? '/index.html' : q.url;
  try { const b = readFileSync('public' + f); r.setHeader('content-type', T[f.split('.').pop()]); r.end(b); } catch { r.statusCode = 404; r.end(); }
}).listen(0);
new WebSocketServer({ server: http, handleProtocols: () => 'mqtt' }).on('connection', (ws, q) => broker.handle(createWebSocketStream(ws), q));
const port = http.address().port, url = `http://localhost:${port}/`;

const br = await chromium.launch(), errors = [];
async function user(opt) {
  const cx = await br.newContext(opt);
  // ikkita ulanish: haqiqiy sozlamadagidek bir xabar bir necha marta keladi; uchinchisi ishlamaydi
  await cx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.BROKERS=['ws://localhost:${port}','ws://localhost:${port}','ws://localhost:1']` }));
  cx.setDefaultTimeout(8000);
  await cx.addInitScript(() => { // eshitilgan tovushlarni sanaymiz
    window.played = 0;
    for (const C of [OscillatorNode, AudioBufferSourceNode]) { const f = C.prototype.start; C.prototype.start = function (...a) { window.played++; return f.apply(this, a); }; }
  }); const p = await cx.newPage(); p.on('pageerror', e => errors.push(e.message)); return p;
}
const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
const status = (p, t) => p.waitForFunction(t => document.getElementById('status').textContent.includes(t), t, { timeout: 8000 });
const has = (p, sq, pc) => p.waitForSelector(`[data-sq=${sq}] .${pc}`, { timeout: 8000 });
async function mv(p, a, b, drag) {
  await status(p, 'Sizning navbatingiz');
  if (!drag) { await p.click(`[data-sq=${a}]`); return p.click(`[data-sq=${b}]`); }
  const c = async s => { const r = await p.locator(`[data-sq=${s}]`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  await p.mouse.move(...await c(a)); await p.mouse.down(); await p.mouse.move(...await c(b), { steps: 5 }); await p.mouse.up();
}

async function start(kind) {
  const P = await user({ viewport: { width: 1280, height: 800 } }), Q = await user({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  await P.goto(url); await P.fill('#name', 'Ali'); await P.check(`[value=${kind}]`, { force: true }); await P.check('[value=w]', { force: true });
  await shot(P, kind + '-home'); await P.click('#create'); const l = await P.inputValue('#link');
  await Q.goto(l); await Q.fill('#name', 'Vali'); await Q.waitForSelector('#join:enabled'); await Q.click('#join');
  return [P, Q, l];
}

async function chess() {
const A = await user({ viewport: { width: 1280, height: 800 } });
const B = await user({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
await A.goto(url); await shot(A, 'home');
await A.click('#create'); assert(await A.isVisible('#nameErr'));
await A.fill('#name', 'Ali'); await A.check('[value=w]', { force: true }); await A.click('#create');
await status(A, 'kuting'); await A.waitForTimeout(1500); await shot(A, 'invite');
const link = await A.inputValue('#link');
await B.goto(link); await B.waitForSelector('#join:enabled');
assert.match(await B.textContent('#title'), /Ali/); await shot(B, 'join');
await B.fill('#name', 'Vali'); await B.click('#join');
await mv(A, 'e2', 'e4', true); await has(B, 'e4', 'wp');
await B.click('[data-sq=e4]'); assert.equal(await B.locator('.sq.sel').count(), 0);
await mv(B, 'e7', 'e5'); await has(A, 'e5', 'bp');

await A.fill('#text', '<b>Salom</b> 😀'); await A.press('#text', 'Enter');
await B.waitForSelector('.msg'); assert.match(await B.textContent('.msg'), /<b>Salom<\/b> 😀/);
await B.fill('#text', 'Va alaykum'); await B.click('#say button'); await A.waitForSelector('.msg:not(.mine)');
await A.click('[data-sq=f1]'); await shot(A, 'game'); await shot(B, 'phone'); await A.click('[data-sq=f1]');
assert(await B.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

// sahifa yangilanganda holat saqlanadi; raqib yo'qligida qilingan yurish yetib keladi
await B.goto('about:blank'); await mv(A, 'd1', 'h5'); await A.waitForTimeout(300);
await B.goto(link); await has(B, 'h5', 'wq');
await mv(B, 'b8', 'c6'); await mv(A, 'f1', 'c4'); await mv(B, 'g8', 'f6'); await mv(A, 'h5', 'f7');
await status(A, 'Siz yutdingiz! Mot'); await status(B, 'Siz yutqazdingiz'); await shot(B, 'mate');

// qayta o'yin: ranglar almashadi
await A.click('#again'); await B.waitForFunction(() => /rozi/.test(document.getElementById('again').textContent)); await B.click('#again');
await mv(B, 'd2', 'd4'); await has(A, 'd4', 'wp');
// durang taklifi va taslim
await A.click('#draw'); await status(B, 'durang taklif qilmoqda'); await B.click('#draw');
await status(A, 'Durang. Kelish'); await status(B, 'Durang. Kelish');
await B.click('#again'); await A.click('#again'); await mv(A, 'a2', 'a4'); await status(B, 'Sizning');
await B.click('#resign'); await B.click('#askYes'); await status(A, 'Raqib taslim'); await status(B, 'yutqazdingiz');

// boshqa brauzerdan qaytish va tomoshabin
const C = await user(); await C.goto(link); await C.waitForSelector('#asG'); 
await C.waitForSelector('#watch', { state: 'visible' }); await C.click('#watch'); await status(C, 'Ali yutdi');
assert(!await C.isVisible('#say'));
const D = await user(); await D.goto(link); await D.click('#asG'); await status(D, 'yutqazdingiz');
assert.equal(await D.locator('.msg').count(), 2);
await A.click('#again'); await D.click('#again');
// 4-o'yin: piyodani aylantirish (D oq)
for (const [w, b] of [[['h2', 'h4'], ['g7', 'g5']], [['h4', 'g5'], ['h7', 'h6']], [['g5', 'h6'], ['a7', 'a6']], [['h6', 'h7'], ['a6', 'a5']]]) { await mv(D, ...w); await mv(A, ...b); }
await mv(D, 'h7', 'g8'); await shot(D, 'promo'); await D.click('#promo button >> nth=0'); await has(A, 'g8', 'wq');
}
async function shashka() {
const [E, F, l2] = await start('shashka');
await mv(E, 'c3', 'd4', true); await mv(F, 'b6', 'c5'); await status(E, 'olish majburiy');
await E.click('[data-sq=e3]'); assert.equal(await E.locator('.sq.sel').count(), 0);
await shot(E, 'shashka'); await mv(E, 'd4', 'b6'); await status(F, 'olish majburiy'); await mv(F, 'a7', 'c5');
await has(E, 'c5', 'bman'); await E.waitForTimeout(400); await shot(F, 'shashka-phone');
const W = await user(); await W.goto(l2); await W.click('#watch'); await has(W, 'c5', 'bman');
await F.reload(); await has(F, 'c5', 'bman');
assert(await F.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
// Tarmoqlanadigan zanjirli olish: har bir katak alohida bosiladi.
async function zanjir() {
  const game = ["e3-d4","d6-e5","d2-e3","e5-f4","g3:e5","e7-d6","h2-g3","d6:f4:d2:b4"], [P, Q] = await start('shashka');
  for (const [i, m] of game.entries()) {
    const p = i % 2 ? Q : P, path = m.split(/[-:]/);
    await status(p, 'Sizning navbatingiz');
    for (const [k, sq] of path.entries()) {
      if (await p.locator('#moves span').count() > i) break;
      if (k === 2 && i === game.length - 1) { assert.equal(await p.locator('.gone').count(), 1); await shot(p, 'zanjir'); }
      await p.click(`[data-sq=${sq}]`);
    }
    for (const x of [P, Q]) await x.waitForFunction(([i, m]) => document.querySelectorAll('#moves span')[i]?.textContent === m, [i, m]);
  }
}
// Har bir ovoz eshitiladigan darajada va buzilmasdan (peak < 1) chiqishini o'lchaydi.
async function ovoz() {
  const p = await user(); await p.goto(url);
  const { stdout } = await promisify(execFile)('npx', ['esbuild', 'src/sound.js', '--bundle', '--format=iife', '--global-name=S']);
  await p.addScriptTag({ content: stdout.replace('var S', 'window.S') });
  const peaks = await p.evaluate(async () => {
    const r = {};
    for (const [n, f] of Object.entries(S.SOUNDS)) {
      const ac = new OfflineAudioContext(1, 66150, 44100); f(ac, ac.destination, .005);
      r[n] = +(await ac.startRendering()).getChannelData(0).reduce((a, v) => Math.max(a, Math.abs(v)), 0).toFixed(2);
    }
    return r;
  });
  console.log('ovoz balandligi', JSON.stringify(peaks));
  for (const v of Object.values(peaks)) assert(v > .12 && v < 1);
  // o'zining va raqibning yurishi eshitiladi; o'chirilganda jim
  const [P, Q] = await start('chess'), n = x => x.evaluate(() => window.played);
  let a = await n(P), b = await n(Q);
  await mv(P, 'e2', 'e4'); await has(Q, 'e4', 'wp');
  assert(await n(P) > a && await n(Q) > b);
  await Q.click('#sound'); assert.match(await Q.textContent('#sound'), /chiq/); a = await n(P); b = await n(Q);
  await mv(Q, 'e7', 'e5'); await has(P, 'e5', 'bp'); await shot(Q, 'ovoz');
  assert(await n(P) > a); assert.equal(await n(Q), b);
  a = await n(P); await Q.click('#resign'); await Q.click('#askYes'); await status(P, 'yutdingiz'); assert.equal(await n(P), a + 4);
  await Q.reload(); await status(Q, 'yutqazdingiz'); assert.match(await Q.textContent('#sound'), /chiq/);
}
// Telefonda hammasi bitta ekranga sig'adi, sahifa surilmaydi, orqaga tugmasi avval so'raydi.
async function ilova() {
  const [P, Q, l] = await start('chess');
  await mv(P, 'e2', 'e4'); await has(Q, 'e4', 'wp');
  for (const [w, h] of [[360, 560], [360, 670], [390, 660], [412, 850], [768, 1024], [740, 340]]) {
    await Q.setViewportSize({ width: w, height: h }); await Q.waitForTimeout(150);
    await Q.evaluate(() => scrollTo(50, 200));
    const m = await Q.evaluate(() => {
      const q = i => document.getElementById(i).getBoundingClientRect(), b = q('board'), s = q('say'), d = document.scrollingElement;
      return { scroll: [scrollX, scrollY, d.scrollWidth - innerWidth, d.scrollHeight - innerHeight], b: [b.left, b.right, b.top, b.bottom], say: s.bottom, chat: q('chat').height, W: innerWidth, H: innerHeight };
    });
    console.log(`${w}x${h}`, 'taxta', Math.round(m.b[1] - m.b[0]), 'chat', Math.round(m.chat));
    assert(m.scroll.every(v => v <= 0), JSON.stringify(m));
    assert(m.b[0] >= 0 && m.b[1] <= m.W && m.b[2] >= 0 && m.b[3] <= m.H && m.say <= m.H, JSON.stringify(m));
    await shot(Q, `ilova-${w}x${h}`);
  }
  await Q.setViewportSize({ width: 390, height: 780 }); await Q.waitForTimeout(100);
  await Q.tap('#text'); await Q.setViewportSize({ width: 390, height: 430 }); await Q.waitForSelector('body.keys');
  await Q.keyboard.type('Salom'); await shot(Q, 'ilova-klaviatura'); await Q.keyboard.press('Enter'); await P.waitForSelector('.msg');
  await Q.setViewportSize({ width: 390, height: 780 }); await Q.waitForSelector('#board', { state: 'visible' });
  await Q.evaluate(() => history.back()); await Q.click('#ask [value=no]'); assert.equal(Q.url(), l);
  await mv(Q, 'e7', 'e5'); await has(P, 'e5', 'bp');
  await Q.evaluate(() => history.back()); await Q.click('#askYes'); await Q.waitForSelector('#resume', { state: 'visible' });
  await shot(Q, 'ilova-bosh'); await Q.click('#resume'); await has(Q, 'e5', 'bp');
  // yangi o'yin ochilganda havola ham, taxta ham ko'rinib turadi
  await Q.setViewportSize({ width: 360, height: 670 }); await Q.goto('about:blank'); await Q.goto(url);
  const cr = await Q.locator('#create').boundingBox(); assert(cr.y + cr.height <= 670);
  await shot(Q, 'ilova-bosh'); await Q.click('#create'); await status(Q, 'kuting');
  await shot(Q, 'invite-phone');
  const t = await Q.locator('#tg').boundingBox(), bd = await Q.locator('#board').boundingBox();
  assert(t.y + t.height <= 670 && bd.y >= 0 && bd.y + bd.height <= t.y);
  const man = await (await fetch(url + 'manifest.webmanifest')).json();
  for (const i of man.icons) assert.equal((await fetch(url + i.src)).status, 200);
}
async function xo() {
const [K, L] = await start('xo');
for (let i = 0; i < 4; i++) {
  await status(K, 'Sizning'); await K.click(`[data-sq=${'efgh'[i]}8]`);
  await status(L, 'Sizning'); const c = `[data-sq=${'efgh'[i]}9]`;
  await L.tap(c); await status(L, 'yana bir'); assert.equal(await L.locator('#board .o:not(.ghost)').count(), i); await L.tap(c);
}
await L.fill('#text', 'Zo‘r'); await L.click('#say button'); await K.waitForSelector('.msg');
await status(K, 'Sizning'); await K.click('[data-sq=i8]'); await status(K, 'Siz yutdingiz! Besh qator'); await status(L, 'yutqazdingiz');
assert.equal(await L.locator('.win').count(), 5); await shot(K, 'xo'); await shot(L, 'xo-phone');
await K.click('#again'); await L.click('#again'); await status(L, 'Sizning');
assert(await L.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

// Sinovlar bir-biriga bog'liq emas, shuning uchun parallel sinaladi.
const res = await Promise.allSettled([chess(), shashka(), zanjir(), ovoz(), ilova(), xo()]);
res.forEach((r, i) => console.log(['shaxmat', 'shashka', 'zanjirli olish', 'ovoz', 'ilova', 'besh qator'][i], r.status === 'fulfilled' ? 'o‘tdi' : r.reason.stack));
if (errors.length) console.log('sahifa xatolari:', [...new Set(errors)]);
process.exit(errors.length || res.some(r => r.status === 'rejected') ? 1 : 0);
