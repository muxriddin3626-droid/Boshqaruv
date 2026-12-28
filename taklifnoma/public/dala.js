// "To'lin oy": mijozning orqa foni olingan surati bo'sh bug'doyzorga qo'yiladi (taklifnomada ham, yaratish sahifasida ham)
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
  window.Dala = { compose, load, canvas };
})();
