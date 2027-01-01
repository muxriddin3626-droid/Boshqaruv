// «Sevgi va tabriklar» sahifasi: avval ochilish o'yini (OCH), keyin xat va javob.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, css) => Object.assign(document.createElement(tag), { className: cls || '' }, css ? { style: css } : {});
  const Q = new URLSearchParams(location.search);
  const slug = location.pathname.split('/')[2];
  const demo = slug === 'namuna';
  const auto = Q.has('auto'); // yaratish sahifasidagi jonli ko'rinish
  const root = document.documentElement;
  const body = document.body;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Egasi to'lamasdan oldin ko'rib chiqadi: kalit manzil satrida qolmaydi
  let ownKey = (/^#korish\.([\w-]+)$/.exec(location.hash) || [])[1];
  if (ownKey) history.replaceState(null, '', location.pathname);
  // Sahifa yangilansa ham egasi o'yinda o'z tomonida qoladi (oyna yopilguncha)
  try { if (ownKey) sessionStorage.setItem(`kalit:${slug}`, ownKey); else ownKey = sessionStorage.getItem(`kalit:${slug}`) || undefined; } catch {}
  let mine = !!ownKey;
  try { mine ||= !!localStorage.getItem(`egasi:${slug}`); } catch {}
  let d, card, tur;

  async function api(path, data) {
    const r = await fetch(`/api/t/${slug}${path}`, data ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...(ownKey ? { 'X-Edit-Key': ownKey } : {}) }, body: JSON.stringify(data) } : { headers: ownKey ? { 'X-Edit-Key': ownKey } : {} });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || "Yuborilmadi. Qayta urinib ko'ring"), { status: r.status });
    return j;
  }
  function demoData() {
    const theme = Cards.has(Q.get('dizayn')) ? Q.get('dizayn') : 'yulduz';
    const c = Cards.CARDS[theme];
    let my = null;
    try { my = auto && parent !== window ? parent.maktub : Q.has('ozim') ? JSON.parse(localStorage.getItem('maktub')) : null; } catch {}
    const x = { theme, active: true, groom: c.demo[0], from: c.demo[1], text: Cards.matnlar(theme)[0], photo: '', musicUrl: `/music/${c.music}.mp3` };
    if (my) for (const k of ['groom', 'from', 'text', 'photo']) if (typeof my[k] === 'string' && my[k]) x[k] = my[k];
    if (my && my.oyin && typeof my.oyin === 'object') x.oyin = my.oyin;
    return x;
  }

  // ---- Musiqa: birinchi bosishda boshlanadi ----
  let audio;
  function music(on) {
    if (!audio) return;
    $('kuy').setAttribute('aria-pressed', on);
    if (on) audio.play().catch(() => $('kuy').setAttribute('aria-pressed', false));
    else audio.pause();
  }
  $('kuy').onclick = () => music(audio.paused);
  let resume = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resume = !!audio && !audio.paused; music(false); } else if (resume) music(true);
  });

  function burst(list, x = innerWidth / 2, y = innerHeight * 0.55, n = 26) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      const r = 110 + Math.random() * 260;
      const e = el('span', 'yurakcha', `left:${x}px;top:${y}px;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 90}px;--r:${Math.random() * 260 - 130}deg`);
      e.textContent = list[i % list.length];
      e.setAttribute('aria-hidden', 'true');
      body.append(e);
      setTimeout(() => e.remove(), 1900);
    }
  }
  const pic = (n, cls, css) => {
    const i = el('img', cls, css);
    i.src = `/img/tb-${d.theme}-${n}.webp`;
    i.alt = '';
    return i;
  };

  // ---- Ochilish o'yinlari. Har biri { imo, bos(hodisa) -> tugadimi, ms: xatgacha kutish } qaytaradi ----
  const OCH = {
    yulduz(b) {
      // Yurakning 7 ta burchagi; qayerni bosmang, eng yaqin yonmagan yulduz yonadi
      const S = [[50, 30], [28, 13], [7, 34], [22, 63], [50, 90], [78, 63], [93, 34], [72, 13]];
      const p = 'M50 30C44 12 32 9 24 14C10 20 5 34 9 44C14 62 34 76 50 90C66 76 86 62 91 44C95 34 90 20 76 14C68 9 56 12 50 30z';
      b.innerHTML = `<svg id="osmon" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="100" d="${p}"/>${S.map(([x, y], i) => `<circle class="y" cx="${x}" cy="${y}" r="1.9" style="animation-delay:-${i * 0.3}s"/>`).join('')}</svg>`;
      const cs = [...b.querySelectorAll('.y')];
      return { imo: 'Yulduzlarni yoqing ✨', ms: 2600, bos(e) {
        const off = cs.filter((c) => !c.classList.contains('on'));
        const far = (c) => {
          const r = c.getBoundingClientRect();
          return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY);
        };
        if (e.clientX) off.sort((x, y) => far(x) - far(y));
        if (off[0]) off[0].classList.add('on');
        b.querySelector('path').style.strokeDashoffset = 100 - ((cs.length - off.length + 1) / cs.length) * 55;
        return off.length <= 1;
      } };
    },
    shisha(b) {
      const sh = el('div', 'sh-b');
      sh.innerHTML = `<svg viewBox="0 0 340 150" aria-hidden="true"><defs>
<linearGradient id="sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9fbf7" stop-opacity=".85"/><stop offset=".25" stop-color="#9fd6cf" stop-opacity=".45"/><stop offset=".7" stop-color="#5aa9a6" stop-opacity=".5"/><stop offset="1" stop-color="#2d7478" stop-opacity=".8"/></linearGradient>
<linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d2"/><stop offset=".5" stop-color="#f0d8a2"/><stop offset="1" stop-color="#b98f55"/></linearGradient>
<linearGradient id="sc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfb27c"/><stop offset="1" stop-color="#9b6a3c"/></linearGradient></defs>
<g><rect x="52" y="45" width="156" height="60" rx="14" fill="url(#sb)"/><ellipse cx="207" cy="75" rx="11" ry="30" fill="#e2c48b"/><path d="M207 55c8 6 8 34 0 40c-6-6-6-24 0-30c4 4 4 16 0 20" fill="none" stroke="#a57f49" stroke-width="2"/><path d="M118 44v62h16v-62z" fill="#c8323f"/><path d="M126 75c-20-22-34-12-26 0c-8 12 6 22 26 0c20-22 34-12 26 0c8 12-6 22-26 0z" fill="#e04a57"/><circle cx="126" cy="75" r="6" fill="#a8222f"/></g>
<path d="M34 16h168c30 0 36 30 62 34h30v50h-30c-26 4-32 34-62 34H34C14 134 10 118 10 75S14 16 34 16z" fill="url(#sa)" stroke="#d8f3ef" stroke-opacity=".8" stroke-width="2.5"/>
<path d="M36 27h160c18 0 28 14 40 22" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="6" stroke-linecap="round"/><path d="M24 44c-4 18-4 40 0 60" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/><rect x="286" y="44" width="13" height="62" rx="6" fill="#bfe6e1" fill-opacity=".85" stroke="#eafaf7" stroke-width="2"/>
<g class="tiqin"><path d="M292 54h36c5 0 6 5 6 21s-1 21-6 21h-36z" fill="url(#sc)"/><path d="M302 64h8M314 72h9M304 84h10M320 88h6" stroke="#7a4f29" stroke-width="2.5" stroke-linecap="round" opacity=".6"/></g></svg>`;
      b.append(sh, el('div', 'orama'));
      return { imo: 'Shishani oching', ms: 3500, bos: () => true };
    },
    daraxt(b) {
      const c = el('canvas');
      c.id = 'chiz';
      b.append(c);
      const g = c.getContext('2d');
      let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; // har safar bir xil daraxt
      const HEART = new Path2D('M0 5C-9-2-6-9-2.5-8C-1-7.6 0-6 0-5C0-6 1-7.6 2.5-8C6-9 9-2 0 5z');
      const col = ['#e2506f', '#f27a95', '#ff9fb4', '#c93358', '#ffc0cd', '#ea6a5e'];
      const leaves = [];
      while (leaves.length < 620) {
        const x = rnd() * 2.6 - 1.3;
        const y = rnd() * 2.5 - 1.2;
        const q = x * x + y * y - 1;
        if (q * q * q - x * x * y * y * y <= 0) leaves.push({ x, y, k: Math.hypot(x, y + 0.9) / 2.3, z: 0.6 + rnd() * 0.9, r: rnd() * 6.3, c: col[Math.floor(rnd() * 6)] });
      }
      const twigs = Array.from({ length: 13 }, (_, i) => ({ a: (i - 6) * 0.17, l: 0.65 + rnd() * 0.55, t: 0.5 + rnd() * 0.4 }));
      let k = 0;
      let hold = false;
      let self = false;
      let last = 0;
      let end;
      const draw = () => {
        const r = Math.min(devicePixelRatio || 1, 2);
        const w = c.clientWidth;
        const h = c.clientHeight;
        if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
        g.setTransform(r, 0, 0, r, 0, 0);
        g.clearRect(0, 0, w, h);
        const R = Math.min(w * 0.34, h * 0.19);
        const gx = w / 2;
        const gy = h * 0.88;
        const cy = h * 0.53;
        const tr = Math.min(1, k / 0.35);
        g.lineCap = 'round';
        const line = (x1, y1, x2, y2, x3, y3, wd) => {
          g.lineWidth = wd;
          g.beginPath();
          g.moveTo(x1, y1);
          g.quadraticCurveTo(x2, y2, x3, y3);
          g.stroke();
        };
        g.strokeStyle = '#6b3a30';
        const top = gy + (cy + R * 0.7 - gy) * tr;
        for (let i = 0; i < 9; i++) line(gx - 10 + i * 2.5, gy, gx + 6 - i, (gy + top) / 2, gx - 2 + i * 0.5, top, 3 + 4 * tr);
        const br = Math.max(0, Math.min(1, (k - 0.28) / 0.35));
        if (br) for (const t of twigs) {
          const y0 = gy + (cy + R * 0.7 - gy) * (0.75 + t.t * 0.27);
          const L = R * 1.55 * t.l * br;
          line(gx, y0, gx + Math.sin(t.a) * L * 0.4, y0 - L * 0.6, gx + Math.sin(t.a) * L, y0 - Math.cos(t.a) * L, 3.6 - 2 * Math.abs(t.a));
        }
        const lf = (k - 0.42) / 0.58;
        if (lf > 0) for (const v of leaves) {
          const m = Math.min(1, (lf * 1.25 - v.k) * 5);
          if (m <= 0) continue;
          g.save();
          g.translate(gx + v.x * R, cy - v.y * R);
          g.rotate(v.r);
          const z = v.z * m * (R / 105);
          g.scale(z, z);
          g.fillStyle = v.c;
          g.globalAlpha = 0.93;
          g.fill(HEART);
          g.restore();
        }
      };
      const step = (t) => {
        if (!c.isConnected) return;
        const dt = Math.min(0.05, (t - last) / 1000 || 0);
        last = t;
        if ((hold || self) && k < 1) k = Math.min(1, k + dt / 3.4);
        draw();
        if (k >= 1 && end) { end(); end = null; }
        if (k < 1 || !body.classList.contains('xatda')) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      addEventListener('pointerup', () => (hold = false));
      addEventListener('pointercancel', () => (hold = false));
      return { imo: "Bosib turing, daraxt o'sadi 🌱", ms: 1500, pastga: () => (hold = true), kut: new Promise((r) => (end = r)), bos(e) {
        if (!e.clientX || e.oz) self = true; // klaviatura bilan bosilsa, o'zi o'sadi
        return false;
      } };
    },
    qahva(b) {
      for (const [l, x, t] of [[-22, '-24px', 0], [-14, '20px', 1.6], [12, '-18px', 0.8], [20, '26px', 2.4]]) b.append(el('i', 'bug', `margin-left:${l}vw;--x:${x};animation-delay:${t}s`));
      b.append(pic(1, 'qv'), Object.assign(el('p', 'bugism'), { textContent: d.groom }));
      return { imo: 'Finjonlarni bosing ☕', ms: 3300, bos: () => { burst(['🤎', '✨', '🤍'], innerWidth / 2, innerHeight * 0.62, 16); return true; } };
    },
    shar(b) {
      b.append(pic(1, 'shr'), el('i', 'bulut', '--l:-25vw;--d:.5s'), el('i', 'bulut', '--l:45vw;--d:.9s'), el('i', 'bulut', '--l:5vw;--d:1.3s'));
      return { imo: 'Sharni uchiring 🎈', ms: 3300, bos: () => { body.classList.add('uchdi'); return true; } };
    },
    uzuk(b) {
      b.append(el('i', 'nur'), pic(1, 'uz uz1'), pic(2, 'uz uz2'));
      return { imo: 'Qutichani oching', ms: 3400, bos: () => { setTimeout(() => burst(['✨', '💛', '✨', '🤍'], innerWidth / 2, innerHeight * 0.5, 34), 900); return true; } };
    },
    sham(b) {
      const soz = el('p', 'shmsoz');
      for (const w of ['Sen', 'mening', 'eng', "go'zal", 'taqdirimsan']) soz.append(Object.assign(el('span'), { textContent: w }));
      const P = [[24, 92, 25], [74, 87, 20], [32, 79, 15], [66, 74, 11.5], [44, 69.5, 8.5]].map(([x, y, w]) => {
        const s = el('div', 'shm', `left:${x}%;top:${y}%;width:${w}vh;max-width:${w * 1.7}vw`);
        s.append(pic(1));
        return s;
      });
      b.append(...[...P].reverse(), soz);
      let i = 0;
      return { imo: 'Shamlarni yoqing 🕯', ms: 2300, bos() {
        if (P[i]) { P[i].classList.add('on'); soz.children[i].classList.add('on'); i++; }
        return i === P.length;
      } };
    },
    lola(b) {
      const L = [[50, 62, 0], [27, 54, -7], [73, 55, 7], [12, 44, -12], [88, 45, 12], [39, 50, -3], [61, 48, 4], [20, 36, -5], [79, 35, 6], [50, 37, 1], [35, 33, -4], [66, 32, 3]];
      const T = L.map(([l, h, r], i) => pic(1 + (i % 2), 'll', `--l:${l}%;--h:${h}vh;--r:${r}deg;transition-delay:${(i % 4) * 0.13}s`));
      b.append(...T);
      let i = 0;
      return { imo: 'Bosing, lolalar ochilsin 🌷', ms: 2300, bos() {
        T.slice(i, i + 4).forEach((t) => t.classList.add('on'));
        i += 4;
        return i >= T.length;
      } };
    },
    tort(b) {
      const cake = pic(1, 'trt');
      const row = el('div', 'tshamlar');
      const S = ['#ff8fb1', '#7cc7ee', '#ffd15c', '#9ad59a', '#c49be8'].map((c) => {
        const s = el('span', 'tsh', `--c:${c}`);
        s.append(el('i'));
        return s;
      });
      row.append(...S);
      const fit = () => (row.style.bottom = `calc(13% + ${cake.offsetHeight * 0.74}px)`);
      cake.onload = fit;
      addEventListener('resize', fit);
      b.append(cake, row);
      let i = 0;
      return { imo: "Tilak tilang va shamlarni o'chiring 🎂", ms: 2200, bos() {
        if (S[i]) S[i++].classList.add('och');
        if (i < S.length) return false;
        body.classList.add('qorongi');
        setTimeout(() => { body.classList.remove('qorongi'); burst(['🎉', '🎊', '✨', '💖', '🎈'], innerWidth / 2, innerHeight * 0.5, 40); }, 700);
        return true;
      } };
    },
    yomgir(b) {
      const c = el('canvas');
      c.id = 'chiz';
      const g = c.getContext('2d');
      let end;
      const N = 14;
      const seen = new Set();
      const img = new Image();
      img.onload = () => {
        const w = (c.width = Math.round(c.clientWidth));
        const h = (c.height = Math.round(c.clientHeight));
        const t = el('canvas'); // kichraytirib kattalashtirish: hamma brauzerda ishlaydigan xiralik
        t.width = 14; t.height = 30;
        t.getContext('2d').drawImage(img, 0, 0, 14, 30);
        g.imageSmoothingQuality = 'high';
        g.drawImage(t, 0, 0, w, h);
        g.fillStyle = 'rgba(92,112,130,.62)';
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) {
          const x = Math.random() * w, y = Math.random() * h, r = 1 + Math.random() ** 3 * 6;
          const k = g.createRadialGradient(x - r / 3, y - r / 3, 0, x, y, r);
          k.addColorStop(0, 'rgba(255,255,255,.75)'); k.addColorStop(0.6, 'rgba(210,225,238,.25)'); k.addColorStop(1, 'rgba(40,60,80,.3)');
          g.fillStyle = k;
          g.beginPath(); g.ellipse(x, y, r * 0.85, r, 0, 0, 7); g.fill();
          if (r > 5) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x - 1.5, y - 60 * Math.random() - 20, 3, 60); }
        }
      };
      img.src = `/img/tb-${d.theme}-fon.webp`;
      b.append(c);
      let p = null;
      const wipe = (e) => {
        if (!e.isPrimary || (e.pointerType === 'mouse' && !e.buttons)) return (p = null);
        g.globalCompositeOperation = 'destination-out';
        g.lineCap = 'round'; g.lineWidth = 84;
        g.beginPath(); g.moveTo(...(p || [e.clientX, e.clientY - 0.1])); g.lineTo(e.clientX, e.clientY); g.stroke();
        p = [e.clientX, e.clientY];
        for (const dx of [-30, 0, 30]) for (const dy of [-30, 0, 30]) seen.add(`${Math.floor(((e.clientX + dx) / innerWidth) * N)}:${Math.floor(((e.clientY + dy) / innerHeight) * N)}`);
        if (seen.size > N * N * 0.4) finish();
      };
      const finish = () => { c.style.cssText = 'opacity:0;transition:1.4s'; if (end) end(); end = null; };
      $('sahna').style.touchAction = 'none';
      $('sahna').addEventListener('pointermove', wipe);
      addEventListener('pointerup', () => (p = null));
      return { imo: "Oynani barmog'ingiz bilan arting 🌧", ms: 2200, pastga: wipe, kut: new Promise((r) => (end = r)), bos: (e) => { if (e.oz) finish(); return false; } };
    },
  };

  function letter() {
    $('ism').textContent = d.groom;
    if (d.photo) { $('surat').src = d.photo; $('surat').hidden = false; }
    let t = 0.9;
    $('matn').replaceChildren(...d.text.split('\n').map((s) => {
      const p = el('p', '', `animation-delay:${t}s`);
      p.textContent = s;
      t += 0.75;
      return p;
    }));
    $('kimdan').textContent = d.from ? `— ${d.from}` : '';
    $('kimdan').style.animationDelay = `${t}s`;
    body.classList.add('xatda');
    $('xat').hidden = false;
    $('sahna').inert = true;
  }
  function answer() {
    $('savol').textContent = tur.savol;
    let picked = '';
    let joy = '';
    const box = $('tugmalar');
    const choose = (text) => {
      picked = text;
      box.classList.add('tanlandi');
      for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.j === text);
      const date = !!tur.joy && text === tur.javob[0];
      $('uchr').hidden = !date;
      $('yoz').hidden = false;
      if (text === tur.javob[0]) burst(d.theme === 'tort' ? ['🎉', '💖', '🎈'] : ['❤️', '💖', '✨', '🌹'], innerWidth / 2, innerHeight * 0.5, 30);
      setTimeout(() => $('yoz').scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    };
    for (const j of tur.javob) {
      const b = Object.assign(el('button'), { type: 'button', textContent: j, onclick: () => choose(j) });
      b.dataset.j = j;
      b.setAttribute('aria-pressed', false);
      box.append(b);
    }
    if (tur.joy) {
      box.classList.add('ikkita');
      // «Yo'q» bir necha marta qochadi, keyin to'xtaydi: rad etish ham mumkin bo'lishi kerak
      const no = box.lastChild;
      const S = ['Rostdanmi?', "Yana o'ylab ko'r", 'Kofe mendan!', 'Shirinlik ham!', "Oxirgi marta so'rayman"];
      let n = 0;
      no.classList.add('qoch');
      const run = (e) => {
        if (n >= S.length || picked) return;
        e.preventDefault();
        no.textContent = S[n++];
        const r = $('javob').getBoundingClientRect();
        const q = no.getBoundingClientRect();
        const m = /\((-?[\d.]+)px, (-?[\d.]+)px/.exec(no.style.transform) || [0, 0, 0];
        const x0 = q.left - m[1];
        const y0 = q.top - m[2];
        const h = box.firstChild.getBoundingClientRect();
        const covers = () => x + x0 < h.right + 6 && x + x0 + q.width > h.left - 6 && y + y0 < h.bottom + 6 && y + y0 + q.height + 20 > h.top - 6;
        let x, y, tries = 0;
        do { // eski joyidan uzoqroqqa, varaq ichida, «Ha» ni to'smasdan
          x = r.left + 14 + Math.random() * Math.max(0, r.width - q.width - 28) - x0;
          y = r.top + 14 + Math.random() * Math.max(0, r.height - q.height - 28) - y0;
        } while (++tries < 200 && (covers() || Math.hypot(x - m[1], y - m[2]) < 60));
        no.classList.toggle('yugur', n < S.length);
        no.style.transform = n === S.length ? 'translate(0px, 0px)' : `translate(${x}px, ${y}px)`;
        if (n === S.length) setTimeout(() => (no.textContent = "Mayli, yo'q"), 1300);
        skip = true;
        setTimeout(() => (skip = false), 400);
      };
      let skip = false;
      no.addEventListener('pointerdown', run);
      no.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && run(e));
      const go = no.onclick;
      no.onclick = () => skip || go();
      const now = new Date();
      $('kun').min = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      for (const j of tur.joy) {
        const b = Object.assign(el('button'), { type: 'button', textContent: j, onclick: () => { joy = j; for (const x of $('joy').children) x.setAttribute('aria-pressed', x === b); } });
        b.setAttribute('aria-pressed', false);
        $('joy').append(b);
      }
    }
    $('yoz').onsubmit = async (e) => {
      e.preventDefault();
      $('xato').textContent = '';
      $('yubor').disabled = true;
      try {
        const date = !$('uchr').hidden;
        if (date && !$('kun').value) throw new Error('Kunni tanlang');
        if (!demo && !mine) await api('/javob', { javob: picked, matn: $('soz').value, ...(date ? { kun: $('kun').value, vaqt: $('vaqt').value, joy } : {}) });
        $('yoz').hidden = $('tugmalar').hidden = $('savol').hidden = true;
        $('rahmat').textContent = demo || mine ? "Bu namuna. Haqiqiy sahifada javob sizga keladi 💌" : 'Javob yetib bordi 💌';
        $('rahmat').hidden = false;
        burst(['💌', '❤️', '✨'], innerWidth / 2, innerHeight * 0.5, 30);
      } catch (err) {
        $('xato').textContent = err.message;
      }
      $('yubor').disabled = false;
    };
  }

  const warn = (t) => { $('ogoh').textContent = t; $('ogoh').hidden = false; };
  (async () => {
    try {
      d = demo ? demoData() : await api('');
    } catch (e) {
      root.style.setProperty('--to', '#3a0f1c');
      return warn(e.status === 402 ? (/muddati/.test(e.message) ? e.message : "Bu maktub hali ochilmagan. Yuborgan odamdan so'rang.") : e.message);
    }
    card = Cards.CARDS[d.theme];
    tur = Cards.tur(d.theme);
    const css = el('link');
    css.rel = 'stylesheet';
    css.href = `https://fonts.googleapis.com/css2?family=${card.font.replace(/ /g, '+')}&family=Cormorant+Garamond:wght@500&family=Montserrat:wght@500;600&display=swap`;
    document.head.append(css);
    for (const [k, v] of Object.entries({ '--ac': card.ac, '--to': card.to, '--yo': card.yo, '--qog': card.fon, '--kf': `'${card.font}'` })) root.style.setProperty(k, v);
    body.dataset.id = d.theme;
    body.classList.toggle('och-fon', ['daraxt', 'lola', 'shisha', 'moychechak', 'muzqaymoq', 'eshik', 'oqqush', 'sovga', 'pufak', 'samolyot', 'yara', 'guldasta'].includes(d.theme));
    if (!demo && !d.active) warn("Ko'rib chiqish: maktub hali yuborilmagan");
    $('fon').style.backgroundImage = `url(/img/tb-${d.theme}-fon.webp)`;
    $('bosh').textContent = document.querySelector('.varaq .bosh').textContent = tur.bosh;
    $('kimga').textContent = d.groom;
    // Uzun ism o'rtasidan bo'linmasin
    const uzun = Math.max(...d.groom.split(/\s+/).map((s) => s.length));
    if (uzun > 9) { $('kimga').style.fontSize = `calc(clamp(2.7rem,14vw,4.4rem)*${9 / uzun})`; $('ism').style.fontSize = `calc(clamp(2.3rem,12vw,3.4rem)*${9 / uzun})`; }
    if (d.musicUrl && !auto) {
      audio = new Audio(d.musicUrl);
      audio.loop = true;
      audio.preload = 'none';
      $('kuy').hidden = false;
    }
    if (d.photo) new Image().src = d.photo;
    const kalit = `yutuq:${slug}:${JSON.stringify((d.oyin && d.oyin.sovgalar) || '')}`;
    const xotira = { // g'ildirak yutug'i shu telefonda saqlanadi
      ol() { try { return demo || mine ? null : localStorage.getItem(kalit); } catch { return null; } },
      qoy(v) { try { if (!demo && !mine) localStorage.setItem(kalit, v); } catch {} },
    };
    const natija = (t) => { if (!demo && !mine && d.active) api('/javob', { natija: t }).catch(() => {}); };
    const o = (OCH[d.theme] || Oyin({ d, el, burst, body, natija, xotira })[d.theme] || (card.tur === 'taxta' && (TaxtaOyin({ d, el, burst, body, api, demo, mine, kalit: ownKey })[d.theme] || TopishOyin({ d, el, burst, body, api, demo, mine, kalit: ownKey })[d.theme])) || Och2({ d, el, pic, burst, body })[d.theme] || Zarra({ d, el, card })[d.theme] || Jilva({ d, el, card })[d.theme])($('buyum'));
    $('imo').textContent = o.imo;
    $('sahna').hidden = false;
    startFx(card.fx);
    answer();
    let started = false;
    let over = false;
    const finish = async () => {
      if (over) return;
      over = true;
      body.classList.add('tugadi');
      if (navigator.vibrate) navigator.vibrate(30);
      if (!demo && !mine && d.active) api('/ochildi', {}).catch(() => {});
      await (o.oxir ? o.oxir() : wait(o.ms));
      letter();
    };
    if (o.kut) o.kut.then(finish);
    const start = () => { if (!started) { started = true; music(true); } };
    $('sahna').addEventListener('pointerdown', (e) => { if (!over && o.pastga) o.pastga(e); });
    $('sahna').addEventListener('click', (e) => {
      start();
      // Tugmaning o'zi bosilsa (ayniqsa klaviaturada) ham o'yin davom etadi
      if (!over && o.bos({ clientX: e.target.id === 'imo' ? 0 : e.clientX, clientY: e.clientY, oz: e.detail === 0 })) finish();
    });
  })();
})();
