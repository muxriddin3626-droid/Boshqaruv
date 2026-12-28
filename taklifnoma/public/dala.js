// Mijozning orqa foni olingan surati dizayn ichiga qo'yiladi: compose - "To'lin oy" bug'doyzori, place - qolgan dizaynlar
(function () {
  'use strict';
  const W = 1080, H = 2340;
  const load = async (src) => {
    const i = new Image();
    i.src = src;
    await i.decode();
    return i;
  };
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  // Juftlik shom nuriga moslanadi, oyog'i oldingi boshoqlar ortida qoladi
  function person(img) {
    const k = Math.min(800 / img.naturalHeight, 880 / img.naturalWidth);
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = canvas(w, h), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    g.globalCompositeOperation = 'multiply';
    const t = g.createLinearGradient(0, 0, 0, h);
    t.addColorStop(0, '#f0cfbb');
    t.addColorStop(0.6, '#e2b38f');
    t.addColorStop(1, '#a8743f');
    g.fillStyle = t;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0, w, h);
    // Markaz: etak shleyfi emas, tananing yuqori qismi bo'yicha
    const top = Math.max(1, Math.round(h * 0.45)), a = g.getImageData(0, 0, w, top).data;
    let sum = 0, mx = 0;
    for (let i = 3; i < a.length; i += 16) {
      sum += a[i];
      mx += a[i] * (((i - 3) / 4) % w);
    }
    c.mid = sum ? mx / sum : w / 2;
    return c;
  }
  async function compose(photo) {
    const [img, sky, land, ears] = await Promise.all([photo, '/img/tolinoy-bosh.webp', '/img/oy-old-bosh.webp', '/img/boshoq-old.webp'].map(load));
    const p = person(img);
    const paint = (back) => {
      const c = canvas(W, H), g = c.getContext('2d');
      g.drawImage(back, 0, 0, W, H);
      const x = W / 2 - p.mid, y = 1900 - p.height;
      g.save();
      g.translate(x + p.width / 2, 1790);
      g.scale(p.width * 0.62, 110);
      const s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      s.addColorStop(0, 'rgba(40,20,5,.5)');
      s.addColorStop(1, 'rgba(40,20,5,0)');
      g.fillStyle = s;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
      g.drawImage(p, x, y);
      g.drawImage(ears, 0, 1600, W, H - 1600);
      return c;
    };
    return { front: paint(land), full: paint(sky) };
  }

  // Tana (etak shleyfi emas) markazga keladigan qilib ikki chetiga joy qo'shiladi. half: belgacha yoki etagi kesilgan surat
  async function figure(photo) {
    const img = await load(photo);
    const w = img.naturalWidth, h = img.naturalHeight, k = 100 / h, sw = Math.max(1, Math.round(w * k));
    const s = canvas(sw, 100).getContext('2d');
    s.drawImage(img, 0, 0, sw, 100);
    const a = s.getImageData(0, 0, sw, 100).data;
    let sum = 0, mx = 0, body = 0, foot = 0;
    for (let y = 0; y < 100; y++) for (let x = 0; x < sw; x++) {
      const v = a[(y * sw + x) * 4 + 3] / 255;
      if (y < 45) {
        sum += v;
        mx += v * x;
      }
      if (y >= 45 && y < 55) body += v / 10;
      if (y === 99) foot += v;
    }
    const mid = sum ? mx / sum / k : w / 2;
    const side = Math.min(Math.max(mid, w - mid), w * 0.7);
    const c = canvas(Math.round(side * 2), h);
    c.getContext('2d').drawImage(img, side - mid, 0);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.9));
    return { url: URL.createObjectURL(blob), half: foot > body * 0.45 };
  }

  const tag = (cls) => Object.assign(document.createElement('i'), { className: cls });
  function place(d) {
    const root = document.documentElement;
    const kind = THEMES[d.theme].cut;
    const hero = document.querySelector('.hero');
    const pic = hero.querySelector('.pic');
    root.dataset.cut = kind;
    hero.style.setProperty('--ism', Math.max(8, d.groom.length, d.bride.length));
    document.getElementById('mono').hidden = true;
    if (kind === 'ramka') {
      // Pastki yarmi ramka ichida, yuqori yarmi ramkadan chiqib turadi
      let box = document.querySelector('.ph');
      if (!box) {
        box = tag('qob');
        pic.replaceWith(box);
        box.append(pic);
      }
      const inner = tag('ich');
      const upper = tag('tepa');
      inner.append(tag('odam'));
      upper.append(tag('odam'));
      (box.classList.contains('ph') ? box : pic).append(inner);
      box.append(upper);
      box.classList.add('pop');
    } else if (!THEMES[d.theme].env && !THEMES[d.theme].kino) (THEMES[d.theme].scene ? hero : pic).append(tag('odam'));
    // Uzun ismlar va kichik ekran: odam boshi yozuvdan pastda boshlanadi
    const txt = hero.querySelector('.hero-txt');
    if (kind === 'sahna' && window.ResizeObserver) new ResizeObserver(() => root.style.setProperty('--yozuv', `${txt.offsetTop + txt.offsetHeight + 6}px`)).observe(txt);
    const alt = `${d.groom}, ${d.bride}`;
    document.querySelectorAll('.hero .odam, .ph .ich .odam, .hero .pair, .couple').forEach((e) => {
      e.setAttribute('role', 'img');
      e.setAttribute('aria-label', alt);
    });
    figure(d.cut).then(({ url, half }) => {
      root.style.setProperty('--biz', `url(${url})`);
      root.classList.toggle('yarim', half);
      root.classList.add('biz-bor');
    }).catch(() => {});
  }
  window.Dala = { compose, place, load, canvas };
})();
