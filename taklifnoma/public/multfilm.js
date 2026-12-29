// "Multfilm": bosilganda qisqa multfilm o'ynaydi (yigit, qiz, ko'zlar, uzuk, yurak, gullar), keyin oq taklifnoma ochiladi.
// Kadrlar qatlamlardan: fon, qahramon, kulgan og'iz va yumilgan ko'z alohida rasm. Yana bosilsa, film o'tkazib yuboriladi.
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
  const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  const HOLD = 14200;

  // Qahramon kadri: q = yigit | qiz
  function shot(q) {
    const f = el('i', `mf-kadr ${q}`);
    f.append(el('i', 'mf-fon'), el('i', 'mf-odam'));
    f.lastChild.append(el('i', 'mf-kul'), el('i', 'mf-yum'));
    return f;
  }
  function scene(n, ...kids) {
    const s = el('span', `mf-s mf-s${n}`);
    s.append(...kids);
    return s;
  }

  // Gulbarg va yuraklar portlashi
  function burst(cover) {
    const c = el('canvas', 'mf-gul');
    cover.append(c);
    const g = c.getContext('2d');
    const r = Math.min(devicePixelRatio || 1, 2);
    const w = cover.clientWidth, h = cover.clientHeight;
    c.width = w * r;
    c.height = h * r;
    g.scale(r, r);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const TONE = [['#f6b8c4', '#d9607c'], ['#e23b4e', '#8f0f24'], ['#fff6f2', '#eac3bd'], ['#f58ba3', '#c93f62']];
    const list = [];
    const born = (from) => {
      for (let i = 0; i < 90; i++) {
        const a = rnd() * Math.PI * 2, v = 60 + rnd() * 420;
        list.push({ x: w / 2 + Math.cos(a) * 30, y: h * 0.46 + Math.sin(a) * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, s: 7 + rnd() * 15, a: rnd() * 6, va: rnd() * 5 - 2.5, f: rnd() * 6, t: from + rnd() * 0.5, k: rnd() < 0.24, c: TONE[Math.floor(rnd() * 4)] });
      }
    };
    born(0);
    born(1.7);
    const start = performance.now();
    let last = start;
    (function draw(now) {
      if (!c.isConnected || now - start > 6200) return;
      const t = (now - start) / 1000, dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      g.clearRect(0, 0, w, h);
      for (const p of list) {
        if (t < p.t) continue;
        p.vx *= 1 - 1.1 * dt;
        p.vy += (120 - p.vy) * 0.9 * dt;
        p.x += p.vx * dt + Math.sin(t * 2 + p.f) * 14 * dt;
        p.y += p.vy * dt;
        p.a += p.va * dt;
        const s = p.s * Math.min(1, (t - p.t) * 4);
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.a);
        g.scale(1, p.k ? 1 : 0.35 + 0.65 * Math.abs(Math.cos(t * 2.2 + p.f)));
        const q = g.createLinearGradient(0, -s, 0, s);
        q.addColorStop(0, p.c[0]);
        q.addColorStop(1, p.c[1]);
        g.fillStyle = q;
        g.beginPath();
        if (p.k) {
          g.moveTo(0, s);
          g.bezierCurveTo(-s * 1.5, 0, -s * 0.8, -s, 0, -s * 0.35);
          g.bezierCurveTo(s * 0.8, -s, s * 1.5, 0, 0, s);
        } else {
          g.moveTo(0, s);
          g.bezierCurveTo(-s, s * 0.4, -s * 0.9, -s, -s * 0.12, -s * 0.8);
          g.quadraticCurveTo(0, -s * 0.62, s * 0.12, -s * 0.8);
          g.bezierCurveTo(s * 0.9, -s, s, s * 0.4, 0, s);
        }
        g.fill();
        g.restore();
      }
      requestAnimationFrame(draw);
    })(start);
  }

  function names(d) {
    const h = el('div', 'mf-ism');
    h.translate = false;
    h.style.setProperty('--n', Math.max(d.groom.length, d.bride.length, 6));
    h.append(el('span', '', d.groom), el('b', '', '&'), el('span', '', d.bride));
    return h;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.mf = '';
    root.dataset.hold = HOLD;
    const cover = $('cover');
    const film = el('span', 'mf-film');
    film.setAttribute('aria-hidden', 'true');
    const up = el('i', 'mf-yarim t'), low = el('i', 'mf-yarim p');
    up.append(shot('yigit'));
    low.append(shot('qiz'));
    film.append(
      scene(1, shot('yigit')), scene(2, shot('qiz')), scene(3, up, low, el('i', 'mf-chiz')),
      scene(4, el('i', 'mf-uzuk'), el('i', 'mf-yulduz')), scene(5, el('i', 'mf-osmon'), el('i', 'mf-yurak')), scene(6, el('i', 'mf-dasta')),
      el('i', 'mf-oq'));
    ['Bir bor ekan, bir yigit bor ekan…', 'Bir go\'zal qiz bor ekan…', 'Ko\'zlari to\'qnashibdi…', '«Menga turmushga chiqasizmi?»', 'Ha!'].forEach((t, i) => film.append(el('span', `mf-gap mf-g${i + 1}`, t)));
    film.append(el('i', 'mf-lenta t'), el('i', 'mf-lenta p'), el('span', 'mf-otkaz', "O'tkazish ›"));
    cover.prepend(film);
    const cv = cover.querySelector('.cv');
    cv.prepend(el('span', 'mf-play'));
    $('hint').textContent = 'Multfilmni boshlash';
    cover.addEventListener('click', () => {
      const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
      if (still) return;
      const t = setTimeout(() => cover.isConnected && burst(cover), 9700);
      setTimeout(() => cover.addEventListener('click', () => { // ikkinchi bosish: o'tkazib yuborish
        clearTimeout(t);
        cover.classList.add('skip');
        cover.dispatchEvent(new Event('skip'));
      }, { once: true }), 900);
    }, { once: true });

    const hero = document.querySelector('.hero');
    const pic = hero.querySelector('.pic');
    $('heroImg').remove();
    hero.prepend(el('i', 'mf-chizma a'), el('i', 'mf-chizma b'), el('i', 'mf-gulcha a'), el('i', 'mf-gulcha b'));
    if (!d.cut) pic.append(el('i', 'mf-juft'));
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    if (d.photo) {
      const s = el('section', 'silk rasmi');
      const f = el('div', 'ph rv');
      const i = el('img');
      i.src = d.photo;
      i.alt = `${d.groom}, ${d.bride}`;
      f.append(i);
      s.append(f);
      document.querySelector('.welcome').after(s);
    }
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    const p = $('heroDate');
    p.replaceChildren(el('span', 'oy', MONTHS[m - 1]), el('span', 'kun', DAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()]), el('b', '', day), el('span', 'kun', d.time), el('span', 'oy', y));
    const end = document.querySelector('.final');
    end.append(names(d));
    end.lastChild.classList.add('rv');
    if (!d.cut && !d.photo) {
      const j = el('i', 'mf-juft rv');
      j.setAttribute('aria-hidden', 'true');
      end.append(j);
    }
  }
  window.Multfilm = { build, finish };
})();
