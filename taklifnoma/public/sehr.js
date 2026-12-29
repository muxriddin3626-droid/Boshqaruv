// O'nta sehrli dizayn: muqovasi har birida o'zicha ochiladi (OCH), qolgan qismi umumiy. Rasmlari tools/dala/sehr*.py dan.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const vars = (e, o) => {
    for (const k in o) e.style.setProperty(k, o[k]);
    return e;
  };
  // Har safar bir xil "tasodif": siniqlar va donalar joyi sakramaydi
  const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // Ochilganda muqova ustida chiziladigan zarralar: step(g, t, w, h) - t soniyada
  function paint(ms, step) {
    const c = el('canvas', 'sz-chiz');
    $('cover').append(c);
    const k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
    c.width = w * k;
    c.height = h * k;
    const g = c.getContext('2d');
    g.scale(k, k);
    let t0;
    const run = (now) => {
      t0 = t0 ?? now;
      const t = now - t0;
      if (!c.isConnected) return;
      g.clearRect(0, 0, w, h);
      if (t < ms) {
        step(g, t / 1000, w, h);
        requestAnimationFrame(run);
      }
    };
    requestAnimationFrame(run);
  }

  const NOTA = ['M4 18a4 3 -20 1 0 7-2V5l8-2v10a4 3 -20 1 0 2 2V0L9 3v11a5 4 0 0 0-5 4z', 'M4 18a4 3 -20 1 0 7-2V3c3 2 6 3 6 8 3-6-3-8-6-11H9v14a5 4 0 0 0-5 4z'].map((d) => new Path2D(d));

  // id -> { hold, make(box): muqova bo'laklari, open(): bosilganda }
  const OCH = {
    // Patlar yelpig'ichdek ikki yonga yig'iladi
    tovus: {
      hold: 2500,
      make: (b) => b.append(el('i', 'tv-fon'), ...[0, 1, 2, 3, 4, 5, 6].flatMap((k) => (k ? [k, -k] : [0])).reverse().map((k) => vars(el('i', 'tv-pat'), { '--a': `${k * 13}deg`, '--i': Math.abs(k), '--y': k < 0 ? -1 : 1 }))),
    },
    // Dala ichiga kirib boriladi, shoxlar ikki yonga ochiladi
    lavanda: {
      hold: 2700,
      make: (b) => b.append(el('i', 'lv-dala'), ...['a', 'b', 'c', 'd'].map((c) => el('i', `lv-shox ${c}`)), el('i', 'lv-nur')),
    },
    // Shar ko'tariladi, bulutlar ochiladi
    shar: {
      hold: 3300,
      make: (b) => b.append(el('i', 'sh-osmon'), el('i', 'sh-bulut a'), el('i', 'sh-shar kichik'), el('i', 'sh-shar'), el('i', 'sh-bulut b'), el('i', 'sh-bulut c'), el('i', 'sh-oq')),
    },
    // Shar silkinadi, ichida qor bo'roni, keyin ichiga kiriladi
    qorshar: {
      hold: 3300,
      make: (b) => b.append(el('i', 'qs-shar')),
      open: () => {
        const r = dice(7), q = many(260, () => [r(), r(), 0.6 + r() * 2.6, r() * 6.28, 0.5 + r()]);
        paint(3600, (g, t, w, h) => {
          const z = Math.min(1, t / 2.6) ** 3;
          const R = w * (0.3 + z * 1.6), x0 = w / 2, y0 = h * (0.4 + z * 0.1);
          g.fillStyle = '#fff';
          for (const [a, b, s, f, v] of q) {
            const d = Math.sqrt(b) * R, u = a * 6.28 + t * v * 2.4 + f;
            g.globalAlpha = Math.min(1, t * 3) * 0.85;
            g.beginPath();
            g.arc(x0 + Math.cos(u) * d, y0 + Math.sin(u * 1.1) * d * 0.95, s * (1 + z * 3), 0, 7);
            g.fill();
          }
        });
      },
    },
    // Anor yoriladi, yoqut donalar sochiladi
    anor: {
      hold: 2500,
      make: (b) => b.append(el('i', 'an-yarim a'), el('i', 'an-yarim b'), el('i', 'an-nur')),
      open: () => {
        const r = dice(11), q = many(120, () => ({ a: r() * 6.28, v: 0.25 + r() * 1.25, s: 5 + r() * 13, f: r() * 6.28, d: r() * 0.35 }));
        paint(3300, (g, t, w, h) => {
          for (const p of q) {
            const u = t - 0.35 - p.d;
            if (u < 0) continue;
            const m = p.v * h * 0.62 * (1 - Math.exp(-2.6 * u)), k = p.s * (1 + u * 0.9);
            g.save();
            g.translate(w / 2 + Math.cos(p.a) * m, h * 0.42 + Math.sin(p.a) * m + 330 * u * u * 0.5);
            g.rotate(p.f + u * 2.4 * (p.a > 3 ? 1 : -1));
            const c = g.createRadialGradient(-k * 0.25, -k * 0.35, 1, 0, 0, k);
            c.addColorStop(0, '#ffb3b8');
            c.addColorStop(0.28, '#e0213c');
            c.addColorStop(1, '#6d0418');
            g.fillStyle = c;
            g.beginPath();
            g.moveTo(0, -k);
            g.bezierCurveTo(k * 0.95, -k * 0.35, k * 0.8, k * 0.85, 0, k * 0.85);
            g.bezierCurveTo(-k * 0.8, k * 0.85, -k * 0.95, -k * 0.35, 0, -k);
            g.fill();
            g.fillStyle = 'rgba(255,255,255,.75)';
            g.beginPath();
            g.ellipse(-k * 0.28, -k * 0.12, k * 0.1, k * 0.24, 0.4, 0, 7);
            g.fill();
            g.restore();
          }
        });
      },
    },
    // Rangli oyna tavaqalari ochiladi, ichkaridan nur tushadi
    vitraj: {
      hold: 2900,
      make: (b) => b.append(el('i', 'vt-nur'), el('i', 'vt-tav a'), el('i', 'vt-tav b')),
    },
    // Galaktika ichiga uchib kiriladi
    galaktika: {
      hold: 3000,
      make: (b) => b.append(el('i', 'gl-osmon'), el('i', 'gl-halqa')),
      open: () => {
        const r = dice(5), q = many(300, () => [r() * 6.28, 0.05 + r() * 0.95, r(), ['#fff', '#cdbcff', '#ffdf9e', '#9fd0ff'][Math.floor(r() * 4)]]);
        paint(3700, (g, t, w, h) => {
          const go = t * t * 0.34;
          g.lineCap = 'round';
          for (const [a, d, z, c] of q) {
            const p = (z + go) % 1, m = (p ** 2.2 * d + 0.02) * h * 0.95, l = m * Math.min(0.32, t * 0.12);
            const x = Math.cos(a + t * 0.12), y = Math.sin(a + t * 0.12);
            g.globalAlpha = Math.min(1, p * 1.6) * Math.min(1, t * 2);
            g.strokeStyle = c;
            g.lineWidth = 0.6 + p * 2.2;
            g.beginPath();
            g.moveTo(w / 2 + x * (m - l), h * 0.29 + y * (m - l));
            g.lineTo(w / 2 + x * m, h * 0.29 + y * m);
            g.stroke();
          }
        });
      },
    },
    // Muz darz ketadi va parcha-parcha to'kiladi
    muz: {
      hold: 2300,
      make: (b) => {
        const r = dice(23), X = 5, Y = 9, at = many(Y + 1, (y) => many(X + 1, (x) => [(x / X) * 100 + (x % X ? (r() - 0.5) * 15 : 0), (y / Y) * 100 + (y % Y ? (r() - 0.5) * 9 : 0)]));
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
          const [a, c, d, e] = [at[y][x], at[y][x + 1], at[y + 1][x + 1], at[y + 1][x]];
          for (const tri of r() > 0.5 ? [[a, c, d], [a, d, e]] : [[a, c, e], [c, d, e]]) {
            const [cx, cy] = [0, 1].map((k) => (tri[0][k] + tri[1][k] + tri[2][k]) / 3);
            const far = Math.hypot(cx - 50, (cy - 44) * 1.6);
            const s = el('i', 'mz-parcha');
            s.style.clipPath = `polygon(${tri.map((p) => `${p[0].toFixed(1)}% ${p[1].toFixed(1)}%`)})`;
            vars(s, { '--x': `${((cx - 50) * 1.5).toFixed(0)}%`, '--r': `${((r() - 0.5) * 220).toFixed(0)}deg`, '--q': `${((r() - 0.5) * 160).toFixed(0)}deg`, '--d': `${(0.55 + far * 0.009 + r() * 0.12).toFixed(2)}s` });
            s.style.transformOrigin = `${cx.toFixed(1)}% ${cy.toFixed(1)}%`;
            b.append(s);
          }
        }
        let line = '';
        for (let i = 0; i < 13; i++) {
          let a = (i / 13) * 6.28 + r() * 0.3, x = 50, y = 88;
          line += `M${x} ${y}`;
          for (let k = 0; k < 6; k++) {
            a += (r() - 0.5) * 0.7;
            x += Math.cos(a) * (7 + r() * 9);
            y += Math.sin(a) * (9 + r() * 14);
            line += `L${x.toFixed(1)} ${y.toFixed(1)}`;
          }
        }
        b.insertAdjacentHTML('beforeend', `<svg class="mz-darz" viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="${line}"/></svg>`); // faqat sonlardan yasalgan chizma
      },
    },
    // Qog'oz qatlamlar birin-ketin kattalashib, ichkariga yo'l ochadi
    qogoz: {
      hold: 2700,
      make: (b) => {
        const COL = ['#e8735f', '#f0917a', '#f5b096', '#f8cbb0', '#c9d3b4', '#a9ba94', '#fbe6d2'];
        const flower = (R, n, dip, turn) => {
          let s = '';
          for (let i = 0; i <= 180; i++) {
            const a = (i / 180) * Math.PI * 2, q = R * (1 - dip + dip * Math.abs(Math.cos((a * n) / 2 + turn)) ** 0.7);
            s += `${i ? 'L' : 'M'}${(200 + Math.cos(a) * q).toFixed(1)} ${(200 + Math.sin(a) * q).toFixed(1)}`;
          }
          return `${s}z`;
        };
        COL.map((c, i) => {
          const R = 196 - i * 17;
          b.insertAdjacentHTML('afterbegin', `<svg class="qg-qat" style="--i:${i}" viewBox="0 0 400 400" aria-hidden="true"><path fill="${c}" fill-rule="evenodd" d="M-600-900H1000V1300H-600z${flower(R, 8 + (i % 3) * 2, 0.17, i * 0.6)}"/></svg>`);
        });
        b.append(...['a', 'b', 'c', 'd'].map((c) => el('i', `qg-gul ${c}`)));
      },
    },
    // Klavishlar to'lqin bo'lib bosiladi, oltin notalar uchadi
    royal: {
      hold: 2900,
      make: (b) => {
        const k = el('span', 'ry-klav');
        k.append(...many(8, (i) => vars(el('i', 'oq'), { '--i': i })), ...[0, 1, 3, 4, 5].map((i) => vars(el('i', 'qora'), { '--i': i })));
        b.append(el('i', 'ry-gul'), k, el('i', 'ry-oq'));
      },
      open: () => {
        const r = dice(3), q = many(34, (i) => [(i % 8) / 8 + 0.06, i * 0.055, r(), NOTA[i % 2], 0.8 + r() * 1.1]);
        paint(3500, (g, t, w, h) => {
          for (const [x, d, f, n, s] of q) {
            const u = (t - d) / 1.9;
            if (u < 0 || u > 1) continue;
            g.save();
            g.globalAlpha = Math.min(1, u * 6, (1 - u) * 3);
            g.translate(x * w + Math.sin(u * 5 + f * 6) * 24, h * 0.66 - u * h * (0.45 + f * 0.25));
            g.rotate(Math.sin(u * 4 + f * 6) * 0.35);
            g.scale(s, s);
            g.fillStyle = f > 0.5 ? '#b98a3e' : '#d8b26a';
            g.fill(n);
            g.restore();
          }
        });
      },
    },
  };

  const line = () => el('i', 'sz-bezak');
  const band = () => {
    const g = el('i', 'sz-gul rv');
    g.setAttribute('aria-hidden', 'true');
    return g;
  };
  function names(d) {
    const h = el('div', 'sz-ism');
    h.translate = false;
    h.style.setProperty('--n', Math.max(d.groom.length, d.bride.length, 6));
    h.append(el('span', '', d.groom), el('b', '', '&'), el('span', '', d.bride));
    return h;
  }

  function build(d) {
    const root = document.documentElement, o = OCH[d.theme];
    root.dataset.sehr = '';
    root.dataset.hold = o.hold;
    root.style.setProperty('--hold', `${o.hold - 500}ms`);
    root.style.setProperty('--uz', d.groom.length + d.bride.length + 4);
    const box = el('span', 'sz-muq');
    box.setAttribute('aria-hidden', 'true');
    o.make(box);
    $('cover').prepend(box);
    if (o.open && !matchMedia('(prefers-reduced-motion:reduce)').matches) $('cover').addEventListener('click', o.open, { once: true });

    const hero = document.querySelector('.hero');
    $('heroImg').remove();
    hero.querySelector('.pic').append(el('i', 'sz-fon'));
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
    $('heroDate').textContent = `${day} / ${Kino.MONTHS[m - 1].toLowerCase()} / ${y}`;
    $('heroDate').before(line());
    document.querySelectorAll('.silk h2, #dressBox h3, #anketa h2').forEach((h) => h.after(line()));
    $('title').before(band());
    $('dastur').prepend(band());
    const end = document.querySelector('.final');
    end.append(names(d));
    end.querySelector('.sz-ism').classList.add('rv');
  }
  window.Sehr = { build, finish };
})();
