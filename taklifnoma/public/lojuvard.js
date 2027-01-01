// "Lojuvard konvert": muhr yonadi, bo'rtma gulli qopqoq ko'tariladi, ichidan to'lqinli zar ramkali oq taklifnoma chiqadi. Rasmlar public/img/lj-*.webp.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const { names, bezak } = Gips;
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const an = (e, frames, dur, delay = 0, easing = 'cubic-bezier(.5,.05,.3,1)') => e.animate(frames, { duration: dur, delay, easing, fill: 'both' });
  const svg = (cls, box, ich) => { // ich - faqat shu fayldagi o'zgarmas chizma
    const e = el('span', cls);
    e.setAttribute('aria-hidden', 'true');
    e.innerHTML = `<svg viewBox="${box}">${ich}</svg>`;
    return e;
  };
  function harflar(d) {
    const h = el('span', 'lj-harf');
    h.translate = false;
    h.append(el('b', '', [...d.groom][0].toUpperCase()), el('i', '', '&'), el('b', '', [...d.bride][0].toUpperCase()));
    return h;
  }

  // Kun tartibi belgilari: matnidagi so'zga qarab tanlanadi
  const BELGI = [
    [/nikoh|zags|uzuk|ник|загс|ring|wedding/i, '<circle cx="18" cy="29" r="10"/><circle cx="31" cy="29" r="10"/><path d="M13 12l5-5 5 5-5 7z"/>'],
    [/tort|торт|cake/i, '<path d="M8 41h32M11 41V28h26v13M16 28v-9h16v9M24 19v-6M24 9c-2 2-2 4 0 4s2-2 0-4zM11 34c4 4 5-3 9 0s5-3 9 0 4 0 8 0"/>'],
    [/osh|taom|ziyofat|dasturxon|ovqat|nonushta|ош|ужин|банкет|dinner/i, '<path d="M6 36h36M10 36a14 14 0 0 1 28 0M24 22v-4M22 17h4M16 32a9 9 0 0 1 6-6"/>'],
    [/raqs|kuy(?!ov)|musiqa|bazm|konsert|kecha|qo'shiq|san'at|танц|музык|dance|music/i, '<path d="M19 35V12l18-4v23"/><ellipse cx="14.500" cy="35" rx="5" ry="4"/><ellipse cx="32.500" cy="31" rx="5" ry="4"/><path d="M19 18l18-4"/>'],
    [/rasm|surat|foto|фото|photo/i, '<path d="M7 15h9l3-5h10l3 5h9v24H7z"/><circle cx="24" cy="26" r="8"/><circle cx="24" cy="26" r="4"/>'],
    [/kelin|kuyov|невест|bride/i, '<path d="M24 40S8 30 8 19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z"/>'],
    [/mehmon|kutib|yig'il|гост|guest/i, '<path d="M10 42V20a14 14 0 0 1 28 0v22M6 42h36M24 7v35M20 27v4M28 27v4"/>'],
  ];
  const SOAT = '<circle cx="24" cy="24" r="17"/><path d="M24 13v11l7 5M24 7v3M24 38v3M7 24h3M38 24h3"/>';

  // To'lqinli ramka: sahifa o'lchamiga qarab chiziladi
  function tolqin(w, h, q, a) {
    const p = [], W = w - 2 * q, H = h - 2 * q, nx = Math.max(4, Math.round(W / 74)), ny = Math.max(6, Math.round(H / 86));
    const r = 26;
    const yon = (x, y, dx, dy, L, n) => {
      const m = n * 14;
      for (let i = 0; i < m; i++) {
        const t = i / m, s = Math.min(1, t * L / r, (1 - t) * L / r), o = a * (0.5 - 0.5 * Math.cos(2 * Math.PI * n * t)) + r * (1 - Math.sqrt(1 - (1 - s) ** 2));
        p.push(`${(x + dx * L * t - dy * o).toFixed(1)} ${(y + dy * L * t + dx * o).toFixed(1)}`);
      }
    };
    yon(q, q, 1, 0, W, nx);
    yon(w - q, q, 0, 1, H, ny);
    yon(w - q, h - q, -1, 0, W, nx);
    yon(q, h - q, 0, -1, H, ny);
    return `M${p.join('L')}Z`;
  }
  function ramka(hero) {
    const e = bezak('lj-ramka');
    hero.append(e);
    const chiz = () => {
      const w = hero.clientWidth, h = hero.clientHeight;
      if (!w || e.dataset.o === `${w}x${h}`) return;
      e.dataset.o = `${w}x${h}`;
      const t = `M0 0H${w}V${h}H0Z`, qat = (q, a, f, s) => `<path d="${t}${tolqin(w, h, q, a)}" fill="${f}" fill-rule="evenodd" filter="url(#ljs)"/><path d="${tolqin(w, h, q, a)}" fill="none" stroke="url(#ljz)" stroke-width="${s}"/>`;
      e.innerHTML = `<svg width="${w}" height="${h}"><defs><linearGradient id="ljz" x2="1" y2="1"><stop stop-color="#b98432"/><stop offset=".2" stop-color="#f7e2a6"/><stop offset=".42" stop-color="#c08d3c"/><stop offset=".6" stop-color="#fbecbd"/><stop offset=".8" stop-color="#b07c2c"/><stop offset="1" stop-color="#f3dc9c"/></linearGradient><filter id="ljs" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="2" stdDeviation="3.500" flood-color="#4a3a1c" flood-opacity=".34"/></filter></defs>${qat(15, 9, '#fffdf8', 1.6)}${qat(8, 9, '#fbf4e4', 2.6)}${qat(1, 8, '#fffdf9', 1.2)}</svg>`;
    };
    chiz();
    if (window.ResizeObserver) new ResizeObserver(chiz).observe(hero);
  }

  function qushlar() {
    const q = bezak('lj-qushlar');
    for (let i = 0; i < 6; i++) q.append(svg(`q${i}`, '0 0 40 20', '<g><path class="c" d="M20 13C15 3 8 1 1 4c7 0 12 4 17 11z"/><path class="o" d="M20 13C25 3 32 1 39 4c-7 0-12 4-17 11z"/><path d="M17 12c2-2 5-2 6 0l4 2-4 1c-2 2-5 1-6-3z"/></g>'));
    return q;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.lojuvard = '';
    root.dataset.hold = 3300;
    const cover = $('cover');
    cover.querySelectorAll('.half').forEach((h) => h.remove());
    const zarf = el('span', 'lj-zarf');
    const ich = el('span', 'lj-ich'), tana = el('span', 'lj-tana'), qop = el('span', 'lj-qop'), old = el('span', 'lj-old');
    ich.append(el('i', 'lj-oq'));
    tana.append(el('i', 'lj-yon a'), el('i', 'lj-yon b'), el('i', 'lj-past'));
    const muhr = el('span', 'lj-muhr');
    muhr.append(el('i', 'lj-nur'), harflar(d));
    old.append(el('i', 'lj-gul'));
    const soya = el('i', 'lj-soya');
    qop.append(old, muhr);
    zarf.append(ich, tana, soya, qop);
    cover.prepend(zarf);
    cover.addEventListener('click', () => {
      if (calm()) return an(cover, [{ opacity: 1 }, { opacity: 0 }], 300);
      cover.classList.add('yon'); // muhr chetida nur aylanadi
      an(muhr, [{ transform: 'none' }, { transform: 'scale(.94)', offset: 0.3 }, { transform: 'none' }], 700);
      an(qop, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(52deg)', offset: 0.6 }, { transform: 'rotateX(86deg)' }], 2100, 950, 'cubic-bezier(.45,0,.5,1)');
      an(old, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)' }], 1900, 950);
      an(qop, [{ opacity: 1 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }], 2100, 950);
      an(soya, [{ opacity: 0.5, transform: 'none' }, { opacity: 0.75, transform: 'scaleY(1.25)', offset: 0.5 }, { opacity: 0, transform: 'scaleY(1.5)' }], 2100, 950);
      an(tana, [{ transform: 'none' }, { transform: 'translateY(104%)' }], 1500, 2350, 'cubic-bezier(.6,0,.4,1)');
      an(ich, [{ opacity: 1 }, { opacity: 0 }], 800, 2900);
    }, { once: true });

    const hero = document.querySelector('.hero');
    $('heroImg').remove();
    hero.querySelector('.pic').append(bezak('lj-bog'));
    hero.append(bezak('lj-shox'), bezak('lj-pastgul a'), bezak('lj-pastgul b'), qushlar());
    ramka(hero);
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    hero.querySelector('.hero-txt').append(el('p', 'lj-joy', d.venue));

    // Xat ko'k konvertdan chiqadi
    const wel = document.querySelector('.welcome');
    const xat = el('div', 'lj-xat'), kart = el('div', 'lj-kart');
    for (const b of ['a', 'b']) kart.append(svg(`lj-burchak ${b}`, '0 0 60 60', '<path d="M3 57V12C3 6 6 3 12 3h45M9 50V16c0-5 2-7 7-7h34"/><path class="t" d="M14 14c8-6 15-5 19 1-7 4-13 4-19-1zM14 14c-6 8-5 15 1 19 4-7 4-13-1-19zM14 14c7 2 11 6 12 12-6-1-10-5-12-12z"/>'));
    kart.append($('title'), bezak('lj-chiziq'), $('welcome'));
    const muh = el('span', 'lj-tilla');
    muh.append(harflar(d));
    xat.append(bezak('lj-ort'), kart, bezak('lj-chontak'), muh);
    wel.prepend(xat);
    if (d.photo) {
      const s = el('section', 'silk lj-suratli'), f = el('div', 'lj-surat rv'), i = el('img');
      i.src = d.photo;
      i.alt = Events.alt(d);
      f.append(bezak('lj-shox'), i, bezak('lj-pastgul a'));
      s.append(f);
      wel.after(s);
    }
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').replaceChildren(el('b', '', String(day).padStart(2, '0')), el('span', '', Kino.MONTHS[m - 1]), el('b', '', y));

    const karta = document.querySelector('.card');
    karta.before(bezak('lj-saroy rv'));
    karta.append(bezak('lj-novda'), bezak('lj-kalla'));

    if (d.schedule.length) {
      const box = $('schedBox'), zarf = el('div', 'lj-zarfcha'), osma = el('div', 'lj-osma rv');
      zarf.append(harflar(d), svg('lj-dafna', '0 0 120 44', dafna()));
      osma.append(box.querySelector('h2'), bezak('lj-chiziq'), $('tl'));
      box.append(zarf, osma, bezak('lj-marvarid'));
      $('tl').classList.remove('rv');
      [...$('tl').children].forEach((r) => {
        const t = r.querySelector('dd').textContent;
        r.prepend(svg('lj-belgi', '0 0 48 48', (BELGI.find(([re]) => re.test(t)) || [0, SOAT])[1]));
      });
    }
    $('rsvpForm').before(bezak('lj-guldasta rv'));

    const end = document.querySelector('.final');
    $('endDate').parentElement.replaceChildren($('endDate')); // ismlar pastda yirik yoziladi
    end.append(bezak('lj-novda a'), bezak('lj-novda b'), names(d));
    end.querySelector('.gp-ism').classList.add('rv');
  }
  // Harflar ostidagi dafna novdasi
  function dafna() {
    let s = '<path d="M60 38C38 38 18 28 8 8M60 38c22 0 42-10 52-30"/>';
    for (let i = 0; i < 7; i++) {
      const t = 0.12 + i * 0.14, x = 60 - 52 * t - 4 * t * t, yy = 38 - 30 * t ** 1.9;
      for (const k of [-1, 1]) for (const b of [-34 - 46 * t, 40 - 60 * t]) s += `<path class="t" transform="translate(${60 + k * (60 - x)} ${yy}) scale(${k} 1) rotate(${b})" d="M0 0c3-4 8-4 11 0-3 4-8 4-11 0z"/>`;
    }
    return s;
  }
  window.Lojuvard = { build, finish };
})();
