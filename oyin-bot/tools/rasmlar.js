// Bot suhbatidagi bo'lim rasmlarini chizadi: node tools/rasmlar.js (Playwright kerak).
// Rasm o'zgarsa, src/look.js dagi VERSION ni oshiring.
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const OUT = path.join(__dirname, '../public/img');
// nom: [sarlavha, tagidagi yozuv, emojilar, och rang, to'q rang]
const PICS = {
  salom: ['Oʻynaymizmi?', '50 xil oʻyin bitta botda', ['♟️', '🎲', '🃏', '🎱', '🚢'], '#8a5cff', '#2a1377'],
  davra: ['Davra oʻyinlari', 'Bitta stolda bir necha kishi', ['💣', '🏒', '🎉', '🏰', '🏁'], '#ff7a45', '#8a1f4d'],
  yakka: ['Bir kishilik', 'Raqib kutmasdan, oʻz vaqtingizda', ['🧪', '🌸', '🐱', '🚌', '🎨'], '#ff7fb0', '#7a2a8f'],
  turnir: ['Kechki turnir', 'Kim bugun kun chempioni?', ['⚔️', '🥈', '👑', '🥉', '🔥'], '#f0b429', '#7a3b05'],
  sovga: ['Kunlik sovgʻa', 'Har kuni kiring, koʻproq tanga oling', ['🪙', '✨', '🎁', '✨', '🪙'], '#2fc48d', '#0a5148'],
  topshiriq: ['Topshiriqlar', 'Uchalasini bajaring, sandiqni oching', ['✅', '🏹', '🎯', '🧰', '✅'], '#ff5a6e', '#7b1240'],
  jumboq: ['Kunlik jumboq', 'Bitta yurishda mot', ['♞', '♜', '♚', '♝', '♟'], '#3fa2f7', '#143a86'],
  dostlar: ['Doʻstlarim', 'Birga oʻynash qiziqroq', ['😎', '🎮', '🤝', '🎁', '😄'], '#22b8cf', '#0b4a72'],
  tanishuv: ['Tanishuv', 'Yangi tanishlar, 18+', ['💬', '💜', '💘', '💜', '✨'], '#ff5c9d', '#7a1669'],
  efir: ['Jonli efir', 'Koʻring yoki oʻzingiz chiqing, 18+', ['👋', '💬', '📡', '❤️', '🎤'], '#e8447a', '#3b1470'],
};
const page = ([title, sub, icons, a, b]) => `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(path.join(__dirname, '../public/font.css'))}">
<style>
body { margin: 0; width: 1280px; height: 640px; overflow: hidden; position: relative; display: grid; align-content: center; justify-items: center; font-family: Nunito; color: #fff; background: radial-gradient(circle at 50% 30%, ${a}, ${b} 78%); }
.rays { position: absolute; inset: -50%; background: repeating-conic-gradient(from 0deg at 50% 42%, rgba(255,255,255,.075) 0 9deg, transparent 9deg 18deg); -webkit-mask: radial-gradient(circle at 50% 42%, #000, transparent 62%); }
.icons { position: relative; display: flex; align-items: center; justify-content: center; gap: 34px; height: 270px; }
.icons span { display: grid; place-items: center; width: 138px; height: 138px; font-size: 80px; line-height: 1; border-radius: 42px; background: linear-gradient(160deg, rgba(255,255,255,.34), rgba(255,255,255,.1)); box-shadow: inset 0 2px 0 rgba(255,255,255,.5), 0 18px 34px rgba(0,0,0,.28); }
.icons span:nth-child(1) { transform: translateY(34px) rotate(-13deg); } .icons span:nth-child(2) { transform: translateY(6px) rotate(-6deg); }
.icons span:nth-child(3) { width: 210px; height: 210px; font-size: 130px; border-radius: 62px; background: linear-gradient(160deg, #fff, #ffe9b8); }
.icons span:nth-child(4) { transform: translateY(6px) rotate(6deg); } .icons span:nth-child(5) { transform: translateY(34px) rotate(13deg); }
h1 { position: relative; margin: 30px 0 0; font-size: 118px; line-height: 1.1; font-weight: 900; letter-spacing: -1px; text-shadow: 0 6px 0 rgba(0,0,0,.2); }
p { position: relative; margin: 14px 0 0; padding: 10px 34px; border-radius: 40px; background: rgba(0,0,0,.26); font-size: 40px; font-weight: 700; }
i { position: absolute; border-radius: 5px; }
</style><div class="rays"></div>${Array.from({ length: 34 }, (_, n) => {
  const [x, y] = [(n * 0.618) % 1, (n * 0.382 + 0.17 * (n % 5)) % 1];
  const edge = x < 0.12 || x > 0.88 || y < 0.09 || y > 0.92;
  return edge ? `<i style="left:${x * 100}%;top:${y * 100}%;width:14px;height:24px;transform:rotate(${n * 47}deg);background:${['#ffd54f', '#fff', '#5ee6a8', '#6fc3ff', '#ff8ad0'][n % 5]}"></i>` : '';
}).join('')}
<div class="icons">${icons.map((x) => `<span${/[♚-♟]$/u.test(x) ? ' style="color:#1d2a55"' : ''}>${x}</span>`).join('')}</div><h1>${title}</h1><p>${sub}</p>`;

(async () => {
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  const fs = require('fs');
  const os = require('os');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rasm-')), 'r.html');
  for (const [name, pic] of Object.entries(PICS)) {
    fs.writeFileSync(tmp, page(pic));
    await tab.goto(pathToFileURL(tmp).href);
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 86 });
  }
  await browser.close();
})();
