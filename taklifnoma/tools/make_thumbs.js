// Katalog rasmlari: har dizayn muqovasini suratga oladi. Avval serverni ishga tushiring.
// node tools/make_thumbs.js [http://localhost:3000] [dizayn]   (playwright va python3 + pillow kerak)
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const THEMES = require('../public/themes.js');
const base = process.argv[2] || 'http://localhost:3000';
const out = path.join(__dirname, '..', 'public', 'img');
(async () => {
  const b = await chromium.launch();
  const one = async (id) => {
    const p = await b.newPage({ viewport: { width: 390, height: 693 } });
    await p.addInitScript(() => localStorage.setItem('belgisiz', '1')); // katalog rasmida belgi bo'lmasin
    await p.goto(`${base}/t/namuna?dizayn=${id}`);
    await p.addStyleTag({ content: '#lang,#music{display:none!important}' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1600);
    if (THEMES[id].wow) { // 3D dizaynlarda ochilgan holati chiroyliroq
      await p.click('#cover', { position: { x: 190, y: 300 } });
      await p.addStyleTag({ content: '#nav{display:none!important}' });
      await p.waitForTimeout(THEMES[id].slot || THEMES[id].moon ? 9000 : 5500);
    }
    const png = await p.screenshot();
    execFileSync('python3', ['-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").resize((360,640),Image.LANCZOS).save(sys.argv[1],quality=80,method=6)', path.join(out, `thumb-${id}.webp`)], { input: png });
    await p.close();
  };
  const ids = process.argv[3] ? [process.argv[3]] : Object.keys(THEMES);
  await Promise.all([0, 1, 2, 3, 4].map(async (k) => {
    for (let i = k; i < ids.length; i += 5) await one(ids[i]);
  }));
  await b.close();
})();
