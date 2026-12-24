// Mahalliy MQTT server va ikkita alohida brauzer bilan to'liq o'yinni sinaydi.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { Aedes } from 'aedes';
import { WebSocketServer, createWebSocketStream } from 'ws';
const { chromium } = createRequire(import.meta.url)('playwright');

const broker = await Aedes.createBroker();
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml' };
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
  const p = await cx.newPage(); p.on('pageerror', e => errors.push(e.message)); return p;
}
const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
const status = (p, t) => p.waitForFunction(t => document.getElementById('status').textContent.includes(t), t, { timeout: 15000 });
const has = (p, sq, pc) => p.waitForSelector(`[data-sq=${sq}] .${pc}`, { timeout: 15000 });
async function mv(p, a, b, drag) {
  await status(p, 'Sizning navbatingiz');
  if (!drag) { await p.click(`[data-sq=${a}]`); return p.click(`[data-sq=${b}]`); }
  const c = async s => { const r = await p.locator(`[data-sq=${s}]`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  await p.mouse.move(...await c(a)); await p.mouse.down(); await p.mouse.move(...await c(b), { steps: 5 }); await p.mouse.up();
}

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
assert.deepEqual(errors, []);
console.log('Hammasi o‘tdi');
process.exit(0);
