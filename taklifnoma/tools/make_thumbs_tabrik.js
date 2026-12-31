// «Sevgi va tabriklar» katalog rasmlari. Avval serverni ishga tushiring: node tools/make_thumbs_tabrik.js [http://localhost:3000] [id,id]
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { CARDS } = require('../public/cards.js');
// Bir necha bosilgandan keyingi holati chiroyliroq
const BOS = { yulduz: 8, sham: 5, lola: 3, chiroq: 5, moychechak: 2, qulf: 1, qayiq: 2, xarita: 4, muzqaymoq: 4, salyut: 5, oqqush: 3, qorshar: 2, quyosh: 4, ayiq: 3, yara: 2 };
const ZARRA = { tilsoz: 4000, yulduzism: 5500, gulboron: 6000, olovyurak: 5800, kodyomgir: 5900, puls: 8300, mozaika: 4600, nurdengiz: 5900, oltinuzuk: 3600, cheksiz: 2200, sayyora: 5600, qoryurak: 3000,
  atirgul3d: 7000, galaktika: 3300, nurgul: 5600, sakurakol: 2500, neonyurak: 3000, vinil: 4000, ipak: 6400, billuryurak: 3600, fonar: 5200, guldasta: 6600 }; // film shakli yig'ilgan payt
const KUT = { ...ZARRA, salyut: 1500, oqqush: 3000 };
const IDS = process.argv[3] ? process.argv[3].split(',') : Object.keys(CARDS);
(async () => {
  const b = await chromium.launch();
  await Promise.all(IDS.map(async (id) => {
    const p = await b.newPage({ viewport: { width: 390, height: 693 } });
    await p.goto(`${process.argv[2] || 'http://localhost:3000'}/tabrik/namuna?dizayn=${id}`);
    await p.addStyleTag({ content: '.zr-soz,#imo,#kuy{display:none!important}#tepa{opacity:1!important}#xat{display:none}#sahna{filter:none!important}' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1500);
    for (let i = 0; i < (BOS[id] || (ZARRA[id] ? 1 : 0)); i++) { await p.mouse.click(195, 400); await p.waitForTimeout(id === 'salyut' ? 330 : 0); }
    if (id === 'daraxt') { await p.mouse.move(195, 400); await p.mouse.down(); await p.waitForTimeout(6000); }
    if (id === 'yomgir') { await p.mouse.move(-40, 330); await p.mouse.down(); await p.mouse.move(430, 290, { steps: 9 }); await p.mouse.move(-40, 400, { steps: 9 }); }
    await p.waitForTimeout(KUT[id] || 1900);
    const png = await p.screenshot();
    execFileSync('python3', ['-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").resize((360,640),Image.LANCZOS).save(sys.argv[1],quality=80,method=6)', path.join(__dirname, '..', 'public', 'img', `thumb-tb-${id}.webp`)], { input: png });
  }));
  await b.close();
})();
