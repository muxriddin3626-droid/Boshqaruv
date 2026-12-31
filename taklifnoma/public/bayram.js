// Bayram dizaynlarining ochilishlari. Dizayn themes.js dagi `och` orqali birini tanlaydi, ranglari (--k1, --k2, --k3) va rasmlari designs.css da.
// Muqova ortida bosh sahna turadi: ustidagi qatlam ochilib, sahna o'sha joyida ko'rinadi.
(function () {
  'use strict';
  const { el, many, vars, dice, paint, confetti, smoke } = Sehr.kit;
  const TAU = 6.2832;
  const qat = (cls) => el('i', `by-qat ${cls || ''}`);
  const obj = (cls) => el('i', `by-obj ${cls || ''}`);
  const ranglar = (d) => THEMES[d.theme].fx.colors;
  // Yubileyda yosh soni katta chiqadi
  const son = (b, d) => {
    if (Events.id(d.theme) !== 'yubiley' || !d.age) return;
    const n = el('span', 'by-son', d.age);
    b.append(n);
    b.classList.add('sonli');
  };
  // Shakllar: g.translate qilingan joyda chiziladi, z - kattaligi
  const SHAKL = {
    gul: (g, z) => {
      g.beginPath();
      g.moveTo(0, -z);
      g.bezierCurveTo(z * 1.1, -z * 0.7, z * 0.8, z * 0.7, 0, z);
      g.bezierCurveTo(-z * 0.8, z * 0.7, -z * 1.1, -z * 0.7, 0, -z);
      g.fill();
    },
    barg: (g, z) => {
      g.beginPath();
      g.moveTo(0, -z * 1.3);
      g.quadraticCurveTo(z * 0.85, 0, 0, z * 1.3);
      g.quadraticCurveTo(-z * 0.85, 0, 0, -z * 1.3);
      g.fill();
    },
    kapalak: (g, z) => {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(s * z * 0.62, -z * 0.35, z * 0.62, z * 0.5, s * -0.6, 0, TAU);
        g.ellipse(s * z * 0.45, z * 0.42, z * 0.42, z * 0.36, s * 0.6, 0, TAU);
        g.fill();
      }
    },
    qum: (g, z) => {
      g.beginPath();
      g.arc(0, 0, z * 0.16, 0, TAU);
      g.fill();
    },
    yulduz: (g, z) => {
      g.beginPath();
      for (let j = 0; j < 8; j++) g[j ? 'lineTo' : 'moveTo'](Math.cos(j * 0.785) * (j % 2 ? z * 0.3 : z), Math.sin(j * 0.785) * (j % 2 ? z * 0.3 : z));
      g.fill();
    },
  };
  // Aylanib uchadigan uchqunlar
  function uchqun(ms, cols, y0 = 0.42, n = 150) {
    const r = dice(13), q = many(n, () => [r() * TAU, 0.25 + r(), r() * 0.7, cols[Math.floor(r() * cols.length)], 3 + r() * 7]);
    paint(ms, (g, t, w, h) => {
      for (const [a, v, d, c, z] of q) {
        const u = t - d;
        if (u < 0) continue;
        const m = v * h * 0.62 * (1 - Math.exp(-1.5 * u)), b = a + u * 0.9;
        g.save();
        g.globalAlpha = Math.min(1, u * 4) * Math.max(0, Math.min(1, (ms / 1000 - 0.3 - t) * 1.6));
        g.fillStyle = c;
        g.translate(w / 2 + Math.cos(b) * m, h * y0 + Math.sin(b) * m);
        SHAKL.yulduz(g, z * (0.6 + 0.4 * Math.sin(t * 9 + a * 5)));
        g.restore();
      }
    });
  }

  const MECH = {
    // Baxmal parda ikki yonga yig'iladi
    parda: {
      hold: 2900,
      make: (b) => b.append(el('i', 'by-parda a'), el('i', 'by-parda b'), el('i', 'by-tepa'), obj('ketar')),
      open: (d) => confetti(3300, ranglar(d), 0.5, 0.5, 120, 1.1),
    },
    // Sovg'a qutisi
    quti: {
      hold: 3300,
      make: (b) => {
        const q = el('span', 'by-quti');
        q.append(el('i', 'ich'), obj('chiqar'), el('i', 'old'), el('i', 'qopqoq'));
        b.append(qat('nurli'), q);
      },
      open: (d) => confetti(3700, ranglar(d), 0.5, 0.56, 150, 0.75),
    },
    // Tuxum qimirlab, yoriladi
    tuxum: {
      hold: 3500,
      make: (b) => {
        const q = el('span', 'by-tuxum');
        q.append(obj('chiqar'), el('i', 'past'), el('i', 'yuqori'));
        b.append(qat('nurli'), q);
      },
      open: (d) => confetti(3900, ranglar(d), 0.5, 0.5, 110, 1.3),
    },
    // Osmonga ko'tariladi
    uchish: {
      hold: 3000,
      make: (b) => {
        const r = dice(41);
        b.append(qat('osmon'), ...many(9, (i) => vars(el('i', 'by-bulut'), { '--x': `${-20 + r() * 90}%`, '--y': `${i * 11 - 6}%`, '--z': `${34 + r() * 40}%`, '--t': `${-r() * 6}s` })), obj('uchar'));
      },
      open: (d) => uchqun(3300, ranglar(d), 0.62, 70),
    },
    // Nurlar orasidan sahna yorishadi
    yorish: {
      hold: 2800,
      make: (b) => b.append(qat('nurli aylana'), obj('aylanar')),
      open: (d) => uchqun(3200, ranglar(d)),
    },
    // Pufaklar ekranni to'ldirib yuqoriga ketadi
    pufak: {
      hold: 3000,
      make: (b) => {
        const r = dice(29);
        b.append(qat('suv'), obj('suzar'), ...many(20, () => vars(el('i', 'by-pufak'), { '--x': `${r() * 96}%`, '--z': `${9 + r() * 42}px`, '--t': `${(-r() * 9).toFixed(1)}s`, '--v': `${(6 + r() * 5).toFixed(1)}s` })));
      },
      open: () => {
        const r = dice(7), q = many(150, () => [r(), r() * 1.1, 6 + r() * 30, 0.7 + r() * 0.8]);
        paint(3400, (g, t, w, h) => {
          for (const [x, d, s, v] of q) {
            const u = t - d;
            if (u < 0) continue;
            const X = x * w + Math.sin(u * 4 + x * 20) * 12, Y = h + 50 - u * h * v;
            g.strokeStyle = 'rgba(255,255,255,.85)';
            g.fillStyle = 'rgba(255,255,255,.2)';
            g.lineWidth = 1.4;
            g.beginPath();
            g.arc(X, Y, s, 0, TAU);
            g.fill();
            g.stroke();
            g.beginPath();
            g.arc(X, Y, s * 0.68, 3.5, 4.5);
            g.stroke();
          }
        });
      },
    },
    // Bulutlar ikki yonga suriladi
    bulut: {
      hold: 2800,
      make: (b) => {
        const r = dice(33);
        b.append(qat('osmon tez'), ...many(14, (i) => vars(el('i', 'by-bulut yon'), { '--s': i % 2 ? 1 : -1, '--x': `${(i % 2 ? 34 : -34) + (r() - 0.5) * 26}%`, '--y': `${Math.floor(i / 2) * 15 - 5}%`, '--z': `${88 + r() * 26}%`, '--t': `${-r() * 5}s`, '--i': Math.floor(i / 2) })), obj('ketar'));
      },
      open: (d) => uchqun(3100, ranglar(d), 0.44, 80),
    },
    // Gulbarg, barg, kapalak yoki qum bo'roni ekranni supurib o'tadi
    boron: {
      hold: 2900,
      make: (b, d, shakl) => {
        const r = dice(53), rang = ranglar(d), c = el('canvas', 'by-toq');
        b.append(qat('yumshoq'), c, obj('ketar'));
        requestAnimationFrame(() => { // atrofdagi gulchambar
          const w = (c.width = c.clientWidth * 2), h = (c.height = c.clientHeight * 2), g = c.getContext('2d');
          if (!w) return;
          for (let i = 0; i < 230; i++) {
            const a = r() * TAU, k = 0.8 + r() * 0.42;
            g.save();
            g.globalAlpha = 0.55 + r() * 0.45;
            g.fillStyle = rang[Math.floor(r() * rang.length)];
            g.translate(w / 2 + Math.cos(a) * w * 0.56 * k, h * 0.45 + Math.sin(a) * h * 0.5 * k);
            g.rotate(r() * TAU);
            SHAKL[shakl](g, (10 + r() * 18) * (w / 720) * 1.6);
            g.restore();
          }
        });
      },
      open: (d, shakl) => {
        const r = dice(61), rang = ranglar(d), n = shakl === 'qum' ? 900 : 230;
        const q = many(n, () => ({ y: r() * 1.3 - 0.15, d: r() * 1.5, v: 0.75 + r() * 0.7, z: 9 + r() * 17, f: r() * TAU, s: 2 + r() * 5, c: rang[Math.floor(r() * rang.length)] }));
        paint(3500, (g, t, w, h) => {
          for (const p of q) {
            const u = t - p.d;
            if (u < 0) continue;
            g.save();
            g.fillStyle = p.c;
            g.translate(-40 + u * p.v * w * 1.15, p.y * h + Math.sin(u * 3 + p.f) * h * 0.06 - u * h * 0.07);
            g.rotate(p.f + u * p.s * 0.5);
            g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(u * p.s + p.f)));
            SHAKL[shakl](g, p.z);
            g.restore();
          }
        });
      },
    },
    // Katta konvert
    konvert: {
      hold: 3100,
      make: (b) => b.append(el('i', 'by-xat orqa'), el('i', 'by-xat tana'), el('i', 'by-xat qopqoq'), obj('muhr')),
      open: (d) => uchqun(3300, ranglar(d), 0.5, 80),
    },
    // O'tib ketayotib sahnani ochadi
    haydash: {
      hold: 3000,
      make: (b) => b.append(qat('yol'), obj('yurar')),
      open: (d, kind) => {
        if (kind === 'parvoz') uchqun(3300, ranglar(d), 0.4, 60);
        else {
          const r = dice(3), q = many(70, () => [r() * 1.3, r(), 8 + r() * 20]);
          paint(3300, (g, t, w, h) => { // izidan chang
            g.fillStyle = 'rgba(255,248,235,.55)';
            for (const [k, y, s] of q) {
              const u = t - 0.75 - k * 0.8;
              if (u < 0 || u > 1.1) continue;
              g.globalAlpha = 1 - u / 1.1;
              g.beginPath();
              g.arc(k * w * 0.9 - 30, h * (0.62 - y * 0.05 - u * 0.05), s * (0.6 + u * 1.7), 0, TAU);
              g.fill();
            }
          });
        }
      },
    },
    // Sakrab, ekranga uchib keladi
    zoom: {
      hold: 2700,
      make: (b, d, tik) => b.append(qat('nurli'), el('i', 'by-soya'), obj(tik ? 'keladi tik' : 'keladi')),
      open: (d) => confetti(3200, ranglar(d), 0.5, 0.45, 170, 1.55),
    },
    // Shar kattalashib yoriladi
    pop: {
      hold: 2700,
      make: (b) => {
        const r = dice(71);
        b.append(qat('nurli'), ...many(8, (i) => vars(el('i', 'by-mayda'), { '--c': `var(--k${(i % 3) + 1})`, '--x': `${(i % 2 ? 64 : -6) + r() * 26}%`, '--y': `${i * 11 + r() * 5}%`, '--z': `${20 + r() * 12}%`, '--t': `${-r() * 4}s` })), el('i', 'by-shar'), obj('ustida'));
      },
      open: (d) => confetti(3300, ranglar(d), 0.5, 0.4, 260, 1.25),
    },
    // Disko-shar va nurlar
    disko: {
      hold: 3000,
      make: (b) => b.append(qat('tungi'), el('i', 'by-nur a'), el('i', 'by-nur b'), el('i', 'by-ip'), obj('osilgan')),
      open: (d) => {
        const r = dice(5), rang = ranglar(d), q = many(90, () => [r() * TAU, 0.2 + r(), rang[Math.floor(r() * rang.length)], 3 + r() * 9]);
        paint(3300, (g, t, w, h) => {
          g.globalCompositeOperation = 'lighter';
          for (const [a, m, c, z] of q) {
            const b = a + t * 1.6;
            g.globalAlpha = Math.max(0, Math.min(0.85, t * 1.5, (3 - t) * 1.5)) * (0.5 + 0.5 * Math.sin(t * 7 + a * 3));
            g.fillStyle = c;
            g.beginPath();
            g.ellipse(w / 2 + Math.cos(b) * m * w * 0.8, h * 0.4 + Math.sin(b) * m * h * 0.6, z, z * 0.7, b, 0, TAU);
            g.fill();
          }
        });
      },
    },
    // Fonuslar osmonga
    fonar: {
      hold: 3000,
      make: (b) => {
        const r = dice(83);
        b.append(qat('tungi'), ...many(14, (i) => vars(el('i', 'by-fonar'), { '--x': `${(i % 4) * 25 - 3 + r() * 10}%`, '--y': `${Math.floor(i / 4) * 17 - 4 + r() * 8}%`, '--z': `${11 + r() * 12}%`, '--t': `${-r() * 5}s`, '--d': `${(0.2 + r() * 0.8).toFixed(2)}s` })), obj('uchar'));
      },
      open: (d) => uchqun(3300, ranglar(d), 0.6, 90),
    },
    // Kitob muqovasi ochiladi
    kitob: {
      hold: 2900,
      make: (b) => {
        const k = el('span', 'by-kitob');
        k.append(el('i', 'by-ramka'), obj('naqsh'));
        b.append(k);
      },
      open: (d) => uchqun(3300, ranglar(d), 0.45, 130),
    },
    // Koshinlar birin-ketin ag'dariladi
    koshin: {
      hold: 3000,
      make: (b) => b.append(...many(45, (i) => {
        const x = i % 5, y = Math.floor(i / 5);
        return vars(el('i', 'by-koshin'), { left: `${x * 20}%`, top: `${y * 11.12}%`, '--d': `${(0.25 + Math.hypot(x - 2, (y - 3.5) * 0.9) * 0.27).toFixed(2)}s` });
      }), obj('ketar doira')),
      open: (d) => uchqun(3200, ranglar(d), 0.42, 60),
    },
    // Darvoza ko'tariladi
    darvoza: {
      hold: 3000,
      make: (b) => {
        const k = el('span', 'by-darvoza');
        k.append(obj('naqsh'));
        b.append(k);
      },
      open: () => smoke(3000, 0.5, 0.97, 1.1, '#efe0c4', 0.1),
    },
    // Har zarbda sahna kattaroq ochiladi
    zarba: {
      hold: 2900,
      make: (b) => b.append(qat('nurli zarbali'), obj('urilar')),
      open: (d) => {
        const rang = ranglar(d);
        paint(3000, (g, t, w, h) => {
          [0.25, 0.8, 1.35].forEach((s, i) => {
            const u = t - s;
            if (u < 0 || u > 1.1) return;
            for (let k = 0; k < 3; k++) {
              g.globalAlpha = (1 - u / 1.1) * 0.9;
              g.strokeStyle = rang[(i + k) % rang.length];
              g.lineWidth = 9 * (1 - u / 1.2);
              g.beginPath();
              g.arc(w / 2, h * 0.42, Math.max(0, 90 + (u - k * 0.09) * h * 0.75), 0, TAU);
              g.stroke();
            }
          });
        });
      },
    },
    // Projektor nuri qidirib, sahnani yoritadi
    projektor: {
      hold: 3300,
      make: (b) => b.append(qat('qorongi'), obj('ketar')),
      open: (d) => uchqun(3700, ranglar(d), 0.45, 80),
    },
    // Mushaklar
    mushak: {
      hold: 3300,
      make: (b) => b.append(qat('tungi'), obj('ketar')),
      open: (d) => {
        const r = dice(97), rang = ranglar(d), q = many(9, (i) => ({ x: 0.12 + r() * 0.76, y: 0.12 + r() * 0.42, d: i * 0.28, c: rang[i % rang.length], p: many(60, () => [r() * TAU, 0.35 + r() * 0.65]) }));
        paint(3900, (g, t, w, h) => {
          for (const f of q) {
            const u = t - f.d;
            if (u < 0 || u > 1.5) continue;
            g.strokeStyle = f.c;
            g.globalAlpha = Math.max(0, 1 - u / 1.5);
            g.lineWidth = 2.4 * (1 - u / 1.7);
            for (const [a, v] of f.p) {
              const at = (k) => [f.x * w + Math.cos(a) * v * w * 0.44 * (1 - Math.exp(-3.4 * k)), f.y * h + Math.sin(a) * v * w * 0.44 * (1 - Math.exp(-3.4 * k)) + 60 * k * k];
              g.beginPath();
              g.moveTo(...at(Math.max(0, u - 0.09)));
              g.lineTo(...at(u));
              g.stroke();
            }
          }
        });
      },
    },
    // Yurak ichidan sahna ko'rinadi: ikki marta uradi va kattalashadi
    yurak: {
      hold: 2900,
      make: (b) => {
        const n = 'http://www.w3.org/2000/svg', H = 'M50 88C20 62 4 44 4 27 4 12 15 3 27 3c10 0 18 6 23 15C55 9 63 3 73 3c12 0 23 9 23 24 0 17-16 35-46 61Z';
        const q = document.createElementNS(n, 'svg'), y = (cls, fill) => {
          const e = document.createElementNS(n, 'path');
          e.setAttribute('d', H);
          e.setAttribute('class', cls);
          e.setAttribute('fill', fill);
          return e;
        };
        q.setAttribute('viewBox', '0 0 100 90');
        q.setAttribute('class', 'by-yurak');
        q.append(y('hoshiya', 'none'));
        b.append(qat('yurakli'), q, obj('ketar'));
      },
      open: (d) => {
        const r = dice(19), rang = ranglar(d), q = many(120, () => [r() * TAU, 0.25 + r(), 0.9 + r() * 0.5, rang[Math.floor(r() * rang.length)], 5 + r() * 11]);
        paint(3400, (g, t, w, h) => { // yurakchalar otiladi
          for (const [a, v, d0, c, z] of q) {
            const u = t - d0;
            if (u < 0) continue;
            const m = v * h * 0.6 * (1 - Math.exp(-2.2 * u));
            g.save();
            g.globalAlpha = Math.max(0, Math.min(1, (3.1 - t) * 1.6));
            g.fillStyle = c;
            g.translate(w / 2 + Math.cos(a) * m * 0.8, h * 0.44 + Math.sin(a) * m + 50 * u * u);
            g.rotate(Math.sin(u * 3 + a) * 0.5);
            g.beginPath();
            g.moveTo(0, z);
            g.bezierCurveTo(-z * 1.7, -z * 0.3, -z * 0.7, -z * 1.3, 0, -z * 0.45);
            g.bezierCurveTo(z * 0.7, -z * 1.3, z * 1.7, -z * 0.3, 0, z);
            g.fill();
            g.restore();
          }
        });
      },
    },
    // Gul barglari qavat-qavat ochiladi
    gulochil: {
      hold: 3100,
      make: (b) => {
        b.append(qat('gulfon'));
        [[12, 1, 0], [10, 0.76, 1], [8, 0.54, 2], [6, 0.36, 3]].forEach(([n, z, k]) => b.append(...many(n, (i) => vars(el('i', 'by-barg'), { '--a': `${(360 / n) * i + k * 17}deg`, '--z': z, '--d': `${(0.15 + (3 - k) * 0.2 + (i % 3) * 0.05).toFixed(2)}s`, '--l': `${k * 9}%` }))));
        b.append(obj('ketar'));
      },
      open: (d) => uchqun(3400, ranglar(d), 0.44, 100),
    },
    // Kelin hariri ko'tariladi
    harir: {
      hold: 3200,
      make: (b) => b.append(el('i', 'by-harir c'), el('i', 'by-harir b'), el('i', 'by-harir a'), el('i', 'by-dur'), obj('ketar')),
      open: (d) => uchqun(3500, ranglar(d), 0.4, 110),
    },
    // Oltin chiziq chiziladi, muqova o'sha yerdan ikkiga ajraladi
    ikki: {
      hold: 2900,
      make: (b) => b.append(el('i', 'by-yarim u'), el('i', 'by-yarim p'), el('i', 'by-chiziq'), obj('aylanar')),
      open: (d) => {
        const r = dice(37), rang = ranglar(d), q = many(170, () => [r(), 0.55 + r() * 0.75, (r() - 0.5) * 2, 0.2 + r(), rang[Math.floor(r() * rang.length)]]);
        paint(3200, (g, t, w, h) => { // chiziqdan sachragan uchqunlar
          for (const [k, d0, s, v, c] of q) {
            const u = t - d0;
            if (u < 0 || u > 1.5) continue;
            g.globalAlpha = 1 - u / 1.5;
            g.fillStyle = c;
            g.beginPath();
            g.arc(k * w + s * 60 * u, h * (0.62 - k * 0.24) + s * v * 170 * u + 120 * u * u, 1 + v * 2.2, 0, TAU);
            g.fill();
          }
        });
      },
    },
    // Xazina sandig'i: silkinadi, ichidan tangalar otiladi
    sandiq: {
      hold: 3300,
      make: (b) => b.append(qat('gor'), el('i', 'by-shula'), obj('sandiq')),
      open: () => {
        const r = dice(83), q = many(190, () => ({ a: -1.57 + (r() - 0.5) * 1.5, v: 0.75 + r() * 0.75, d: 0.55 + r() * 1.1, z: 7 + r() * 11, f: r() * TAU, s: 5 + r() * 8 }));
        paint(3900, (g, t, w, h) => {
          for (const p of q) {
            const u = t - p.d;
            if (u < 0) continue;
            const x = w / 2 + Math.cos(p.a) * p.v * h * 0.95 * u, y = h * 0.44 + Math.sin(p.a) * p.v * h * 0.95 * u + h * 0.85 * u * u;
            if (y > h + 30) continue;
            const c = Math.cos(u * p.s + p.f), k = Math.abs(c);
            g.save();
            g.translate(x, y);
            g.rotate(p.f * 0.4);
            g.fillStyle = '#8d5a10';
            g.beginPath();
            g.ellipse(p.z * 0.14, p.z * 0.1, p.z * Math.max(k, 0.12), p.z, 0, 0, TAU);
            g.fill();
            g.fillStyle = k > 0.8 ? '#ffe795' : k > 0.4 ? '#f6c844' : '#d99a24';
            g.beginPath();
            g.ellipse(0, 0, p.z * Math.max(k, 0.1), p.z, 0, 0, TAU);
            g.fill();
            g.strokeStyle = '#a8701a';
            g.lineWidth = 1.2;
            g.beginPath();
            g.ellipse(0, 0, p.z * Math.max(k, 0.1) * 0.68, p.z * 0.68, 0, 0, TAU);
            g.stroke();
            g.restore();
          }
        });
      },
    },
    // O'q nishonga tegadi, nishon bo'laklarga ajraladi
    nishon: {
      hold: 3100,
      make: (b) => {
        b.append(...many(10, (i) => {
          const a = (i / 10) * TAU, c = a + TAU / 20, p = (x) => `${(50 + Math.cos(x) * 80).toFixed(2)}% ${(50 + Math.sin(x) * 80).toFixed(2)}%`;
          const e = vars(el('i', 'by-tilim'), { '--x': `${(Math.cos(c) * 75).toFixed(1)}vmax`, '--y': `${(Math.sin(c) * 75).toFixed(1)}vmax`, '--r': `${i % 2 ? 50 : -50}deg` });
          e.style.clipPath = `polygon(50% 50%,${p(a - 0.012)},${p(a + TAU / 10 + 0.012)})`;
          return e;
        }), obj('qalqon'));
        b.insertAdjacentHTML('beforeend', '<svg class="by-oq" viewBox="0 0 60 300" aria-hidden="true"><path d="M27 40h6v225h-6z" fill="#8a5a2b"/><path d="M30 0 46 46H14z" fill="#e9c46a"/><path d="M30 215 8 240v52l22-22 22 22v-52z" fill="#c2402a"/><path d="M28 225h4v50h-4z" fill="#f7e6c8"/></svg>');
      },
      open: (d) => confetti(3500, ranglar(d), 0.5, 0.44, 130, 0.75),
    },
    // Kema suzib ketadi, to'lqin ko'tarilib muqovani yuvib ketadi
    dengiz: {
      hold: 3500,
      make: (b) => b.append(qat('havo'), el('i', 'by-quyosh'), vars(el('i', 'by-tolqin'), { '--i': 0 }), obj('kemasi'), ...[1, 2, 3].map((i) => vars(el('i', 'by-tolqin'), { '--i': i }))),
      open: (d) => uchqun(3700, ranglar(d), 0.6, 60),
    },
    // Varrak aylanib, osmon pardasini ortidan tortib ketadi
    varrak: {
      hold: 3300,
      make: (b) => {
        const k = el('span', 'by-varrak');
        k.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0C78 90 22 190 48 280S92 350 80 400" fill="none" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>');
        k.append(obj('qogoz'));
        b.append(qat('osmoncha'), ...many(5, (i) => vars(el('i', 'by-bulut'), { '--x': `${[-16, 58, 12, 66, -10][i]}%`, '--y': `${[6, 19, 66, 52, 38][i]}%`, '--z': `${[52, 46, 40, 50, 36][i]}%`, '--t': `${-i * 1.3}s` })), k);
      },
      open: (d) => confetti(3700, ranglar(d), 0.5, 0.2, 90, 1.5),
    },
    // Ot chopib o'tadi, qaytib kelganda chang muqovani supurib ketadi
    chopar: {
      hold: 3500,
      make: (b) => b.append(qat('dasht'), el('i', 'by-yer'), obj('ot')),
      open: () => {
        const r = dice(43), q = many(120, () => [r(), r(), 12 + r() * 30, r()]);
        paint(4000, (g, t, w, h) => {
          for (const [k, y, s, f] of q) {
            const u = t - 1.15 - k * 0.85;
            if (u < 0 || u > 1.3) continue;
            g.globalAlpha = (1 - u / 1.3) * 0.62;
            g.fillStyle = f > 0.5 ? '#f3d3a0' : '#e2b478';
            g.beginPath();
            g.arc(k * w * 1.1 - 30, h * (0.86 - y * y * 0.6 - u * 0.05), s * (0.6 + u * 2), 0, TAU);
            g.fill();
          }
        });
      },
    },
    // Zar chopon: belbog' yechiladi, etaklari ikki yonga ochiladi
    chopon: {
      hold: 3300,
      make: (b) => b.append(el('i', 'by-etak a'), el('i', 'by-etak b'), el('i', 'by-belbog a'), el('i', 'by-belbog b'), el('i', 'by-tugun'), obj('doppi')),
      open: (d) => uchqun(3700, ranglar(d), 0.44, 110),
    },
    // Tungi nurlar shousi: chiroqlar miltillab, shahar birdan yorishadi
    nurshou: {
      hold: 3500,
      make: (b) => b.append(qat('zimiston'), ...many(7, (i) => vars(el('i', 'by-dasta'), { '--a': `${(i - 3) * 15}deg`, '--c': `var(--k${[3, 1, 4][i % 3]})`, '--t': `${-i * 0.9}s`, '--d': `${(0.2 + Math.abs(i - 3) * 0.18).toFixed(2)}s` })), el('i', 'by-ip'), obj('fonus')),
      open: (d) => uchqun(3700, ranglar(d), 0.5, 170),
    },
    // Qozon qopqog'i uchib ketadi, bug' ko'tariladi
    qozon: {
      hold: 3400,
      make: (b) => {
        const q = el('span', 'by-qozon');
        q.append(obj('osh'), el('i', 'by-qopqoq'));
        b.append(qat('dasturxon'), ...many(3, (i) => vars(el('i', 'by-bug'), { '--x': `${34 + i * 16}%`, '--t': `${-i * 1.1}s` })), q);
      },
      open: () => {
        const r = dice(97), q = many(130, () => [r() - 0.5, r() * 1.2, 26 + r() * 60, r()]);
        paint(4000, (g, t, w, h) => { // bug' butun ekranni to'ldirib, tarqaladi
          for (const [x, d, s, f] of q) {
            const u = (t - 0.35 - d) / 2.1;
            if (u < 0 || u > 1) continue;
            const X = w / 2 + x * w * (0.5 + u * 1.5), Y = h * 0.42 - (f - 0.32) * h * 1.3 * u, R = s * (0.5 + u * 2.2);
            const c = g.createRadialGradient(X, Y, 0, X, Y, R);
            c.addColorStop(0, `rgba(255,252,244,${0.6 * (1 - u) * Math.min(1, u * 6)})`);
            c.addColorStop(1, 'rgba(255,252,244,0)');
            g.fillStyle = c;
            g.fillRect(X - R, Y - R, R * 2, R * 2);
          }
        });
      },
    },
    // Shaxmat taxtasi: oq xonalar yuqoriga, qoralari pastga ketadi
    shaxmat: {
      hold: 3300,
      make: (b) => {
        b.append(...many(54, (i) => {
          const x = i % 6, y = Math.floor(i / 6), oq = (x + y) % 2;
          return vars(el('i', `by-xona ${oq ? 'oq' : ''}`), { left: `${(x * 100) / 6}%`, top: `${(y * 100) / 9}%`, '--d': `${(0.7 + (oq ? y : 8 - y) * 0.07 + x * 0.04).toFixed(2)}s`, '--y': oq ? '-125svh' : '125svh' });
        }), el('i', 'by-shoxnur'), obj('shox'));
      },
      open: (d) => uchqun(3600, ranglar(d), 0.44, 90),
    },
    // Panja izi muqovani yirtadi
    panja: {
      hold: 3200,
      make: (b) => {
        const cut = [-30, 34, 56, 78, 140]; // yirtiqlarning chapdagi balandligi (%)
        b.append(...many(4, (i) => {
          const e = vars(el('i', 'by-parcha'), { '--x': `${[-60, -14, 16, 70][i]}%`, '--y': `${[-95, -60, 62, 95][i]}%`, '--r': `${[-16, -9, 10, 15][i]}deg` });
          e.style.clipPath = `polygon(0 ${cut[i]}%,100% ${cut[i] - 30}%,100% ${cut[i + 1] - 29.8}%,0 ${cut[i + 1] + 0.2}%)`;
          return e;
        }), ...[34, 56, 78].map((y, i) => vars(el('i', 'by-tirnoq'), { '--y': `${y}%`, '--d': `${(0.42 + i * 0.07).toFixed(2)}s` })), obj('yolbars'));
      },
      open: (d) => confetti(3500, ranglar(d), 0.5, 0.45, 130, 1.0),
    },
    // Mashina faralari yonadi, nuri ekranni to'ldiradi
    fara: {
      hold: 3400,
      make: (b) => {
        const m = el('span', 'by-avto');
        m.append(obj('mashina'), el('i', 'by-fara a'), el('i', 'by-fara b'));
        b.append(qat('garaj'), m, el('i', 'by-oqnur'));
      },
      open: (d) => uchqun(3700, ranglar(d), 0.5, 80),
    },
    // Fil xartumidan suv sepadi, muqova oqib tushadi
    suvsep: {
      hold: 3600,
      make: (b) => {
        const r = dice(59);
        b.append(...many(13, (i) => vars(el('i', 'by-oqim'), { left: `${(i * 100) / 13}%`, '--h': `${(r() * 9).toFixed(1)}svh`, '--d': `${(1.35 + r() * 0.55).toFixed(2)}s`, '--p': `${(i * 100) / 12}%` })), obj('fil'));
      },
      open: () => {
        const r = dice(67), q = many(420, () => [r() * 1.5, -2.35 + r() * 1.75, 0.45 + r() * 0.85, 2 + r() * 8]);
        paint(3900, (g, t, w, h) => {
          for (const [d, a, v, z] of q) {
            const u = t - 0.3 - d;
            if (u < 0 || u > 1.6) continue;
            const m = Math.min(1, u * 6), x = w * 0.66 + Math.cos(a) * v * h * 0.75 * u, y = h * 0.33 + Math.sin(a) * v * h * 0.75 * u + h * 0.72 * u * u;
            g.globalAlpha = m * 0.9;
            const c = g.createRadialGradient(x - z * 0.3, y - z * 0.3, 0, x, y, z);
            c.addColorStop(0, '#fff');
            c.addColorStop(0.5, '#a9e2f7');
            c.addColorStop(1, 'rgba(70,160,215,.75)');
            g.fillStyle = c;
            g.beginPath();
            g.arc(x, y, z, 0, TAU);
            g.fill();
          }
        });
      },
    },
    // Gahvora: atlas yopinchiq etagidan yig'ilib, yuqoriga ko'tariladi
    yopinchiq: {
      hold: 3200,
      make: (b) => b.append(el('i', 'by-atlas'), obj('gahvora')),
      open: (d) => uchqun(3500, ranglar(d), 0.5, 90),
    },
    // Osilib turgan novdalar birin-ketin yuqoriga tortiladi
    barglar: {
      hold: 3200,
      make: (b) => {
        const r = dice(101);
        b.append(qat('savanna'), ...many(9, (i) => vars(el('i', 'by-novda'), { '--x': `${i * 12.5}%`, '--h': `${46 + Math.abs(i - 4) * 11 + r() * 8}%`, '--t': `${(-r() * 4).toFixed(1)}s`, '--d': `${(0.35 + Math.abs(i - 4) * 0.13).toFixed(2)}s`, '--rng': ['#7fae5c', '#9cc46f', '#6a9c56'][i % 3] })), obj('boyinli'));
      },
      open: (d) => {
        const r = dice(103), q = many(90, () => [r(), r() * 1.4, 0.35 + r() * 0.4, 7 + r() * 9, r() * TAU, ['#7fae5c', '#b6d587', ranglar(d)[0]][Math.floor(r() * 3)]]);
        paint(3600, (g, t, w, h) => { // uzilgan barglar tushadi
          for (const [x, d0, v, z, f, c] of q) {
            const u = t - 0.3 - d0;
            if (u < 0) continue;
            g.save();
            g.globalAlpha = Math.max(0, Math.min(1, (3.3 - t) * 2));
            g.fillStyle = c;
            g.translate(x * w + Math.sin(u * 3 + f) * 22, u * v * h);
            g.rotate(f + Math.sin(u * 3 + f));
            SHAKL.barg(g, z);
            g.restore();
          }
        });
      },
    },
    // Kitcha sho'ng'iydi, suvda halqalar tarqaladi
    suvhalqa: {
      hold: 3400,
      make: (b) => b.append(qat('hovuz'), ...many(4, (i) => vars(el('i', 'by-aylana'), { '--i': i })), obj('kitcha')),
      open: () => {
        const r = dice(107), q = many(150, () => [-1.57 + (r() - 0.5) * 2.2, 0.35 + r() * 0.75, 2 + r() * 7]);
        paint(3400, (g, t, w, h) => {
          const u = t - 0.95;
          if (u < 0 || u > 1.6) return;
          g.fillStyle = 'rgba(255,255,255,.88)';
          for (const [a, v, z] of q) {
            g.beginPath();
            g.arc(w / 2 + Math.cos(a) * v * h * 0.8 * u, h * 0.47 + Math.sin(a) * v * h * 0.8 * u + h * 0.7 * u * u, z, 0, TAU);
            g.fill();
          }
        });
      },
    },
    // Asalari uyasi: kataklar markazdan boshlab ochiladi
    uya: {
      hold: 3300,
      make: (b) => {
        b.append(...many(84, (i) => {
          const y = Math.floor(i / 6), x = (i % 6) + (y % 2 ? 0.5 : 0) - 0.25, far = Math.hypot(x - 2.5, (y - 5.4) * 0.8);
          return vars(el('i', 'by-katak'), { left: `${x * 20 - 6}%`, top: `${(y * 8.6 - 6).toFixed(1)}%`, '--d': `${(0.55 + far * 0.16).toFixed(2)}s`, '--l': `${((i * 7) % 5) * 5}%` });
        }), obj('ari'));
      },
      open: (d) => uchqun(3600, ranglar(d), 0.44, 90),
    },
    // Beshik o'yinchog'i aylanadi, parda tilimlari burilib ochiladi
    jalyuzi: {
      hold: 3300,
      make: (b) => b.append(...many(8, (i) => vars(el('i', 'by-tilma'), { left: `${i * 12.5}%`, '--d': `${(0.7 + Math.abs(i - 3.5) * 0.1).toFixed(2)}s`, '--p': `${(i * 100) / 7}%` })), obj('mobil')),
      open: (d) => uchqun(3600, ranglar(d), 0.4, 120),
    },
    // Uyqudagi ko'z pirpirab ochiladi
    kozcha: {
      hold: 3400,
      make: (b) => b.append(qat('tungi'), el('i', 'by-qovoq t'), el('i', 'by-qovoq p'), obj('boyqush')),
      open: (d) => uchqun(3600, ranglar(d), 0.44, 100),
    },
    // Bambuklar biri yuqoriga, biri pastga suriladi
    bambuk: {
      hold: 3200,
      make: (b) => b.append(...many(9, (i) => vars(el('i', 'by-bambuk'), { left: `${i * 11.2 - 0.6}%`, '--y': i % 2 ? '-120svh' : '120svh', '--d': `${(0.55 + Math.abs(i - 4) * 0.12).toFixed(2)}s`, '--o': `${(i * 53) % 140}px`, '--l': `${(i * 37) % 22}%` })), el('i', 'by-panjanur'), obj('panda')),
      open: (d) => confetti(3500, ranglar(d), 0.5, 0.45, 90, 0.8),
    },
    // Kamalak yo'l-yo'l chiziladi va ortidan osmonni ochadi
    kamalak: {
      hold: 3400,
      make: (b) => b.append(qat('pagafon'), ...many(6, (i) => vars(el('i', 'by-yoy'), { '--i': i, '--c': ['#ff9aa8', '#ffc58f', '#ffe89a', '#a9e0b0', '#9fcdf7', '#c9aef2'][i] })), obj('kamon')),
      open: (d) => uchqun(3700, ranglar(d), 0.5, 110),
    },
    // Mushukcha ipni tortadi: to'qilgan mato qatorma-qator so'kiladi
    ip: {
      hold: 3700,
      make: (b) => {
        const N = 14;
        b.append(...many(N, (i) => vars(el('i', 'by-qator'), { top: `${(i * 100) / N}%`, '--d': `${(0.5 + (N - 1 - i) * 0.13).toFixed(2)}s`, '--c': `var(--k${[1, 1, 3, 1, 1, 4][i % 6]})`, '--r': i % 2 ? '100%' : '0%', '--l': i % 2 ? '0%' : '100%' })), obj('mushuk'), el('i', 'by-kalava'));
      },
      open: (d) => confetti(3900, ranglar(d), 0.5, 0.5, 70, 1.7),
    },
    // Tugmachalar birin-ketin yechiladi, yumshoq ko'rpacha ochiladi
    tugma: {
      hold: 3300,
      make: (b) => b.append(el('i', 'by-kiyim a'), el('i', 'by-kiyim b'), ...[14, 32, 50, 68, 86].map((y, i) => vars(el('i', 'by-tugmacha'), { top: `${y}%`, '--d': `${(0.1 + i * 0.16).toFixed(2)}s`, '--x': `${i % 2 ? 42 : -42}vw` })), obj('pinetka')),
      open: (d) => uchqun(3600, ranglar(d), 0.46, 80),
    },
    // Poyezd pardani ortidan tortib ketadi
    poyezd: {
      hold: 3400,
      make: (b) => b.append(qat('vagon'), el('i', 'by-rels'), obj('parovoz')),
      open: () => {
        const r = dice(109), q = many(60, () => [r() * 1.9, r(), 9 + r() * 20]);
        paint(3600, (g, t, w, h) => { // tutun halqalari
          for (const [d0, f, s] of q) {
            const u = t - d0;
            if (u < 0 || u > 1.5) continue;
            const x = w * 0.72 + Math.max(0, d0 - 0.75) ** 2 * w * 0.9;
            g.globalAlpha = (1 - u / 1.5) * 0.8;
            g.fillStyle = '#fff';
            g.beginPath();
            g.arc(x - u * 50 * f, h * 0.4 - u * h * 0.2 * (0.5 + f), s * (0.5 + u * 1.3), 0, TAU);
            g.fill();
          }
        });
      },
    },
    // Pingvin qorda sirpanib o'tadi, qor to'zoni muqovani surib ketadi
    sirpan: {
      hold: 3400,
      make: (b) => {
        const r = dice(113);
        b.append(qat('muzlik'), ...many(26, () => vars(el('i', 'by-parqu'), { left: `${r() * 98}%`, '--z': `${4 + r() * 8}px`, '--t': `${(-r() * 9).toFixed(1)}s`, '--v': `${(5 + r() * 5).toFixed(1)}s` })), el('i', 'by-uyum'), obj('pingvin'));
      },
      open: () => {
        const r = dice(127), q = many(260, () => [r(), (r() - 0.5) * 0.24, 3 + r() * 13, -0.3 - r() * 0.9, r() - 0.6]);
        paint(3700, (g, t, w, h) => {
          g.fillStyle = '#fff';
          for (const [k, o, s, vy, vx] of q) {
            const u = t - 1.0 - k * 0.8;
            if (u < 0 || u > 1.5) continue;
            g.globalAlpha = 1 - u / 1.5;
            g.beginPath();
            g.arc(k * w + vx * w * 0.5 * u, h * (0.3 + k * 0.42 + o) + vy * h * 0.35 * u + h * 0.35 * u * u, s * (1 + u * 0.5), 0, TAU);
            g.fill();
          }
        });
      },
    },
    // Yunikorn: kamalak nurlari buralib ochiladi
    spiral: {
      hold: 3300,
      make: (b) => b.append(el('i', 'by-uspiral'), el('i', 'by-unur'), obj('uyuni')),
      open: (d) => uchqun(3600, ranglar(d), 0.44, 140),
    },
    // Robot: tishli g'ildiraklar aylanib, temir eshik ikkiga suriladi
    tishli: {
      hold: 3400,
      make: (b) => b.append(el('i', 'by-utemir a'), el('i', 'by-utemir b'), ...[[14, 12, 34, 1], [86, 24, 44, -1], [8, 72, 46, 1], [82, 74, 32, -1]].map(([x, y, z, s]) => vars(el('i', 'by-utish'), { left: `${x}%`, top: `${y}%`, '--uz': `${z}vmin`, '--us': `${s * 360}deg`, '--ux': `${x < 50 ? -70 : 70}vw` })), obj('ubot')),
      open: (d) => uchqun(3500, ranglar(d), 0.5, 90),
    },
    // Sehrgar: kartalar birin-ketin ag'darilib uchib ketadi
    karta: {
      hold: 3400,
      make: (b) => {
        const r = dice(131);
        b.append(...many(30, (i) => {
          const x = i % 5, y = Math.floor(i / 5);
          return vars(el('i', 'by-ukarta'), { left: `${x * 20 - 0.4}%`, top: `${y * 16.8 - 0.4}%`, '--d': `${(0.7 + Math.hypot(x - 2, y - 2.6) * 0.13).toFixed(2)}s`, '--ux': `${((x - 2) * 34 + (r() - 0.5) * 50).toFixed(0)}vw`, '--uy': `${(-40 - r() * 70).toFixed(0)}svh` });
        }), el('i', 'by-uyorug'), obj('ushlyapa'));
      },
      open: (d) => confetti(3700, ranglar(d), 0.5, 0.4, 130, 0.5),
    },
    // Konstruktor: devor g'ishtma-g'isht qulaydi
    gisht: {
      hold: 3300,
      make: (b) => {
        const r = dice(137), q = [];
        for (let y = 0; y < 10; y++) for (let x = 0; x < 4; x++) q.push(vars(el('i', 'by-ugisht'), { left: `${x * 28 - (y % 2 ? 14 : 0)}%`, top: `${y * 10}%`, '--uc': `var(--k${1 + ((x + (y % 2) * 2 + (y >> 1)) % 4)})`, '--d': `${(0.65 + (9 - y) * 0.085 + r() * 0.16).toFixed(2)}s`, '--ur': `${((r() - 0.5) * 150).toFixed(0)}deg`, '--ux': `${((r() - 0.5) * 40).toFixed(0)}vw` }));
        b.append(...q, obj('uqasr'));
      },
      open: (d) => confetti(3600, ranglar(d), 0.5, 0.5, 90, 1),
    },
    // Muzqaymoq erib, pastga oqib tushadi
    erish: {
      hold: 3500,
      make: (b) => {
        const r = dice(139);
        b.append(...many(11, (i) => vars(el('i', 'by-ueri'), { left: `${i * 9.6 - 3}%`, '--d': `${(0.65 + r() * 0.45).toFixed(2)}s`, '--ut': `${(1.35 + r() * 0.5).toFixed(2)}s` })), ...many(9, (i) => vars(el('i', 'by-uglazur'), { left: `${i * 11.6 - 2}%`, height: `${(9 + r() * 17).toFixed(1)}%`, '--d': `${(0.25 + r() * 0.4).toFixed(2)}s` })), obj('umuz'));
      },
      open: (d) => confetti(3600, ranglar(d), 0.5, 0.35, 90, 0.9),
    },
    // Pitsa: sakkiz bo'lakka ajraladi
    tilim: {
      hold: 3200,
      make: (b) => b.append(...many(8, (i) => {
        const p = (k) => `calc(50% + ${(Math.cos(k * TAU / 8) * 130).toFixed(1)}vmax) calc(44% + ${(Math.sin(k * TAU / 8) * 130).toFixed(1)}vmax)`, m = (i + 0.5) * TAU / 8;
        return vars(el('i', 'by-utilim'), { 'clip-path': `polygon(50% 44%, ${p(i)}, ${p(i + 0.5)}, ${p(i + 1)})`, '--ux': Math.cos(m).toFixed(3), '--uy': Math.sin(m).toFixed(3), '--d': `${(0.35 + ((i * 3) % 8) * 0.06).toFixed(2)}s` });
      })),
      open: (d) => uchqun(3400, ranglar(d), 0.44, 80),
    },
    // Gitara: ekvalayzer ustunlari musiqaga sakrab, yig'ilib ketadi
    ekvalayzer: {
      hold: 3500,
      make: (b) => b.append(...many(18, (i) => vars(el('i', `by-uekv ${i < 9 ? 't' : 'p'}`), { left: `${(i % 9) * 11.15}%`, '--d': `${(((i % 9) * 5) % 9) * 0.05}s`, '--us': `${0.55 + (((i % 9) * 7) % 5) * 0.09}` })), obj('ugit')),
      open: (d) => uchqun(3600, ranglar(d), 0.44, 110),
    },
    // Fotoaparat: chaqnaydi va diafragma ochiladi
    diafragma: {
      hold: 3300,
      make: (b) => b.append(el('i', 'by-udiaf'), el('i', 'by-uobyektiv'), obj('ufoto'), el('i', 'by-uchaqnoq')),
      open: (d) => uchqun(3500, ranglar(d), 0.44, 80),
    },
    // O'yinchi: ekran piksel-piksel yo'qoladi
    piksellar: {
      hold: 3300,
      make: (b) => {
        const r = dice(149);
        b.append(...many(112, (i) => vars(el('i', 'by-upix'), { left: `${(i % 8) * 12.5}%`, top: `${Math.floor(i / 8) * 7.15}%`, '--d': `${(0.7 + r() * 1.1).toFixed(2)}s`, '--l': `${Math.floor(r() * 5) * 8}%` })), obj('ujoy'));
      },
      open: (d) => uchqun(3500, ranglar(d), 0.44, 100),
    },
    // Marvarid shodalari ikki tomonga suriladi
    marvarid: {
      hold: 3500,
      make: (b) => b.append(qat('atlasli'), ...many(15, (i) => vars(el('i', 'by-ushoda'), { left: `${i * 7.1}%`, '--uz': `${[15, 21, 12][i % 3]}px`, '--t': `${(-i * 0.7).toFixed(1)}s`, '--d': `${(0.5 + (7 - Math.abs(i - 7)) * -0.03 + 0.2).toFixed(2)}s`, '--ux': `${(i < 7 ? -1 : 1) * 110}vw`, '--ur': `${(i < 7 ? 1 : -1) * 16}deg` })), obj('uguldasta')),
      open: (d) => uchqun(3700, ranglar(d), 0.44, 120),
    },
    // Basketbol: to'p oynani sindiradi
    shisha: {
      hold: 3300,
      make: (b) => {
        const r = dice(151), N = 12, a = many(N, (i) => (i + r() * 0.55) * TAU / N), R1 = many(N, () => 15 + r() * 13);
        const p = (i, R) => `calc(50% + ${(Math.cos(a[i % N]) * R).toFixed(1)}vmax) calc(44% + ${(Math.sin(a[i % N]) * R).toFixed(1)}vmax)`;
        const s = (poly, i, k) => { const m = a[i] + 0.25; return vars(el('i', 'by-usiniq'), { 'clip-path': `polygon(${poly})`, 'transform-origin': `calc(50% + ${(Math.cos(m) * k).toFixed(0)}vmax) calc(44% + ${(Math.sin(m) * k).toFixed(0)}vmax)`, '--ux': `${(Math.cos(m) * (25 + r() * 35)).toFixed(0)}vw`, '--uy': `${(Math.sin(m) * 25 + 70 + r() * 40).toFixed(0)}svh`, '--ur': `${((r() - 0.5) * 220).toFixed(0)}deg`, '--d': `${(0.98 + k * 0.008 + r() * 0.12).toFixed(2)}s` }); };
        b.append(...many(N, (i) => s(`50% 44%, ${p(i, R1[i])}, ${p(i + 1, R1[(i + 1) % N])}`, i, 12)), ...many(N, (i) => s(`${p(i, R1[i])}, ${p(i, 170)}, ${p(i + 1, 170)}, ${p(i + 1, R1[(i + 1) % N])}`, i, 40)), el('i', 'by-ubutun'), obj('utop'));
      },
      open: () => {
        const r = dice(157), q = many(170, () => [r() * TAU, 0.2 + r(), 2 + r() * 6, r() * 9]);
        paint(3300, (g, t, w, h) => { // mayda siniqlar
          const u = t - 0.96;
          if (u < 0 || u > 1.6) return;
          g.fillStyle = 'rgba(255,255,255,.85)';
          for (const [a, v, z, f] of q) {
            g.save();
            g.translate(w / 2 + Math.cos(a) * v * h * 0.5 * u, h * 0.44 + Math.sin(a) * v * h * 0.5 * u + h * 0.55 * u * u);
            g.rotate(f + u * 6);
            g.beginPath();
            g.moveTo(0, -z);
            g.lineTo(z * 0.8, z * 0.6);
            g.lineTo(-z * 0.6, z * 0.4);
            g.fill();
            g.restore();
          }
        });
      },
    },
    // Sayohat: jomadon zanjiri (molniya) ochiladi
    zanjir: {
      hold: 3500,
      make: (b) => b.append(el('i', 'by-ucharm a'), el('i', 'by-ucharm b'), el('i', 'by-usurgi'), obj('ujomadon')),
      open: (d) => uchqun(3700, ranglar(d), 0.5, 80),
    },
    // Oltin soat: mil aylanib, sahifani ochib chiqadi
    soatmil: {
      hold: 3400,
      make: (b) => b.append(el('i', 'by-vkunlik'), el('i', 'by-vmil'), obj('vsoat')),
      open: (d) => uchqun(3600, ranglar(d), 0.52, 110),
    },
    // Samovar bug'i hammayoqni qoplaydi va tarqaydi
    bug: {
      hold: 3500,
      make: (b) => b.append(qat('vadras'), el('i', 'by-vtuman'), obj('vsamovar')),
      open: () => {
        const r = dice(163), q = many(46, () => [r() * 1.5, r() - 0.5, 0.5 + r(), r() * TAU]);
        paint(3700, (g, t, w, h) => {
          for (const [d0, x, s, f] of q) {
            const u = (t - d0) / 2;
            if (u < 0 || u > 1) continue;
            const R = h * (0.05 + 0.2 * u) * s, X = w * (0.5 + x * (0.2 + 1.5 * u)) + Math.sin(u * 4 + f) * 16, Y = h * (0.36 - u * 0.4 + x * x * 0.8), c = g.createRadialGradient(X, Y, 0, X, Y, R), a = Math.sin(Math.PI * Math.min(1, u * 1.1)) * 0.6;
            c.addColorStop(0, `rgba(255,255,255,${Math.max(0, a).toFixed(3)})`);
            c.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = c;
            g.fillRect(X - R, Y - R, 2 * R, 2 * R);
          }
        });
      },
    },
    // Dutor torlari titraydi, naqshli taxta ikkiga ajraladi
    tor: {
      hold: 3400,
      make: (b) => b.append(el('i', 'by-vtaxta t'), el('i', 'by-vtaxta p'), ...many(9, (i) => vars(el('i', 'by-vtor'), { left: `${10 + i * 10}%`, '--d': `${(0.1 + i * 0.09).toFixed(2)}s`, '--uz': `${1.5 + (i % 3)}px` })), obj('vdutor')),
      open: (d) => uchqun(3500, ranglar(d), 0.52, 90),
    },
    // Chinor: daraxt halqalari o'rtadan boshlab ochiladi
    halqa: {
      hold: 3400,
      make: (b) => b.append(...many(10, (i) => vars(el('i', 'by-vhalqa'), { '--va': `${i ? i * 6.6 : -1}vmax`, '--vb': `${i > 8 ? 200 : (i + 1) * 6.6 + 0.1}vmax`, '--d': `${(0.7 + i * 0.11).toFixed(2)}s` })), el('i', 'by-vyorug'), obj('vchinor')),
      open: (d) => {
        const r = dice(167), q = many(80, () => [r(), r() * 1.3, 0.3 + r() * 0.4, 8 + r() * 10, r() * TAU, ranglar(d)[Math.floor(r() * ranglar(d).length)]]);
        paint(3700, (g, t, w, h) => { // xazon
          for (const [x, d0, v, z, f, c] of q) {
            const u = t - 0.4 - d0;
            if (u < 0) continue;
            g.save();
            g.globalAlpha = Math.max(0, Math.min(1, (3.4 - t) * 2));
            g.fillStyle = c;
            g.translate(x * w + Math.sin(u * 3 + f) * 26, u * v * h);
            g.rotate(f + Math.sin(u * 3 + f));
            SHAKL.barg(g, z);
            g.restore();
          }
        });
      },
    },
    // Qadimiy o'rama qog'oz yuqoriga o'raladi
    orama: {
      hold: 3400,
      make: (b) => b.append(el('i', 'by-vqogoz'), el('i', 'by-vgola t'), el('i', 'by-vgola p'), obj('vqalam')),
      open: (d) => uchqun(3600, ranglar(d), 0.5, 80),
    },
    // Plastinka aylanib, dumalab ketadi
    plastinka: {
      hold: 3400,
      make: (b) => b.append(qat('vretro'), el('i', 'by-vplastinka'), obj('vgrammofon')),
      open: (d) => uchqun(3600, ranglar(d), 0.52, 90),
    },
    // Xumo qanotlarini yozadi
    qanot: {
      hold: 3500,
      make: (b) => b.append(...many(30, (i) => {
        const uzun = i < 20, k = uzun ? 9 - Math.floor(i / 2) : 9 - 2 * Math.floor((i - 20) / 2), s = i % 2 ? 1 : -1; // orqada uzun, oldida kalta patlar
        return vars(el('i', 'by-vpat'), { '--va': `${s * (3 + k * 10)}deg`, '--vb': `${s * 118}deg`, '--d': `${(0.75 + (9 - k) * 0.03).toFixed(2)}s`, '--l': `${(k % 3) * 9}%`, height: uzun ? '150svh' : '76svh', 'z-index': uzun ? 1 : 2 });
      }), el('i', 'by-vyorug'), obj('vxumo')),
      open: (d) => uchqun(3700, ranglar(d), 0.52, 150),
    },
    // So'zana gullari aylanib yig'iladi
    suzani: {
      hold: 3400,
      make: (b) => b.append(...many(18, (i) => vars(el('i', 'by-vsuzana'), { left: `${(i % 3) * 33.3}%`, top: `${Math.floor(i / 3) * 16.6}%`, '--d': `${(0.65 + Math.hypot((i % 3) - 1, Math.floor(i / 3) - 2.7) * 0.17).toFixed(2)}s`, '--vr': `${i % 2 ? 200 : -200}deg` })), el('i', 'by-vyorug'), obj('vanor')),
      open: (d) => confetti(3600, ranglar(d), 0.5, 0.52, 80, 0.8),
    },
    // Tog' tizmalari birin-ketin pastga tushib, tong ochiladi
    tog: {
      hold: 3500,
      make: (b) => b.append(qat('vosmon'), ...many(5, (i) => {
        const r = dice(173 + i), n = 7, y = 34 + i * 12, p = many(n + 1, (j) => `${((j * 100) / n).toFixed(1)}% ${(y - (j % 2 ? 13 - i : 2) - r() * 5).toFixed(1)}%`);
        return vars(el('i', 'by-vtog'), { 'clip-path': `polygon(0 101%, ${p.join(', ')}, 100% 101%)`, '--l': `${i * 22}%`, '--d': `${(0.6 + (4 - i) * 0.16).toFixed(2)}s` });
      }), obj('vkompas')),
      open: (d) => uchqun(3600, ranglar(d), 0.52, 70),
    },
    // Ipak tasmalar har tomonga sirg'alib tushadi
    ipak: {
      hold: 3500,
      make: (b) => b.append(...many(14, (i) => vars(el('i', 'by-vipak'), { top: `${i * 10.6 - 24}%`, '--vx': `${i % 2 ? 125 : -125}%`, '--d': `${(0.7 + ((i * 5) % 14) * 0.07).toFixed(2)}s`, '--l': `${(i % 3) * 14}%` })), el('i', 'by-vyorug'), obj('vatir')),
      open: (d) => uchqun(3700, ranglar(d), 0.52, 110),
    },
    // Tantanali lenta qirqiladi, baxmal parda ochiladi
    lenta: {
      hold: 3400,
      make: (b) => b.append(el('i', 'by-vbaxmal a'), el('i', 'by-vbaxmal b'), el('i', 'by-vlenta a'), el('i', 'by-vlenta b'), obj('vkubok')),
      open: (d) => confetti(3600, ranglar(d), 0.5, 0.5, 150, 0.5),
    },
    // Garaj eshigi ko'tariladi
    garaj: {
      hold: 3400,
      make: (b) => b.append(el('i', 'by-veshik'), obj('vavto')),
      open: (d) => uchqun(3500, ranglar(d), 0.55, 70),
    },
  };

  for (const [id, t] of Object.entries(THEMES)) {
    if (!t.och) continue;
    const [m, arg] = t.och.split(':'), o = MECH[m];
    let d0;
    Sehr.och[id] = {
      hold: o.hold,
      make: (b, d) => {
        d0 = d;
        b.classList.add('by', `by-m-${m}`);
        o.make(b, d, arg);
        son(b, d);
      },
      open: () => o.open(d0, arg),
    };
  }
})();
