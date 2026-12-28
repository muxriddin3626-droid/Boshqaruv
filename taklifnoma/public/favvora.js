// "Favvora": bordo konvertning bo'rtma gullari tilla bo'lib yonadi, muhrli qopqog'i ko'tariladi, ichidan nur chiqadi;
// keyin favvorali saroy, gulli lavha, baxmal va ipak sahifalar. Suv zarralari va kaptarlar shu yerda chiziladi.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const MONTHS = Kino.MONTHS;

  function names(d) {
    const h = el('div', 'ikki');
    h.translate = false;
    h.style.setProperty('--n', Math.max(6, d.groom.length, d.bride.length));
    h.append(el('span', '', d.groom), el('b', '', '&'), el('span', '', d.bride));
    return h;
  }

  // Favvora o'rni fon suratining 640x1384 birligida; surat cover bo'lib yoyiladi, shuning uchun o'sha hisob takrorlanadi
  const TIERS = [[320, 865, 26, 63], [320, 928, 62, 113], [320, 1041, 108, 172]]; // [markaz, chet y, yarim kenglik, tushish]
  function water(hero) {
    const c = el('canvas', 'suv');
    hero.append(c);
    const g = c.getContext('2d');
    let k = 1, ox = 0, oy = 0, on = false, last = 0;
    const size = () => {
      const w = hero.clientWidth, h = hero.clientHeight, r = Math.min(devicePixelRatio || 1, 2);
      c.width = w * r;
      c.height = h * r;
      k = Math.max(w / 640, h / 1384);
      ox = (w - 640 * k) / 2;
      oy = h - 1384 * k;
      g.setTransform(r * k, 0, 0, r * k, r * ox, r * oy);
    };
    size();
    addEventListener('resize', size);
    const drops = [];
    const born = (p) => {
      const t = Math.random() < 0.3 ? -1 : Math.floor(Math.random() * 3);
      if (t < 0) Object.assign(p, { x: 320, y: 836, vx: (Math.random() - 0.5) * 46, vy: -95 - Math.random() * 50, end: 872, r: 1 });
      else {
        const [x, y, w, f] = TIERS[t];
        const a = Math.random() * Math.PI; // old lab bo'ylab: chetlarda zichroq
        const s = Math.cos(a);
        Object.assign(p, { x: x + s * w, y: y + Math.sin(a) * 4, vx: s * 7, vy: 6 + Math.random() * 20, end: y + f + 6 + Math.sin(a) * 14, r: 0.85 });
      }
      return p;
    };
    for (let i = 0; i < 620; i++) {
      const p = born({});
      p.y += Math.random() * (p.end - p.y);
      drops.push(p);
    }
    const doves = [[0, 1.25, 1], [2.4, 0.95, -1], [4.4, 0.75, 1]];
    function dove(x, y, s, flap, dir) {
      g.save();
      g.translate(x, y);
      g.scale(s * dir, s);
      g.fillStyle = '#fffaf0';
      g.shadowColor = 'rgba(105,62,20,.75)';
      g.shadowBlur = 5 * k;
      g.shadowOffsetY = 1.5 * k;
      for (const [sx, a] of [[0.8, 0.86], [1, 1]]) { // orqa va old qanot
        g.beginPath();
        g.moveTo(6, 0);
        g.quadraticCurveTo(-2 * sx, -20 * flap * a, -17 * sx, -30 * flap * a);
        g.quadraticCurveTo(-15, -10 * flap, -9, 2);
        g.closePath();
        g.fill();
      }
      g.beginPath();
      g.moveTo(21, -4);
      g.quadraticCurveTo(15, -10, 9, -4);
      g.quadraticCurveTo(-4, -4, -14, 3);
      g.lineTo(-27, 3);
      g.lineTo(-25, 8);
      g.quadraticCurveTo(-4, 11, 9, 4);
      g.quadraticCurveTo(15, 1, 21, -4);
      g.fill();
      g.restore();
    }
    function step(now) {
      if (!on) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      g.clearRect(-ox / k - 5, -oy / k - 5, 1300, 2800);
      g.lineCap = 'round';
      for (const p of drops) {
        p.vy += 210 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > p.end) {
          g.fillStyle = 'rgba(255,255,255,.4)';
          g.fillRect(p.x - 3, p.end, 6, 1);
          born(p);
          continue;
        }
        g.strokeStyle = 'rgba(255,255,255,.55)';
        g.lineWidth = p.r;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 0.03, p.y - Math.max(5, Math.abs(p.vy) * 0.1) * Math.sign(p.vy || 1));
        g.stroke();
      }
      const t = now / 1000;
      for (const [ph, s, dir] of doves) {
        const u = (t * 0.32 + ph) % 6.283;
        dove(320 + Math.cos(u) * 125 * dir, 790 + Math.sin(u * 2) * 24 - ph * 6, s, Math.sin(t * 9 + ph * 3) * 0.8 + 0.25, Math.sin(u) > 0 ? -dir : dir);
      }
      requestAnimationFrame(step);
    }
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting === on) return;
      on = e.isIntersecting && !document.hidden;
      if (!on) return;
      last = performance.now();
      if (still) {
        step(last);
        on = false;
      } else requestAnimationFrame(step);
    }).observe(hero);
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.palace = '';
    root.dataset.hold = 3700;
    const cover = $('cover');
    const seal = el('span', 'mum');
    const mono = el('b', '', `${[...d.groom][0]}&${[...d.bride][0]}`.toUpperCase());
    mono.translate = false;
    seal.append(mono);
    const env = el('span', 'konv');
    env.append(el('i', 'naq'), el('i', 'ich1'), el('i', 'qop'), el('i', 'chok'), el('i', 'nur'), el('i', 'quyosh'), seal);
    cover.prepend(env);

    const hero = document.querySelector('.hero');
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    water(hero);

    const wel = document.querySelector('.welcome');
    const plate = el('div', 'lavha');
    const inner = el('div', 'lich');
    for (const id of ['title', 'welcome']) inner.append($(id));
    plate.append(inner, el('i', 'gul g1'), el('i', 'gul g2'));
    wel.prepend(plate);

    const s = el('section', 'dark rasmi');
    const f = el('div', `ph rv${d.photo ? ' surat' : ''}`);
    if (!d.cut) {
      const i = el('img');
      i.src = d.photo || '/img/favvora-juft.webp';
      i.alt = d.photo ? `${d.groom}, ${d.bride}` : '';
      f.append(i);
    }
    s.append(f, el('i', 'gul g3'));
    wel.after(s);
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    const date = `${day} / ${MONTHS[m - 1].toLowerCase()} / ${y}`;
    $('heroDate').textContent = date;
    $('days').hidden = true;
    const inner = document.querySelector('.lich');
    inner.append(el('i', 'uz'), el('p', 'sn rv', date), el('p', 'st rv', `Boshlanishi soat ${d.time} da`));

    const c = el('section', 'dark sanoq');
    c.append($('cdBox'), el('i', 'gul g4'));
    document.querySelector('.rasmi').after(c);
    $('manzil').append(el('i', 'gul g5'));
    const end = document.querySelector('.final');
    end.append(names(d));
    end.lastChild.classList.add('rv');
  }
  window.Favvora = { build, finish };
})();
