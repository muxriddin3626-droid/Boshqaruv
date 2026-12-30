// O'nta bezakli nikoh dizayni: har birining moddasi, ochilishi, sanog'i va dasturi o'zgacha. Sozlamasi themes.js dagi `gala` da:
// och - ochilish, san - sanoq shakli, das - dastur shakli, juft - juftlik rasmi, art - xira oynadagi yozuv.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const { names, bezak, oyna } = Gips;
  const R = Math.random;
  const YUMSHOQ = 'cubic-bezier(.55,.05,.25,1)';
  const an = (e, frames, dur, delay = 0, easing = YUMSHOQ) => e.animate(frames, { duration: dur, delay, easing, fill: 'both' });
  let W = 0, H = 0, cover, yuz;

  // Muqova yuzi: devor, friz, ramka ichida bosh harflar, ostida gul
  function yasa(d) {
    const y = el('span', 'gl-yuz');
    const m = el('span', 'gl-harf');
    m.translate = false;
    m.append([...d.groom][0].toUpperCase(), el('i', '', '&'), [...d.bride][0].toUpperCase());
    y.append(el('i', 'gl-devor'), el('i', 'gl-frz t'), el('i', 'gl-frz p'), el('i', 'gl-ramka'), m, el('i', 'gl-gul'));
    return y;
  }
  // Yuzning ko'pburchak bo'lagi: faqat o'z o'lchamida qatlam egallaydi (telefon xotirasi uchun)
  function bolak(pts) {
    const cl = (v, m) => Math.max(0, Math.min(m, v));
    const xs = pts.map((p) => cl(p[0], W)), ys = pts.map((p) => cl(p[1], H));
    const x = Math.floor(Math.min(...xs)) - 1, y = Math.floor(Math.min(...ys)) - 1;
    const b = el('span', 'gl-bolak');
    b.style.cssText = `left:${x}px;top:${y}px;width:${Math.ceil(Math.max(...xs)) - x + 1}px;height:${Math.ceil(Math.max(...ys)) - y + 1}px;clip-path:polygon(${pts.map((p) => `${(p[0] - x).toFixed(1)}px ${(p[1] - y).toFixed(1)}px`).join(',')})`;
    const c = yuz.cloneNode(true);
    c.style.cssText = `left:${-x}px;top:${-y}px;width:${W}px;height:${H}px`;
    b.append(c);
    cover.append(b);
    return b;
  }
  const quti = (x, y, w, h) => bolak([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const almash = (list) => { // bo'laklar tayyor bo'lgach butun yuz olinadi
    yuz.remove();
    return list;
  };
  const chiziq = (html) => {
    cover.insertAdjacentHTML('beforeend', `<svg class="gl-chiz" viewBox="0 0 ${W} ${H}" aria-hidden="true">${html}</svg>`); // faqat sonlardan yasalgan chizma
    return cover.lastElementChild;
  };

  const OCH = {
    // Chinni: tilla yoriqlar yuguradi va parchalanib to'kiladi
    sinish() {
      const cx = W / 2, cy = H * 0.36, n = 9, rs = [0, W * 0.24, W * 0.62, H * 1.2];
      const q = rs.map((r, k) => Array.from({ length: n }, (_, i) => {
        const a = ((i + (k % 2) * 0.5 + (R() - 0.5) * 0.45) / n) * Math.PI * 2, rr = r * (k === 3 ? 1 : 0.86 + R() * 0.28);
        return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
      }));
      const parts = [], lines = [];
      for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const p = k ? [q[k][i], q[k][j], q[k + 1][j], q[k + 1][i]] : [[cx, cy], q[1][i], q[1][j]];
        parts.push([p, k]);
        lines.push(`<path style="--k:${k * 0.22 + R() * 0.15}s" pathLength="1" d="M${p.map((v) => v.map((z) => z.toFixed(0)).join(' ')).join('L')}"/>`);
      }
      const svg = chiziq(lines.join(''));
      setTimeout(() => {
        almash(parts.map(([p, k]) => {
          const b = bolak(p);
          const mx = (p.reduce((s, v) => s + v[0], 0) / p.length - cx) / W, my = (p.reduce((s, v) => s + v[1], 0) / p.length - cy) / H;
          an(b, [{ transform: 'none' }, { transform: `translate(${mx * 90}px,${my * 40 - 24}px) rotate(${(R() - 0.5) * 16}deg)`, offset: 0.28 }, { transform: `translate(${mx * 320}px,${H * (1.1 + R() * 0.4)}px) rotate(${(R() - 0.5) * 220}deg) rotateY(${R() * 160}deg)` }], 1500 + R() * 500, k * 130 + R() * 160, 'cubic-bezier(.4,0,.75,.6)');
          return b;
        }));
        svg.remove();
      }, 1050);
      return 2900;
    },
    // Zargarlik: tilla qirrali parraklar diafragma kabi buralib ochiladi
    diafragma() {
      const cx = W / 2, cy = H * 0.38, n = 8, r = Math.hypot(W, H), g = [];
      for (let i = 0; i < n; i++) g.push([i / n, (i + 1) / n].map((v) => [cx + Math.cos(v * 6.2832) * r, cy + Math.sin(v * 6.2832) * r]));
      const svg = chiziq(g.map(([a]) => `<path pathLength="1" d="M${cx} ${cy}L${a[0].toFixed(0)} ${a[1].toFixed(0)}"/>`).join('') + `<circle class="tosh" cx="${cx}" cy="${cy}" r="15"/>`);
      setTimeout(() => {
        almash(g.map(([a, b], i) => {
          const e = bolak([[cx, cy], a, b]);
          const m = ((i + 0.5) / n) * 6.2832, x = Math.cos(m), y = Math.sin(m);
          e.style.transformOrigin = `${cx + x * W * 0.62 - parseFloat(e.style.left)}px ${cy + y * W * 0.62 - parseFloat(e.style.top)}px`;
          an(e, [{ transform: 'none' }, { transform: `translate(${x * 26}px,${y * 26}px) rotate(34deg)`, offset: 0.45 }, { transform: `translate(${x * r * 0.95}px,${y * r * 0.95}px) rotate(88deg)` }], 2100, i * 35, 'cubic-bezier(.6,0,.35,1)');
          return e;
        }));
        an(svg, [{ opacity: 1 }, { opacity: 0 }], 500);
      }, 650);
      return 2500;
    },
    // Qog'oz: qavat-qavat o'yilgan qog'ozlar orasidan ichkariga uchib kiriladi
    qatlam() {
      const cx = W / 2, cy = H * 0.42;
      const gul = (r, n, a0) => {
        let s = '';
        for (let i = 0; i <= 120; i++) {
          const a = (i / 120) * 6.2832, k = r * (1 + 0.1 * Math.abs(Math.sin((a * n) / 2 + a0)));
          s += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k * 1.12).toFixed(1)}`;
        }
        return s + 'Z';
      };
      const L = [];
      for (let i = 5; i >= 0; i--) {
        const s = el('span', 'gl-qavat');
        const b = el('i', 'gl-devor');
        b.style.clipPath = `path(evenodd,"M-9 -9H${W + 9}V${H + 9}H-9Z${gul(W * (0.5 - i * 0.066), 8 + i * 2, i)}")`;
        b.style.setProperty('--q', i);
        s.append(b);
        s.style.transformOrigin = `${cx}px ${cy}px`;
        cover.append(s);
        L[i] = s;
      }
      an(yuz, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.35)' }], 900);
      L.forEach((s, i) => an(s, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.1)', opacity: 1, offset: 0.7 }, { transform: 'scale(3)', opacity: 0 }], 1500, 500 + i * 270, 'cubic-bezier(.5,0,.6,1)'));
      return 3200;
    },
    // Yog'och: tishli taxtalar avval bir siljib, so'ng ikki yoqqa ketadi
    panjara() {
      const n = 6, h = H / n, t = [];
      for (let i = 0; i < n; i++) {
        const x = W * (i % 2 ? 0.36 : 0.64);
        t.push([quti(0, i * h, x, h), -1, i], [quti(x, i * h, W - x, h), 1, i]);
      }
      almash(t);
      for (const [e, s, i] of t) an(e, [{ transform: 'none' }, { transform: `translateX(${s * 7}%)`, offset: 0.2 }, { transform: `translateX(${s * 7}%)`, offset: 0.38 }, { transform: `translateX(${s * 112}%)` }], 2000, 150 + Math.abs(i - 2.5) * 150);
      return 2500;
    },
    // Muz: nafasdan erigan joylar kengayib, suv bo'lib oqadi
    erish() {
      const c = el('canvas', 'gl-muz');
      const k = Math.min(1, 420 / W);
      c.width = W * k;
      c.height = H * k;
      const g = c.getContext('2d'), w = c.width, h = c.height;
      const i = new Image();
      const T = 2700;
      i.onload = () => {
        const s = Math.max(w / i.width, h / i.height);
        g.drawImage(i, (w - i.width * s) / 2, (h - i.height * s) / 2, i.width * s, i.height * s);
        yuz.before(c);
        an(yuz, [{ opacity: 1 }, { opacity: 0 }], 700);
        g.globalCompositeOperation = 'destination-out';
        const B = Array.from({ length: 24 }, (_, n) => ({ x: n ? R() * w : w / 2, y: n ? R() * h * 0.95 : h * 0.4, t: n ? 0.08 + R() * 0.5 : 0, r: w * (0.24 + R() * 0.2) }));
        const t0 = performance.now();
        const step = (now) => {
          const p = (now - t0) / T;
          for (const b of B) {
            const q = Math.min(1, (p - b.t) / 0.45);
            if (q <= 0) continue;
            const r = b.r * q, y = b.y + q * q * h * 0.05;
            const z = g.createRadialGradient(b.x, y, r * 0.55, b.x, y, r);
            z.addColorStop(0, 'rgba(0,0,0,.5)');
            z.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = z;
            g.fillRect(b.x - r, y - r, r * 2, r * 2);
            g.fillStyle = 'rgba(0,0,0,.35)';
            g.beginPath(); // tomchi izi
            g.ellipse(b.x + b.r * 0.2, y + r * 0.6 + q * h * 0.16, w * 0.012, w * 0.03, 0, 0, 7);
            g.fill();
          }
          if (p < 1 && c.isConnected) requestAnimationFrame(step);
          else an(c, [{ opacity: 1 }, { opacity: 0 }], 500);
        };
        requestAnimationFrame(step);
      };
      i.src = `/img/gl-${THEMES[document.documentElement.dataset.theme].gala.id}-devor.webp`;
      return 2700;
    },
    // Sadaf: chig'anoq pallalari ajraladi, o'rtadan marvarid nur sochadi
    chiganoq() {
      const y0 = H * 0.5, pts = [];
      for (let i = 0; i <= 48; i++) pts.push([(W * i) / 48, y0 + 16 * Math.abs(Math.sin((i / 48) * Math.PI * 6)) - 8]);
      const a = bolak([[0, 0], ...pts, [W, 0]]), b = bolak([[0, H], ...pts, [W, H]]);
      almash([a, b]);
      a.style.transformOrigin = '50% 0';
      b.style.transformOrigin = '50% 100%';
      const m = el('i', 'gl-dur');
      cover.append(m);
      an(m, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.55 }, { transform: 'scale(13)', opacity: 0 }], 2300, 250);
      an(a, [{ transform: 'none' }, { transform: 'translateY(-7%) rotateX(-12deg)', offset: 0.35 }, { transform: 'translateY(-60%) rotateX(-88deg)' }], 2300, 200);
      an(b, [{ transform: 'none' }, { transform: 'translateY(7%) rotateX(12deg)', offset: 0.35 }, { transform: 'translateY(60%) rotateX(88deg)' }], 2300, 200);
      return 2400;
    },
    // Ipak: zanjir pastga tushadi, mato ikki yonga qayriladi
    zanjir() {
      const l = el('span', 'gl-mato'), r = el('span', 'gl-mato');
      l.append(yuz.cloneNode(true));
      r.append(yuz.cloneNode(true));
      const tish = el('i', 'gl-tish'), til = el('i', 'gl-til');
      cover.append(l, r, tish, til);
      almash();
      const T = 1900, N = 8, L = [], P = [];
      for (let i = 0; i <= N; i++) {
        const p = i / N, y = p * 100, a = 50 * p * 0.92;
        const e = (k) => [[a, 0], [a * 0.72, y * 0.3], [a * 0.34, y * 0.65], [0, y]].map(([dx, yy]) => `${(50 + k * dx).toFixed(2)}% ${yy.toFixed(2)}%`);
        L.push({ clipPath: `polygon(0 0,${e(-1).join(',')},50.1% 100%,0 100%)` });
        P.push({ clipPath: `polygon(100% 0,${e(1).join(',')},49.9% 100%,100% 100%)` });
      }
      an(l, L, T, 250, 'cubic-bezier(.45,0,.55,1)');
      an(r, P, T, 250, 'cubic-bezier(.45,0,.55,1)');
      an(tish, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }], T, 250, 'cubic-bezier(.45,0,.55,1)');
      an(til, [{ transform: 'translateY(0)' }, { transform: `translateY(${H}px)` }], T, 250, 'cubic-bezier(.45,0,.55,1)');
      an(l.firstChild, [{ transform: 'none' }, { transform: 'translateX(-62%) rotate(-5deg)' }], 1300, 1700);
      an(r.firstChild, [{ transform: 'none' }, { transform: 'translateX(62%) rotate(5deg)' }], 1300, 1700);
      return 2700;
    },
    // Soat: g'ildiraklar aylanadi, mil to'la aylanib chiqib parda ortini ochadi
    mexanizm() {
      const cy = H * 0.38;
      const tishli = (x, y, r, n) => {
        let s = '';
        for (let i = 0; i < n * 4; i++) {
          const a = (i / (n * 4)) * 6.2832, k = i % 4 < 2 ? r : r * 0.84;
          s += `${i ? 'L' : 'M'}${(Math.cos(a) * k).toFixed(1)} ${(Math.sin(a) * k).toFixed(1)}`;
        }
        return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><g class="gl-gild"><path d="${s}Z"/><circle r="${r * 0.62}"/><circle r="${r * 0.16}"/><path class="kegay" d="M${-r * 0.62} 0H${r * 0.62}M0 ${-r * 0.62}V${r * 0.62}"/></g></g>`;
      };
      const svg = chiziq(tishli(W * 0.14, cy + W * 0.46, W * 0.2, 14) + tishli(W * 0.86, cy + W * 0.5, W * 0.16, 11) + tishli(W * 0.9, cy - W * 0.44, W * 0.2, 14) + tishli(W * 0.1, cy - W * 0.4, W * 0.15, 11));
      svg.classList.add('gl-mex');
      an(svg, [{ opacity: 0 }, { opacity: 1 }], 400);
      svg.querySelectorAll('.gl-gild').forEach((g, i) => an(g, [{ transform: 'rotate(0)' }, { transform: `rotate(${i % 2 ? -300 : 240}deg)` }], 3300, 0, 'cubic-bezier(.4,0,.3,1)'));
      const o = el('span', 'gl-supur');
      o.style.setProperty('--my', `${cy}px`);
      yuz.before(o);
      o.append(yuz, svg);
      const mil = el('i', 'gl-mil');
      mil.style.top = `${cy}px`;
      cover.append(mil);
      const e = 'cubic-bezier(.5,0,.4,1)';
      an(o, [{ '--b': '0deg' }, { '--b': '360deg' }], 2100, 750, e);
      an(mil, [{ transform: 'rotate(-220deg)', opacity: 1 }, { transform: 'rotate(0)', opacity: 1, offset: 0.26, easing: e }, { transform: 'rotate(360deg)', opacity: 1, offset: 0.98 }, { transform: 'rotate(360deg)', opacity: 0 }], 2900, 0, 'linear');
      return 2700;
    },
    // Gulxona: shisha oynaklar o'rtadan boshlab birma-bir ag'dariladi
    oynaklar() {
      const nx = 3, ny = 5, w = W / nx, h = H / ny, t = [];
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) t.push([quti(x * w, y * h, w, h), x, y]);
      almash(t);
      for (const [e, x, y] of t) {
        e.classList.add('oynak');
        const s = x === 1 ? (y % 2 ? 1 : -1) : x ? 1 : -1;
        e.style.transformOrigin = s < 0 ? '0 50%' : '100% 50%';
        an(e, [{ transform: 'perspective(700px) rotateY(0)', opacity: 1 }, { transform: `perspective(700px) rotateY(${s * 62}deg)`, opacity: 0.95, offset: 0.6 }, { transform: `perspective(700px) rotateY(${s * 100}deg)`, opacity: 0 }], 1300, 200 + (Math.abs(x - 1) + Math.abs(y - 2)) * 260);
      }
      return 2400;
    },
    // Ulug'bek: usturlob halqalari qarama-qarshi aylanib, osmonga yoyiladi
    halqalar() {
      const cx = W / 2, cy = H * 0.38, r = [0, 0.17, 0.31, 0.45, 0.6].map((v) => v * W);
      const d = (q) => `M${cx - q} ${cy}a${q} ${q} 0 1 0 ${q * 2} 0a${q} ${q} 0 1 0 ${-q * 2} 0Z`;
      for (let i = 0; i < 5; i++) {
        const s = el('span', 'gl-halqa');
        const y = yuz.cloneNode(true);
        y.style.clipPath = i === 4 ? `path(evenodd,"M-9 -9H${W + 9}V${H + 9}H-9Z${d(r[4])}")` : i ? `path(evenodd,"${d(r[i + 1])}${d(r[i])}")` : `path("${d(r[1])}")`;
        s.append(y);
        s.insertAdjacentHTML('beforeend', `<svg class="gl-chiz tur" viewBox="0 0 ${W} ${H}"><path pathLength="1" d="${d(r[Math.min(4, i + 1)])}"/></svg>`);
        s.style.transformOrigin = `${cx}px ${cy}px`;
        cover.append(s);
        const a = i === 4 ? 0 : (i % 2 ? -1 : 1) * (200 - i * 30);
        an(s, [{ transform: 'none', opacity: 1 }, { transform: `rotate(${a * 0.6}deg)`, opacity: 1, offset: 0.45 }, { transform: `rotate(${a}deg) scale(${i === 4 ? 1.9 : 3.4 - i * 0.3})`, opacity: 0 }], 2700, i * 90, 'cubic-bezier(.5,0,.5,1)');
      }
      almash();
      return 2700;
    },
  };
  const VAQT = { sinish: 2900, diafragma: 2500, qatlam: 3200, panjara: 2500, erish: 2700, chiganoq: 2400, zanjir: 2700, mexanizm: 2700, oynaklar: 2400, halqalar: 2700 };

  function build(d) {
    const root = document.documentElement;
    const G = THEMES[d.theme].gala;
    root.dataset.gala = G.och;
    root.dataset.san = G.san;
    root.dataset.das = G.das;
    root.dataset.hold = VAQT[G.och];
    for (const p of ['sahna', 'devor', 'friz', 'ramka', 'ark', 'gul']) root.style.setProperty(`--i-${p}`, `url(/img/gl-${G.id}-${p}.webp)`);
    root.style.setProperty('--i-juft', `url(/img/${G.juft || 'gips-juft'}.webp)`);
    if (window.CSS?.registerProperty) try { CSS.registerProperty({ name: '--b', syntax: '<angle>', inherits: false, initialValue: '0deg' }); } catch { /* bor */ }

    cover = $('cover');
    cover.querySelectorAll('.half').forEach((h) => h.remove());
    yuz = yasa(d);
    cover.prepend(yuz);
    cover.querySelector('.cv').prepend(el('span', 'gl-taklif', "Nikoh to'yiga taklifnoma"));
    if (G.och === 'zanjir') yuz.append(el('i', 'gl-tish'), el('i', 'gl-til'));
    cover.addEventListener('click', () => {
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) return an(cover, [{ opacity: 1 }, { opacity: 0 }], 300);
      W = cover.clientWidth;
      H = cover.clientHeight;
      yuz.querySelectorAll('.gl-tish,.gl-til').forEach((e) => e.remove());
      OCH[G.och]();
    }, { once: true });

    const hero = document.querySelector('.hero');
    $('heroImg').remove();
    const pic = hero.querySelector('.pic');
    pic.append(bezak('gl-sahna'), bezak('gl-juft'));
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    // Telefon qiyshaytirilsa yoki sichqoncha yursa, manzara chuqurligi seziladi
    const sur = (x, y) => {
      pic.style.setProperty('--sx', Math.max(-1, Math.min(1, x)).toFixed(3));
      pic.style.setProperty('--sy', Math.max(-1, Math.min(1, y)).toFixed(3));
    };
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
      hero.addEventListener('pointermove', (e) => sur((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1));
      window.addEventListener('deviceorientation', (e) => e.gamma != null && sur(e.gamma / 28, (e.beta - 45) / 35));
    }

    document.querySelector('.welcome').after(oyna(d, { art: G.art, devor: `/img/gl-${G.id}-devor.webp`, sahna: 'gl-sahna', juft: 'gl-juft' }));
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    const oy = Kino.MONTHS[m - 1];
    const G = THEMES[d.theme].gala;
    $('heroDate').textContent = `${day} / ${oy.toLowerCase()} / ${y}`;

    const s = el('div', 'gl-sanoq');
    const o = el('div', 'gl-sana');
    o.append(el('b', '', day), el('span', '', oy), el('small', '', y));
    s.append(bezak('gl-ramka'), o, $('cd'));
    $('cdBox').append(s);

    document.querySelectorAll('.wrap > section:not(.hero):not([hidden])').forEach((e, i) => {
      e.classList.add(`gl-${i % 3}`);
      e.prepend(bezak('gl-frz'));
    });
    document.querySelector('.card h2').after(bezak('gl-joy'));

    const tl = $('tl');
    if (tl.children.length) {
      tl.classList.remove('rv');
      tl.classList.add('gl-das');
      const n = tl.children.length;
      [...tl.children].forEach((r, i) => {
        r.classList.add('rv');
        r.style.setProperty('--e', `${68 + (32 * i) / Math.max(1, n - 1)}%`);
        r.style.setProperty('--k', `${Math.min(i, 5) * 0.16}s`);
        if (G.das === 'soat') { // siferblat millari shu bandning vaqtini ko'rsatadi
          const [hh, mm] = r.querySelector('dt').textContent.split(':').map(Number);
          const c = bezak('gl-sfr');
          c.style.setProperty('--h', `${((hh % 12) + (mm || 0) / 60) * 30}deg`);
          c.style.setProperty('--m', `${(mm || 0) * 6}deg`);
          r.prepend(c);
        }
      });
    }

    const t = $('tilaklar');
    const box = el('div', 'gl-tilak');
    box.append(...[...t.children].filter((e) => !e.matches('h2,.gl-frz')));
    t.append(box);
    document.querySelector('#anketa h2').before(bezak('gl-gul2 rv'));
    const end = document.querySelector('.final');
    end.append(bezak('gl-gul2 kat rv'), names(d));
    end.querySelector('.gp-ism').classList.add('rv');
  }
  window.Gala = { build, finish };
})();
