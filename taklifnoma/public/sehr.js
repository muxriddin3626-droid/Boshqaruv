// Sehrli dizaynlar (nikoh va boshqa bayramlar): muqovasi har birida o'zicha ochiladi (OCH), qolgan qismi umumiy. Rasmlari tools/dala/sehr*.py dan.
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

  // Rangli qog'ozlar: (x0, y0) nuqtadan otiladi, keyin sekin tushadi
  function confetti(ms, cols, x0 = 0.5, y0 = 0.5, n = 170, wait = 0) {
    const r = dice(17), q = many(n, () => ({ a: r() * 6.28, v: 0.3 + r() * 0.9, w: 5 + r() * 7, f: r() * 6.28, s: 3 + r() * 6, c: cols[Math.floor(r() * cols.length)], o: r() > 0.7 }));
    paint(ms, (g, t, w, h) => {
      const u = t - wait;
      if (u < 0) return;
      for (const p of q) {
        const m = p.v * (1 - Math.exp(-3 * u)) * h * 0.6;
        g.save();
        g.globalAlpha = Math.min(1, Math.max(0, (ms / 1000 - t) * 2));
        g.translate(w * x0 + Math.cos(p.a) * m * 0.8 + Math.sin(u * 2 + p.f) * 12, h * y0 + Math.sin(p.a) * m - h * 0.12 * (1 - Math.exp(-3 * u)) + 90 * u * u);
        g.rotate(p.f + u * p.s * 0.6);
        g.scale(1, Math.cos(u * p.s + p.f));
        g.fillStyle = p.c;
        if (p.o) {
          g.beginPath();
          g.arc(0, 0, p.w * 0.5, 0, 7);
          g.fill();
        } else g.fillRect(-p.w / 2, -p.w * 0.3, p.w, p.w * 0.6);
        g.restore();
      }
    });
  }
  const PARTY = ['#ff5d73', '#ffc145', '#4ecdc4', '#5b8def', '#b17be0', '#ff9f68'];
  // Tutun: pastdan ko'tariladigan yumshoq bulutchalar
  function smoke(ms, x0, y0, spread, col, up) {
    const r = dice(9), q = many(46, () => [r() - 0.5, r() * 0.9, r(), 10 + r() * 24]);
    paint(ms, (g, t, w, h) => {
      for (const [x, d, f, s] of q) {
        const u = (t - d) / 1.5;
        if (u < 0 || u > 1) continue;
        g.globalAlpha = (1 - u) * 0.5;
        g.fillStyle = col;
        g.beginPath();
        g.arc(w * x0 + x * w * spread * (1 + u) + Math.sin(u * 4 + f * 6) * 10, h * y0 - u * h * up * (0.5 + f), s * (0.5 + u * 1.6), 0, 7);
        g.fill();
      }
    });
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
    // Sharlar osmonga uchadi, ortidan bayram xonasi ko'rinadi
    sharlar: {
      hold: 2700,
      make: (b) => {
        const r = dice(31), C = ['#ff6b81', '#ffb84d', '#ffd93d', '#5fd3bc', '#5fa8f5', '#b58cf0', '#ff8fc0'];
        b.append(el('i', 'br-fon'), ...many(34, (i) => vars(el('i', 'br-shar'), { '--c': C[i % 7], '--x': `${(i % 5) * 23 - 6 + r() * 10}%`, '--y': `${Math.floor(i / 5) * 14.5 - 4 + r() * 7}%`, '--d': `${(0.75 - Math.floor(i / 5) * 0.11 + r() * 0.15).toFixed(2)}s`, '--k': (0.85 + r() * 0.4).toFixed(2), '--t': `${(-r() * 4).toFixed(1)}s` })));
      },
      open: () => confetti(3200, PARTY, 0.5, 0.55, 150, 0.5),
    },
    // Shamlar puflab o'chiriladi, tutun chiqadi va bayram boshlanadi
    tort: {
      hold: 3100,
      make: (b) => b.append(el('i', 'tr-tort'), el('i', 'tr-olov'), el('i', 'tr-qora'), el('i', 'tr-oq')),
      open: () => {
        smoke(3600, 0.5, 0.42, 0.34, '#e8dcd2', 0.3);
        confetti(3600, PARTY, 0.5, 0.42, 190, 1.35);
      },
    },
    // Sehrli uchqunlar aylanib, qasr darvozasini ochadi
    malika: {
      hold: 2900,
      make: (b) => b.append(el('i', 'ml-qasr')),
      open: () => {
        const r = dice(13), q = many(210, (i) => [i / 210, r(), 0.5 + r(), ['#fff', '#ffe9a8', '#ffc2dd', '#fff6d8'][i % 4]]);
        paint(3400, (g, t, w, h) => {
          const rad = Math.max(0, (t - 0.5) / 2) ** 1.7 * h * 0.8;
          for (const [k, f, s, c] of q) {
            const u = t * 1.5 - k * 1.4;
            if (u < 0) continue;
            const a = k * 22 + t * 2.6, m = 26 + f * 60 + Math.min(1, u) * w * 0.12 + rad, z = s * (2 + 3 * Math.abs(Math.sin(t * 6 + f * 9)));
            g.globalAlpha = Math.min(1, u * 2) * Math.max(0, Math.min(1, (3.2 - t) * 2));
            g.fillStyle = c;
            g.save();
            g.translate(w / 2 + Math.cos(a) * m, h * 0.46 + Math.sin(a) * m);
            g.beginPath();
            for (let j = 0; j < 8; j++) g[j ? 'lineTo' : 'moveTo'](Math.cos(j * 0.785) * (j % 2 ? z * 0.32 : z * 1.7), Math.sin(j * 0.785) * (j % 2 ? z * 0.32 : z * 1.7));
            g.fill();
            g.restore();
          }
        });
      },
    },
    // Raketa uchadi
    kosmos: {
      hold: 3000,
      make: (b) => {
        const r = dice(41), k = el('span', 'ks-raketa');
        k.append(el('i', 'ks-olov'), el('i', 'ks-tan'));
        b.append(el('i', 'ks-osmon'), ...many(46, () => vars(el('i', 'ks-yulduz'), { left: `${r() * 100}%`, top: `${r() * 92}%`, '--s': `${1 + r() * 2.4}px`, '--t': `${-r() * 3}s` })), el('i', 'ks-sayyora a'), el('i', 'ks-sayyora b'), k, el('i', 'ks-yer'));
      },
      open: () => smoke(3300, 0.5, 0.86, 0.75, '#fff', 0.12),
    },
    // Barglar ikki yonga ochiladi, sherchalar mo'ralaydi
    jungli: {
      hold: 2300,
      make: (b) => {
        const g = many(10, (i) => vars(el('i', 'jn-barg'), { '--y': `${Math.floor(i / 2) * 21 - 11}%`, '--s': i % 2 ? 1 : -1, '--a': `${(i * 37) % 50 - 25}deg`, '--i': Math.floor(i / 2) }));
        b.append(el('i', 'jn-fon'), ...g.slice(0, 6), el('i', 'jn-sher'), ...g.slice(6)); // sherchaning boshi barglar ustida
      },
    },
    // Oltin yosh soni va mushakbozlik
    yubiley: {
      hold: 3200,
      make: (b, d) => {
        const n = el('span', 'yb-son', d.age || '★');
        n.dataset.n = n.textContent;
        b.append(el('i', 'yb-fon'), el('i', 'yb-gul'), n);
      },
      open: () => {
        const r = dice(19), q = many(7, (i) => ({ x: 0.15 + r() * 0.7, y: 0.14 + r() * 0.42, d: i * 0.34, h: ['#ffd77a', '#fff1c4', '#ffb347', '#f7e3a1'][i % 4], p: many(64, () => [r() * 6.28, 0.35 + r() * 0.65]) }));
        paint(3800, (g, t, w, h) => {
          for (const f of q) {
            const u = t - f.d;
            if (u < 0 || u > 1.5) continue;
            g.strokeStyle = f.h;
            g.globalAlpha = Math.max(0, 1 - u / 1.5);
            for (const [a, v] of f.p) {
              const m = (k) => v * w * 0.42 * (1 - Math.exp(-3.4 * k)), e = Math.max(0, u - 0.09), G = 60;
              g.lineWidth = 2.2 * (1 - u / 1.7);
              g.beginPath();
              g.moveTo(f.x * w + Math.cos(a) * m(e), f.y * h + Math.sin(a) * m(e) + G * e * e);
              g.lineTo(f.x * w + Math.cos(a) * m(u), f.y * h + Math.sin(a) * m(u) + G * u * u);
              g.stroke();
            }
          }
        });
      },
    },
    // O'ymakor darvoza ochiladi
    shahzoda: {
      hold: 2900,
      make: (b) => b.append(el('i', 'vt-nur'), el('i', 'vt-tav a'), el('i', 'vt-tav b')),
    },
    // Atlas parda surilib, toychoq chiqadi
    toychoq: {
      hold: 2700,
      make: (b) => b.append(el('i', 'tc-parda a'), el('i', 'tc-parda b'), el('i', 'tc-tepa')),
      open: () => confetti(3300, ['#e23d6d', '#f7b731', '#20b2a6', '#7b4fc9', '#f6e27a'], 0.5, 0.6, 130, 0.9),
    },
    // Beshik tebranadi, bulutlar ko'tariladi
    beshik: {
      hold: 3000,
      make: (b) => {
        const r = dice(27);
        b.append(el('i', 'bk-osmon'), ...many(5, (i) => vars(el('i', 'bk-yulduz'), { left: `${10 + i * 19}%`, '--l': `${8 + r() * 17}svh`, '--t': `${-i * 0.9}s` })), el('i', 'sh-bulut a'), el('i', 'bk-beshik'), el('i', 'sh-bulut b'), el('i', 'sh-bulut c'), el('i', 'sh-oq'));
      },
    },
    // Sovg'a qutisi ochilib, ayiqcha sakrab chiqadi
    ayiqcha: {
      hold: 3300,
      make: (b) => {
        const q = el('span', 'ay-quti');
        q.append(el('i', 'ay-ich'), el('i', 'ay-ayiq'), el('i', 'ay-old'), el('i', 'ay-qopqoq'));
        b.append(el('i', 'ay-fon'), q);
      },
      open: () => confetti(3700, ['#e9b7a5', '#f6dcb8', '#b9cfd8', '#d9a86c', '#fff'], 0.5, 0.56, 150, 0.75),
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
    h.style.setProperty('--n', Math.max(d.groom.length, d.bride.length, 6));
    h.append(el('span', '', d.groom));
    if (d.bride) h.append(el('b', '', '&'), el('span', '', d.bride));
    else if (d.age) h.append(el('b', 'yosh', `${d.age} yosh`));
    h.querySelectorAll('span').forEach((e) => (e.translate = false));
    return h;
  }

  function build(d) {
    const root = document.documentElement, o = OCH[d.theme];
    root.dataset.sehr = '';
    root.dataset.hold = o.hold;
    root.style.setProperty('--hold', `${o.hold - 500}ms`);
    root.style.setProperty('--uz', Events.names(d).length);
    const box = el('span', 'sz-muq');
    box.setAttribute('aria-hidden', 'true');
    o.make(box, d);
    $('cover').prepend(box);
    if (o.open && !matchMedia('(prefers-reduced-motion:reduce)').matches) $('cover').addEventListener('click', o.open, { once: true });

    const hero = document.querySelector('.hero');
    $('heroImg').remove();
    hero.querySelector('.pic').append(el('i', 'sz-fon'));
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', Events.of(d).inv));
    if (d.photo) {
      const s = el('section', 'silk rasmi');
      const f = el('div', 'ph rv');
      const i = el('img');
      i.src = d.photo;
      i.alt = Events.alt(d);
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
  window.Sehr = { build, finish, och: OCH, kit: { el, many, vars, dice, paint, confetti, smoke } };
})();
