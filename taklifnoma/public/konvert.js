// Manzarali konvertlarning o'nta ochilishi va beshta bog'ichi (sohil.js ishlatadi). Har bo'lak - muqova rasmining qirqilgan qismi.
(function () {
  'use strict';
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const an = (e, frames, dur, delay = 0, easing = 'cubic-bezier(.55,.05,.25,1)') => e.animate(frames, { duration: dur, delay, easing, fill: 'both' });
  const poly = (...p) => `polygon(${p.join(',')})`;
  const V = 47; // qopqoq uchi (foizda)

  // Oldi - rasm, orqasi - qog'oz; 90 gradusdan oshganda orqasi ko'rinadi
  function bolak(host, clip, origin = '50% 50%') {
    const o = el('span', 'kb'), b = el('span', 'kb-ich'), old = el('i', 'kb-old'), orqa = el('i', 'kb-orqa');
    old.style.clipPath = orqa.style.clipPath = clip;
    b.style.transformOrigin = origin;
    b.append(orqa, old);
    o.append(b);
    host.append(o);
    return b;
  }
  const yoqol = (e, delay, dur = 700) => an(e, [{ opacity: 1 }, { opacity: 0 }], dur, delay, 'linear');
  const Z = '0 0,100% 0,100% 100%,0 100%';

  const OCH = {
    // Yumaloq qopqoq tepaga ochiladi, tanasi pastga tushadi
    dumaloq(h) {
      const ell = Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return `${(50 + 50 * Math.cos(t)).toFixed(2)}% ${(18 + (V - 18) * Math.sin(t)).toFixed(2)}%`; });
      const ich = el('i', 'kb-qogoz');
      h.append(ich);
      const tana = bolak(h, poly(...ell.map((x) => x), '0 100%', '100% 100%'));
      const q = bolak(h, poly('0 0', '100% 0', ...ell), '50% 0');
      return () => {
        an(q, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(172deg)' }], 1500, 850);
        yoqol(ich, 1500);
        an(tana, [{ transform: 'none' }, { transform: 'translateY(104%)' }], 1300, 1900);
        yoqol(q.parentElement, 2300, 400);
      };
    },
    // Uchga buklangan xat
    xat(h) {
      const t = bolak(h, poly('0 0', '100% 0', '100% 34%', '0 34%'), '50% 0'), p = bolak(h, poly('0 66%', '100% 66%', '100% 100%', '0 100%'), '50% 100%');
      const o = bolak(h, poly('0 34%', '100% 34%', '100% 66%', '0 66%'), '50% 34%');
      h.append(t.parentElement, p.parentElement);
      return () => {
        an(o, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(150deg)' }], 1050, 850);
        yoqol(o.parentElement, 1650, 300);
        an(t, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(125deg)' }], 1150, 1500);
        an(p, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(-125deg)' }], 1150, 1650);
        yoqol(h, 2500, 450);
      };
    },
    // To'rtta uchburchak qanot gul bargidek ochiladi
    barg(h) {
      const c = `50% ${V}%`;
      const b = [[poly('0 0', '100% 0', c), '50% 0', 'rotateX(', 1], [poly('100% 0', '100% 100%', c), '100% 50%', 'rotateY(', 1], [poly('0 100%', '100% 100%', c), '50% 100%', 'rotateX(', -1], [poly('0 0', '0 100%', c), '0 50%', 'rotateY(', -1]].map(([k, o, r, s]) => [bolak(h, k, o), r, s]);
      return () => b.forEach(([e, r, s], i) => {
        an(e, [{ transform: `${r}0deg)` }, { transform: `${r}${s * 128}deg)` }], 1250, 800 + i * 300);
        yoqol(e.parentElement, 1700 + i * 300, 350);
      });
    },
    // Konvert g'ilofdek pastga sirg'aladi, tepasida yarim oy o'yiq
    sirpan(h) {
      const oy = Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI; return `${(65 - 15 * (1 - Math.cos(t))).toFixed(2)}% ${(9 * Math.sin(t) + 0).toFixed(2)}%`; });
      h.append(el('i', 'kb-qogoz'));
      const g = bolak(h, poly('0 0', '35% 0', ...oy.reverse(), '65% 0', '100% 0', '100% 100%', '0 100%'));
      return () => {
        an(g, [{ transform: 'none' }, { transform: 'translateY(-3%)', offset: 0.2 }, { transform: 'translateY(106%) rotate(5deg)' }], 1700, 850, 'cubic-bezier(.6,0,.35,1)');
        yoqol(h.querySelector('.kb-qogoz'), 1500, 900);
      };
    },
    // Ikki qanotli eshikcha
    yon(h) {
      const c = bolak(h, poly('0 0', '50% 0', '50% 40%', '56% 43%', '58% 47%', '56% 51%', '50% 54%', '50% 100%', '0 100%'), '0 50%'), o = bolak(h, poly('50% 0', '100% 0', '100% 100%', '50% 100%'), '100% 50%');
      h.append(c.parentElement);
      return () => {
        an(c, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-118deg)' }], 1650, 850);
        an(o, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(118deg)' }], 1650, 1050);
        yoqol(h, 2350, 400);
      };
    },
    // Devordagi ravoq: eshiklari ochiladi, keyin ichiga kirib boriladi
    ravoq(h) {
      const yarim = ['50% 14%', '44% 17%', '34% 20.5%', '25% 25%', '20% 31%', '18% 38%', '18% 82%', '50% 82%'];
      const oyna = (p) => p.map((x) => { const [a, b] = x.split(' '); return `${100 - parseFloat(a)}% ${b}`; });
      const c = bolak(h, poly(...yarim), '18% 50%'), o = bolak(h, poly(...oyna(yarim)), '82% 50%');
      const d = bolak(h, poly('50% 0', '0 0', '0 100%', '50% 100%', ...[...yarim].reverse().slice(0, -1), '50% 14%', ...oyna(yarim), '50% 100%', '100% 100%', '100% 0', '50% 0'));
      return () => {
        an(c, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-104deg)' }], 1400, 800);
        an(o, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(104deg)' }], 1400, 800);
        an(h, [{ transform: 'none', opacity: 1 }, { transform: 'scale(2.1)', opacity: 1, offset: 0.7 }, { transform: 'scale(3)', opacity: 0 }], 1500, 1650, 'cubic-bezier(.6,0,.6,1)');
        d.dataset.d = '';
      };
    },
    // Ro'moldek qiyasiga ikkiga ochiladi
    diagonal(h) {
      const a = bolak(h, poly('0 0', '100% 0', '100% 26%', '0 68%')), b = bolak(h, poly('100% 26%', '100% 100%', '0 100%', '0 68%'));
      return () => {
        an(a, [{ transform: 'none' }, { transform: 'translate(-2%,-3%) rotate(-2deg)', offset: 0.25 }, { transform: 'translate(-45%,-85%) rotate(-16deg)' }], 1700, 900, 'cubic-bezier(.6,0,.4,1)');
        an(b, [{ transform: 'none' }, { transform: 'translate(2%,3%) rotate(-1deg)', offset: 0.25 }, { transform: 'translate(45%,95%) rotate(14deg)' }], 1700, 900, 'cubic-bezier(.6,0,.4,1)');
      };
    },
    // Eski kitob muqovasidek chapga ochiladi
    kitob(h) {
      const ich = el('i', 'kb-qogoz');
      h.append(ich);
      const m = bolak(h, poly(...Z.split(',')), '0 50%');
      return () => {
        an(m, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-150deg)' }], 1800, 900, 'cubic-bezier(.5,0,.3,1)');
        yoqol(ich, 1700, 800);
        yoqol(m.parentElement, 2350, 400);
      };
    },
    // Yelpig'ich tilimlari ikki yonga yig'iladi
    yelpigich(h) {
      const n = 10, px = 50, py = 112, L = 190, nis = 0.5; // nis - ekran eni/bo'yi
      const nuq = (g) => { const t = (g * Math.PI) / 180; return `${(px + (L * Math.sin(t)) / nis).toFixed(1)}% ${(py - L * Math.cos(t)).toFixed(1)}%`; };
      const T = [-90, -26, -18, -11, -5.5, 0, 5.5, 11, 18, 26, 90];
      const b = Array.from({ length: n }, (_, i) => bolak(h, poly(`${px}% ${py}%`, nuq(T[i] - 0.15), ...(i === 0 || i === n - 1 ? [nuq((T[i] + T[i + 1]) / 2)] : []), nuq(T[i + 1] + 0.15)), `${px}% ${py}%`));
      return () => b.forEach((e, i) => {
        const chap = i < n / 2, k = chap ? i : n - 1 - i;
        an(e, [{ transform: 'rotate(0)' }, { transform: `rotate(${(chap ? -1 : 1) * (46 + k * 9)}deg)` }], 1500, 850 + (4 - k) * 110, 'cubic-bezier(.6,0,.35,1)');
        yoqol(e.parentElement, 2350, 350);
      });
    },
    // Garmon: tik tasmalar buklanib ikki yonga yig'iladi
    garmon(h) {
      const n = 8, w = 100 / n;
      const b = Array.from({ length: n }, (_, i) => bolak(h, poly(`${i * w - 0.1}% 0`, `${(i + 1) * w + 0.1}% 0`, `${(i + 1) * w + 0.1}% 100%`, `${i * w - 0.1}% 100%`), `${i < n / 2 ? i * w : (i + 1) * w}% 50%`));
      return () => b.forEach((e, i) => {
        const chap = i < n / 2, k = chap ? i : n - 1 - i, kadr = [];
        for (let s = 0; s <= 10; s++) {
          const u = s / 10, c = Math.cos((u * Math.PI) / 2), x = k * w * (c - 1) * (chap ? 1 : -1);
          kadr.push({ transform: `translateX(${x.toFixed(2)}%) scaleX(${c.toFixed(3)}) skewY(${((k % 2 ? -1 : 1) * 9 * Math.sin(u * Math.PI * 0.5)).toFixed(2)}deg)`, filter: `brightness(${(1 - (k % 2 ? 0.45 : 0.12) * u).toFixed(2)})` });
        }
        an(e, kadr, 1750, 850, 'cubic-bezier(.5,0,.4,1)');
      });
    },
  };

  const BOG = {
    // Mumli muhr ikkiga bo'linadi
    muhr(h, d) {
      const m = el('span', 'kb-muhr');
      const b = ['a', 'b'].map((x) => { const y = el('i', x); y.append(el('b', '', `${d.groom[0]}&${d.bride[0]}`)); m.append(y); return y; });
      h.append(m);
      return () => {
        an(m, [{ transform: 'none' }, { transform: 'scale(.93)', offset: 0.4 }, { transform: 'scale(1.04)' }], 380);
        b.forEach((y, i) => an(y, [{ transform: 'none', opacity: 1 }, { transform: `translate(${i ? 9 : -9}px,2px) rotate(${i ? 7 : -7}deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(${i ? 60 : -60}px,75vh) rotate(${i ? 80 : -80}deg)`, opacity: 1 }], 1000, 330, 'cubic-bezier(.5,0,.8,.5)'));
      };
    },
    bant(h) {
      const g = el('span', 'kb-bog'), lt = el('i', 'so-lenta t'), lp = el('i', 'so-lenta p'), b = el('i', 'so-bant');
      g.append(lp, lt, b);
      h.append(g);
      return () => {
        an(b, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.08,.94)', opacity: 1, offset: 0.25 }, { transform: 'scale(.22,.6)', opacity: 1, offset: 0.85 }, { transform: 'scale(.05,.4)', opacity: 0 }], 750);
        an(lt, [{ transform: 'none' }, { transform: 'translateY(-125%)' }], 700, 560, 'cubic-bezier(.6,0,.9,.6)');
        an(lp, [{ transform: 'none' }, { transform: 'translateY(125%)' }], 700, 600, 'cubic-bezier(.6,0,.9,.6)');
      };
    },
    // Naqshli belbog' yonga sirg'aladi
    kamar(h) {
      const k = el('i', 'kb-kamar');
      h.append(k);
      return () => an(k, [{ transform: 'none' }, { transform: 'translateX(-3%)', offset: 0.2 }, { transform: 'translateX(112%)' }], 1000, 0, 'cubic-bezier(.6,0,.6,1)');
    },
    // Qimmatbaho tosh yoki oy
    tosh(h) {
      const t = el('i', 'kb-tosh'), n = el('i', 'kb-nur');
      h.append(n, t);
      return () => {
        an(t, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.35)', opacity: 1, offset: 0.55 }, { transform: 'scale(.1)', opacity: 0 }], 900);
        an(n, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.4)', opacity: 1, offset: 0.5 }, { transform: 'scale(3.4)', opacity: 0 }], 1300, 100);
      };
    },
    // Ikki tugmaga o'ralgan ip yechiladi
    ip(h) {
      const g = el('span', 'kb-ip');
      g.innerHTML = '<svg viewBox="0 0 120 200"><path pathLength="100" d="M60 45C95 45 95 95 60 100S25 155 60 155 95 105 60 100 25 45 60 45C100 40 100 100 60 100S20 160 60 160 88 130 90 190"/></svg><i></i><i></i>';
      h.append(g);
      return () => {
        an(g.querySelector('path'), [{ strokeDasharray: '100 100', strokeDashoffset: 0 }, { strokeDasharray: '100 100', strokeDashoffset: -100 }], 900, 0, 'linear');
        an(g, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.8)', opacity: 0 }], 300, 780);
      };
    },
    // Chalishgan ikki gulli novda
    novda(h) {
      const b = ['a', 'b'].map((x) => { const y = el('i', `kb-novda ${x}`); h.append(y); return y; });
      return () => b.forEach((y, i) => an(y, [{ translate: '0 0', rotate: '0deg' }, { translate: `${i ? 3 : -3}% 0`, rotate: `${i ? -5 : 5}deg`, offset: 0.25 }, { translate: `${i ? 130 : -130}% -30%`, rotate: `${i ? 50 : -50}deg` }], 1150, i * 90, 'cubic-bezier(.6,0,.6,1)'));
    },
  };

  function yasa(cover, k, d) {
    const zarf = el('span', 'so-zarf kb-zarf'), sahna = el('span', 'kb-sahna');
    zarf.append(sahna);
    cover.prepend(zarf);
    const och = OCH[k.och](sahna), bog = BOG[k.bog](zarf, d);
    return () => { bog(); och(); };
  }
  window.Konvert = { yasa };
})();
