// «Sevgi va tabriklar»: ochilish o'yinlarining ikkinchi to'plami. tabrik.js dagi OCH ga qo'shiladi, shakli ham o'sha:
// { imo, bos(hodisa) -> tugadimi, ms: xatgacha kutish }. Ranglar va harakat: tabrik-och.css
(function (root) {
  const HEART = 'M50 88C22 66 6 50 6 31C6 17 17 8 29 8C38 8 46 13 50 21C54 13 62 8 71 8C83 8 94 17 94 31C94 50 78 66 50 88z';
  root.Och2 = ({ d, el, pic, burst, body }) => {
    const W = () => innerWidth;
    const H = () => innerHeight;
    const text = (tag, cls, s) => Object.assign(el(tag, cls), { textContent: s });
    const box = (cls, html) => Object.assign(el('div', cls), { innerHTML: html });
    const uch = (list, y = 0.5, n = 30) => burst(list, W() / 2, H() * y, n);
    // n marta bosiladigan o'yin: har bosishda f(i), oxirgisida true
    const marta = (n, f) => { let i = 0; return () => { if (i < n) f(i++); return i >= n; }; };
    // Bosilgan joyga eng yaqin, hali tegilmagan narsa
    const yaqin = (list, e) => {
      const off = list.filter((x) => !x.classList.contains('on'));
      const far = (x) => { const r = x.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY); };
      if (e.clientX) off.sort((x, y) => far(x) - far(y));
      return off;
    };
    return {
    chiroq(b) {
      const jar = el('div', 'jar');
      jar.append(el('i', 'jnur'), pic(1));
      const Q = [[16, 34], [80, 30], [30, 45], [66, 42], [10, 56], [88, 54], [46, 32], [58, 52]].map(([x, y], i) => el('i', 'qong', `left:${x}%;top:${y}%;animation-delay:-${i * 0.7}s`));
      b.append(jar, ...Q);
      return { imo: "Yorug' qo'ng'izlarni tuting ✨", ms: 2400, bos(e) {
        const off = yaqin(Q, e);
        if (off[0]) {
          off[0].classList.add('on');
          off[0].style.left = `${42 + (off.length * 7) % 17}%`;
          off[0].style.top = `${68 + (off.length * 5) % 12}%`;
          jar.style.setProperty('--n', (Q.length - off.length + 1) / Q.length);
        }
        return off.length <= 1;
      } };
    },
    kitob(b) {
      const k = box('ktb', `<div class="kbet"><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg><p></p></div><div class="kmuq"><div class="kold"><small>Bizning</small><b>hikoyamiz</b><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg></div><div class="kich1"></div></div>`);
      k.querySelector('p').textContent = d.groom;
      b.append(k);
      return { imo: 'Kitobni oching 📖', ms: 3000, bos: () => { setTimeout(() => uch(['❤️', '✨', '💛', '🌹']), 1100); return true; } };
    },
    moychechak(b) {
      const N = 14;
      const s = box('moy', `<svg viewBox="-100 -100 200 330"><path d="M0 0C8 80-14 150 4 235" fill="none" stroke="#4f8a3c" stroke-width="7" stroke-linecap="round"/><path d="M0 130C30 92 62 100 74 112C50 138 22 142 0 130zM-2 172C-34 140-60 150-72 160C-50 186-22 186-2 172z" fill="#5f9e49"/><g>${Array.from({ length: N }, (_, i) => `<g transform="rotate(${(i * 360) / N})"><path class="bg" d="M0-18C-17-42-15-84 0-94C15-84 17-42 0-18z"/></g>`).join('')}</g><circle r="24" fill="#f6b81f"/><circle r="17" fill="#fbd04a"/><g fill="#d9910f">${Array.from({ length: 26 }, (_, i) => `<circle r="1.5" cx="${(Math.sqrt(i) * 3.6 * Math.cos(i * 2.4)).toFixed(1)}" cy="${(Math.sqrt(i) * 3.6 * Math.sin(i * 2.4)).toFixed(1)}"/>`).join('')}</g></svg>`);
      const soz = text('p', 'moysoz', '');
      b.append(s, soz);
      const p = [...s.querySelectorAll('.bg')];
      return { imo: "Barglarini birma-bir uzing 🌼", ms: 2300, bos: marta(7, (i) => {
        for (const j of [i, i + 7]) p[j].classList.add('uz');
        soz.textContent = i === 6 ? 'Sevadi! ❤️' : i % 2 ? 'Sevmaydi…' : 'Sevadi…';
        soz.classList.remove('sakra');
        void soz.offsetWidth;
        soz.classList.add('sakra');
        if (i === 6) uch(['🌼', '❤️', '✨'], 0.4);
      }) };
    },
    qulf(b) {
      b.append(box('qlf', `<svg viewBox="0 0 200 260"><defs><linearGradient id="qa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".35" stop-color="#e9b64c"/><stop offset=".7" stop-color="#b97b1e"/><stop offset="1" stop-color="#f3cd72"/></linearGradient><linearGradient id="qb" x1="0" x2="1"><stop offset="0" stop-color="#8d949e"/><stop offset=".4" stop-color="#f6f8fb"/><stop offset="1" stop-color="#7c838d"/></linearGradient></defs>
<path class="dasta" d="M62 128V70a38 38 0 0 1 76 0v58" fill="none" stroke="url(#qb)" stroke-width="17" stroke-linecap="round"/>
<g transform="translate(0 78) scale(2 1.95)"><path d="${HEART}" fill="url(#qa)" stroke="#8a5a12" stroke-width="1.2"/><path d="${HEART}" transform="translate(7 6.4) scale(.86)" fill="none" stroke="#fff3c4" stroke-opacity=".75" stroke-width="1.3"/><circle cx="50" cy="42" r="8.5" fill="#4a2c07"/><path d="M46 46h8l3 17H43z" fill="#4a2c07"/></g>
<g class="kalit"><g class="kbur"><circle cx="100" cy="160" r="0"/><path d="M100 160v54" stroke="#6d4410" stroke-width="13"/><path d="M100 160v54" stroke="url(#qa)" stroke-width="9"/><path d="M82 214c-22-14-34 6-20 20c10 10 28 12 38 24c10-12 28-14 38-24c14-14 2-34-20-20c-10 6-26 6-36 0z" transform="translate(0 -4)" fill="url(#qa)" stroke="#6d4410" stroke-width="2.5"/><circle cx="82" cy="226" r="6" fill="#6d4410"/><circle cx="118" cy="226" r="6" fill="#6d4410"/></g></g></svg>`));
      const q = b.firstChild;
      return { imo: 'Kalitni buring 🔑', ms: 2500, bos: marta(3, (i) => { q.dataset.q = i + 1; if (i === 2) setTimeout(() => uch(['💛', '✨', '❤️'], 0.5, 34), 450); }) };
    },
    kapalak(b) {
      // Yurak shaklida qo'ngan kapalaklar, bosilsa uchib ketadi
      const nom = text('p', 'kapsoz', d.groom);
      const K = [];
      for (let y = 1.2, n = 0; y > -1.1; y -= 0.3, n++) for (let x = -1.28 + (n % 2) * 0.18; x <= 1.3; x += 0.36) {
        const q = x * x + y * y - 1;
        if (q * q * q - x * x * y * y * y > 0.02) continue;
        const i = K.length;
        const a = Math.atan2(-y, x);
        const r = 70 + (i * 37) % 60;
        const k = el('div', 'kap', `left:calc(50% + ${(x * 34).toFixed(1)}vmin);top:calc(52% - ${(y * 34).toFixed(1)}vmin);--r:${(i * 47) % 90 - 45}deg;--x:${(Math.cos(a) * r).toFixed(0)}vmax;--y:${(Math.sin(a) * r - 25).toFixed(0)}vmax;--d:${((i * 13) % 10) / 14}s;--s:${0.72 + ((i * 7) % 5) / 9}`);
        k.append(pic(1));
        K.push(k);
      }
      b.append(nom, ...K);
      return { imo: 'Kapalaklarni uchiring 🦋', ms: 3000, bos: () => true };
    },
    kino(b) {
      const t = box('chp', '<div class="ch1"><small>Kino kechasi</small><b></b><span>2 kishi · eng yaxshi joylar</span></div><div class="ch2"><i>SEN</i><i>❤</i><i>MEN</i></div>');
      t.querySelector('b').textContent = d.groom;
      b.append(pic(1, 'pop'), t);
      return { imo: "Chiptani yirting 🎫", ms: 2400, bos: () => { setTimeout(() => burst(['🍿', '✨', '🍿', '❤️'], W() / 2, H() * 0.68, 34), 350); return true; } };
    },
    qayiq(b) {
      const q = el('div', 'qyq');
      q.append(pic(1), pic(1, 'aks'));
      const F = Array.from({ length: 9 }, (_, i) => el('i', 'fns', `left:${6 + (i * 41) % 88}%;--d:${(i * 0.17).toFixed(2)}s;--s:${0.55 + ((i * 5) % 6) / 9}`));
      b.append(el('i', 'yol'), ...F, q);
      return { imo: 'Eshkak eshing 🌙', ms: 3200, bos: marta(3, (i) => { q.style.setProperty('--q', i + 1); }) };
    },
    xarita(b) {
      b.append(box('xrt', `<svg viewBox="0 0 300 400"><g fill="none" stroke="#d9c7a0" stroke-width="9" stroke-linecap="round"><path d="M-10 90H310M-10 210H310M-10 320H310M60-10V410M165-10V410M250-10V410M-10 10L310 380"/></g><path d="M-10 262C70 232 120 300 190 268S280 262 312 244V282C250 300 230 296 190 308S70 270-10 300z" fill="#a9d3da"/><path d="M80 110h66v80H80zM182 108h50v84h-50z" fill="#bcd6a0"/><g fill="#eadbb8" stroke="#d3bf95"><path d="M8 106h36v34H8zM8 156h36v38H8zM80 20h68v52H80zM182 20h50v52h-50zM80 336h68v44H80zM182 340h50v40h-50zM268 108h30v84h-30z"/></g>
<path d="M44 356C44 330 92 336 110 316S60 236 104 206S214 214 212 158S132 118 168 80S222 74 236 56" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".55"/><path class="iz" pathLength="100" d="M44 356C44 330 92 336 110 316S60 236 104 206S214 214 212 158S132 118 168 80S222 74 236 56"/>
<g class="bek"><g transform="translate(110 316)"><circle r="17"/><text>☕</text></g><g transform="translate(104 206)"><circle r="17"/><text>🌳</text></g><g transform="translate(212 158)"><circle r="17"/><text>🎬</text></g></g><g transform="translate(44 356)"><circle r="11" fill="#2f6f8f" stroke="#fff" stroke-width="4"/></g><g transform="translate(236 56)"><g class="man"><path d="${HEART}" transform="translate(-24 -46) scale(.48)" fill="#e23b56" stroke="#fff" stroke-width="5"/></g></g><g class="yzv"><text x="44" y="388">Sen</text><text x="236" y="92">Men</text></g></svg>`));
      const iz = b.querySelector('.iz');
      const M = [...b.querySelectorAll('.bek > g')];
      return { imo: "Yo'lni toping 📍", ms: 2300, bos: marta(4, (i) => {
        iz.style.strokeDashoffset = [78, 52, 27, 0][i];
        if (M[i]) M[i].classList.add('on');
        else { b.querySelector('.man').classList.add('on'); setTimeout(() => uch(['📍', '❤️', '✨'], 0.35), 500); }
      }) };
    },
    muzqaymoq(b) {
      const m = el('div', 'muz');
      const S = [pic(2, 'shr2'), pic(3, 'shr2'), pic(4, 'shr2'), box('olcha', '<svg viewBox="0 0 60 80"><path d="M32 40C30 22 38 10 50 4" fill="none" stroke="#5a7a2c" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="54" r="22" fill="#d3203e"/><path d="M18 46c2-6 7-9 12-9" stroke="#ff9fb0" stroke-width="5" stroke-linecap="round" fill="none"/></svg>')];
      S.forEach((s, i) => s.style.setProperty('--i', i));
      m.append(pic(1, 'rojok'), ...S);
      b.append(m);
      return { imo: "Muzqaymoqni yig'ing 🍦", ms: 2000, bos: marta(4, (i) => { S[i].classList.add('on'); if (i === 3) setTimeout(() => uch(['🍓', '🍦', '💗', '✨'], 0.4), 500); }) };
    },
    eshik(b) {
      const e = el('div', 'esh');
      const u = 'url(/img/tb-eshik-1.webp)';
      e.append(el('i', 'enur'), el('div', 'tab ch', `background-image:${u}`), el('div', 'tab on2', `background-image:${u}`));
      b.append(e);
      return { imo: 'Eshikni oching 🚪', ms: 3200, bos: () => { body.classList.add('ochiq'); setTimeout(() => uch(['🌸', '✨', '🤍', '🌹'], 0.5, 36), 1200); return true; } };
    },
    salyut(b) {
      const c = el('canvas');
      c.id = 'chiz';
      b.append(c);
      const g = c.getContext('2d');
      const P = [];
      const R = [];
      const C = ['#ffd36e', '#ff7d9c', '#8fd0ff', '#c9a2ff', '#9ff0b9'];
      let w, h;
      const portla = (x, y, col, yurak) => {
        const n = yurak ? 150 : 90;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283;
          const v = yurak ? 1 : 0.35 + Math.random() * 0.75;
          const s = Math.min(w, h * 0.6) * (yurak ? 0.027 : 0.42);
          P.push({ x, y, t: 0, u: yurak ? 3.4 : 1.7, c: yurak && i % 3 === 0 ? '#ffe9b0' : col, vx: (yurak ? 16 * Math.sin(a) ** 3 : Math.cos(a) * v) * s, vy: (yurak ? -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) : Math.sin(a) * v) * s, g: yurak ? 5 : 46 });
        }
      };
      let last = 0;
      const step = (t) => {
        if (!c.isConnected) return;
        const dt = Math.min(0.05, (t - last) / 1000 || 0);
        last = t;
        const k = Math.min(devicePixelRatio || 1, 2);
        w = c.clientWidth; h = c.clientHeight;
        if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
        g.setTransform(k, 0, 0, k, 0, 0);
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 7)})`;
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        for (let i = R.length - 1; i >= 0; i--) {
          const r = R[i];
          r.t += dt / 0.7;
          const y = h * 0.8 + (r.y - h * 0.8) * (1 - (1 - Math.min(1, r.t)) ** 2);
          g.fillStyle = '#ffe9b0';
          g.beginPath(); g.arc(r.x + Math.sin(r.t * 20) * 1.5, y, 2.4, 0, 7); g.fill();
          if (r.t >= 1) { portla(r.x, r.y, r.c, r.yurak); R.splice(i, 1); }
        }
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          p.t += dt;
          if (p.t > p.u) { P.splice(i, 1); continue; }
          const e = (1 - Math.exp(-p.t * 3)) / 1.35;
          g.globalAlpha = Math.min(1, (p.u - p.t) * 1.6) * (0.75 + Math.random() * 0.25);
          g.fillStyle = p.c;
          g.beginPath(); g.arc(p.x + p.vx * e, p.y + p.vy * e + p.g * p.t * p.t * 0.5, p.g < 9 ? 2.6 : 2, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        if (!body.classList.contains('xatda')) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      return { imo: 'Osmonga bosing 🎆', ms: 3600, bos: (() => { let i = 0; return (e) => {
        const last5 = i === 4;
        R.push({ x: last5 ? W() / 2 : e.clientX || W() * [0.3, 0.7, 0.5, 0.25][i % 4], y: H() * (last5 ? 0.36 : [0.34, 0.26, 0.42, 0.3][i % 4]), t: 0, c: last5 ? '#ff5f86' : C[i % 5], yurak: last5 });
        return ++i > 4;
      }; })() };
    },
    oqqush(b) {
      const O = ['ch', 'on2'].map((c) => { const o = el('div', `oqq ${c}`); o.append(pic(1), pic(1, 'aks')); return o; });
      b.append(box('oqy', `<svg viewBox="0 0 100 100"><path d="${HEART}"/></svg>`), ...O);
      return { imo: 'Ularni uchrashtiring 🦢', ms: 2900, bos: marta(3, (i) => { for (const o of O) o.style.setProperty('--q', i + 1); if (i === 2) setTimeout(() => uch(['🤍', '✨', '❤️'], 0.5), 1100); }) };
    },
    sovga(b) {
      const s = el('div', 'svg1');
      s.append(el('i', 'snur'), pic(1, 'tag'), pic(1, 'qop'));
      b.append(s, ...['🎈', '🎈', '💖', '🎈', '⭐', '🎈'].map((x, i) => Object.assign(el('span', 'kotar', `left:${8 + i * 15}%;--d:${(i * 5 % 6) * 0.13}s`), { textContent: x })));
      return { imo: "Sovg'ani oching 🎁", ms: 2800, bos: marta(3, (i) => {
        s.classList.remove('silkin');
        void s.offsetWidth;
        s.classList.add('silkin');
        if (i === 2) setTimeout(() => uch(['🎉', '✨', '💖', '🎊', '⭐'], 0.55, 44), 250);
      }) };
    },
    pufak(b) {
      const L = [[24, 36, 0, 'Baxt'], [70, 33, 45, 'Omad'], [47, 47, 215, "Sog'lik"], [25, 62, 275, 'Quvonch'], [78, 58, 150, 'Mehr'], [50, 72, 320, 'Tabassum']];
      const P = L.map(([x, y, hue, w], i) => {
        const p = el('div', 'puf', `left:${x}%;top:${y}%;--h:${hue}deg;animation-delay:-${i * 0.8}s`);
        p.append(pic(1), text('b', '', w));
        return p;
      });
      b.append(...P);
      return { imo: 'Sharlarni yoring 🎈', ms: 2300, bos(e) {
        const off = yaqin(P, e);
        if (off[0]) {
          const r = off[0].getBoundingClientRect();
          off[0].classList.add('on');
          burst(['✨', '💥', '🎊'], r.x + r.width / 2, r.y + r.height * 0.4, 9);
        }
        return off.length <= 1;
      } };
    },
    qorshar(b) {
      const s = el('div', 'qsh');
      const Z = Array.from({ length: 60 }, (_, i) => el('i', 'zar', `left:${15 + (i * 53) % 70}%;top:${8 + (i * 31) % 52}%;--d:-${((i * 7) % 40) / 10}s;--x:${(i * 17) % 30 - 15}px;--n:${i % 3}`));
      const ich = el('div', 'qich');
      ich.append(...Z);
      s.append(el('i', 'qnur'), pic(1), ich);
      b.append(s, ...Array.from({ length: 26 }, (_, i) => el('i', 'qor2', `left:${(i * 37) % 100}%;--d:${((i * 11) % 20) / 10}s;--s:${0.5 + (i % 4) / 3}`)));
      return { imo: "Qor sharini silkiting ❄️", ms: 2900, bos: marta(3, (i) => {
        s.dataset.q = i + 1;
        s.classList.remove('silkin');
        void s.offsetWidth;
        s.classList.add('silkin');
      }) };
    },
    choy(b) {
      const p = el('div', 'piy');
      p.append(el('i', 'bug', '--x:-14px;margin-left:-26px;bottom:78%'), el('i', 'bug', '--x:18px;margin-left:-10px;bottom:78%;animation-delay:1.7s'), pic(2));
      const c = el('div', 'chn');
      c.append(pic(1));
      b.append(p, el('i', 'oqim'), c, text('p', 'choysoz', 'Marhamat, choy tayyor'));
      return { imo: 'Choy quying 🫖', ms: 4000, bos: () => true };
    },
    quyosh(b) {
      const K = [[12, 40, -6], [88, 42, 6], [32, 48, -3], [70, 47, 4], [50, 56, 0]].map(([l, h, r], i) => pic(1, 'kun', `--l:${l}%;--h:${h}vh;--r:${r}deg;transition-delay:${i * 0.08}s`));
      b.append(el('i', 'qsn'), ...K);
      body.dataset.q = 0;
      return { imo: "Quyoshni ko'taring ☀️", ms: 2600, bos: marta(4, (i) => { body.dataset.q = i + 1; }) };
    },
    ayiq(b) {
      const a = el('div', 'ayq');
      const soz = text('p', 'aysoz', 'Mendan xafamisan?');
      a.append(pic(1), box('ayur', `<svg viewBox="0 0 100 100"><path d="${HEART}"/></svg>`));
      b.append(a, soz);
      const S = ["Bilaman, ayb menda…", "Boshqa qaytarilmaydi, va'da!", 'Mana, yuragim senga!'];
      return { imo: 'Ayiqchani silang 🧸', ms: 2900, bos: marta(3, (i) => {
        soz.textContent = S[i];
        a.dataset.q = i + 1;
        for (const [x, c] of [[a, 'silkin'], [soz, 'sakra']]) { x.classList.remove(c); void x.offsetWidth; x.classList.add(c); }
        if (i === 2) setTimeout(() => uch(['❤️', '🤍', '✨'], 0.6), 700);
      }) };
    },
    yara(b) {
      const L = 'M50 21L44 34L56 46L45 58L54 70L50 88';
      const T = [[47, 30], [51, 41], [50, 53], [49.5, 66]];
      b.append(box('yrk', `<svg viewBox="0 0 100 100"><defs><linearGradient id="ya" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a9b"/><stop offset=".5" stop-color="#e2374f"/><stop offset="1" stop-color="#a8182f"/></linearGradient><clipPath id="yc"><path d="${L}L-20 120V-20H50z"/></clipPath><clipPath id="yo"><path d="${L}L120 120V-20H50z"/></clipPath></defs>
${['c', 'o'].map((x) => `<g class="yb y${x}"><g clip-path="url(#y${x})"><path d="${HEART}" fill="url(#ya)"/><path d="M18 34C18 24 24 18 32 18" fill="none" stroke="#ffd0d6" stroke-width="4.5" stroke-linecap="round"/></g></g>`).join('')}
<path class="choki" pathLength="100" d="${L}"/>${T.map(([x, y], i) => `<path class="tik" d="M${x - 7} ${y + (i % 2 ? 3 : -3)}L${x + 7} ${y + (i % 2 ? -3 : 3)}"/>`).join('')}</svg>`));
      const y = b.firstChild;
      const K = [...y.querySelectorAll('.tik')];
      return { imo: 'Yurakni birga tikamiz 🪡', ms: 2700, bos: marta(4, (i) => { K[i].classList.add('on'); y.style.setProperty('--q', 1 - (i + 1) / 4); if (i === 3) setTimeout(() => uch(['❤️', '🤍', '✨'], 0.5), 700); }) };
    },
    samolyot(b) {
      const s = box('sml', '<svg viewBox="0 0 390 780" preserveAspectRatio="xMidYMid slice"><path class="iz2" d="M195 560C330 520 380 380 280 300S90 280 110 400S300 440 320 280S180 120 60 210S70 420 195 390"/><g class="uchq"><path d="M46 0L-40-32L-20 0z" fill="#fff"/><path d="M46 0L-20 0L-40 26z" fill="#dfe6f3"/><path d="M-20 0L-12 26L4 9z" fill="#b9c5da"/></g></svg><div class="kgz"></div>');
      b.append(s);
      const iz = s.querySelector('.iz2');
      const u = s.querySelector('.uchq');
      const L = iz.getTotalLength();
      const put = (k) => {
        const p = iz.getPointAtLength(L * k);
        const q = iz.getPointAtLength(Math.min(L, L * k + 3));
        const o = iz.getPointAtLength(Math.max(0, L * k - 3));
        u.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${(Math.atan2(q.y - o.y, q.x - o.x) * 57.3).toFixed(1)}) scale(${k > 0.93 ? (1 - k) * 12 + 0.16 : 1})`);
        iz.style.strokeDasharray = `${Array(Math.floor((L * k) / 14)).fill('6 8').join(' ')} 0 ${L}`;
      };
      put(0.001);
      let t0 = 0;
      const step = (t) => {
        t0 = t0 || t;
        const k = Math.min(1, (t - t0) / 2900);
        put(Math.max(0.001, k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
        if (k < 1) requestAnimationFrame(step);
        else s.classList.add('yozil');
      };
      return { imo: 'Samolyotchani uchiring ✈️', ms: 4300, bos: () => { requestAnimationFrame(step); return true; } };
    },
    };
  };
})(window);
