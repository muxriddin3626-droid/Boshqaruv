// "Oq naqsh": gipsdan o'yilgan eshik ikkiga ochiladi, ortida saroy bog'i. Oyna artiladi, dastur zinapoyada, tilaklar panjara ortida.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const bezak = (cls) => {
    const e = el('i', cls);
    e.setAttribute('aria-hidden', 'true');
    return e;
  };
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function names(d) {
    const h = el('div', 'gp-ism');
    h.translate = false;
    h.style.setProperty('--n', Math.max(d.groom.length, d.bride.length, 7));
    h.append(el('span', '', d.groom), el('b', '', '&'), el('span', '', d.bride));
    return h;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.gips = '';
    root.dataset.hold = 2600;
    const cover = $('cover');
    for (const h of cover.querySelectorAll('.half')) {
      const y = el('span', 'gp-yuz');
      y.append(el('i', 'gp-devor'), el('i', 'gp-ramka'), el('i', 'gp-gul a'), el('i', 'gp-gul b'));
      h.append(y);
    }
    cover.querySelector('.cv').prepend(el('span', 'gp-taklif', "Nikoh to'yiga taklifnoma"));

    const hero = document.querySelector('.hero');
    $('heroImg').remove();
    hero.querySelector('.pic').append(bezak('gp-sahna'), bezak('gp-juft'));
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));

    document.querySelector('.welcome').after(oyna(d));
  }

  // Xira oyna: barmoq bilan artilsa, ortidagi surat ko'rinadi
  function oyna(d, k = {}) {
    const s = el('section', 'silk gp-oynali');
    const box = el('div', 'gp-oyna rv');
    const ich = el('div', 'gp-ich');
    if (d.photo) {
      const i = el('img');
      i.src = d.photo;
      i.alt = Events.alt(d);
      ich.append(i);
    } else ich.append(bezak(k.sahna || 'gp-sahna'), bezak(d.cut ? 'odam' : k.juft || 'gp-juft'));
    const c = el('canvas');
    c.width = 300;
    c.height = 420;
    ich.append(c);
    box.append(ich, bezak('gp-rom'));
    const hint = el('p', 'gp-izoh', k.art || "Bizni ko'rish uchun oynani arting");
    const all = el('button', 'scr-all', "Artmasdan ko'rish");
    all.type = 'button';
    s.append(box, hint, all);

    const g = c.getContext('2d', { willReadFrequently: true });
    const lg = g.createLinearGradient(0, 0, 300, 420);
    [[0, '#eceee9'], [0.4, '#d3d9d2'], [0.7, '#e6e8e3'], [1, '#c6cec6']].forEach(([p, col]) => lg.addColorStop(p, col));
    g.fillStyle = lg;
    g.fillRect(0, 0, 300, 420);
    for (let k = 0; k < 420; k++) {
      g.fillStyle = k % 3 ? 'rgba(255,255,255,.4)' : 'rgba(110,125,112,.16)';
      g.beginPath();
      g.arc(Math.random() * 300, Math.random() * 420, 0.6 + Math.random() * 2.2, 0, 7);
      g.fill();
    }
    if (k.devor) {
      const i = new Image();
      i.onload = () => { // artib ulgurilgan joy ochiqligicha qoladi
        const op = g.globalCompositeOperation, z = Math.max(300 / i.width, 420 / i.height);
        g.globalCompositeOperation = 'source-atop';
        g.drawImage(i, (300 - i.width * z) / 2, (420 - i.height * z) / 2, i.width * z, i.height * z);
        g.globalCompositeOperation = op;
      };
      i.src = k.devor;
    }
    g.globalCompositeOperation = 'destination-out';
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 62;
    let prev = null, moves = 0, done = false;
    const open = () => {
      if (done) return;
      done = true;
      c.classList.add('gone');
      hint.textContent = 'Shu kuni sizni kutamiz!';
      all.hidden = true;
    };
    const at = (e) => {
      const r = c.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 420];
    };
    const wipe = (e) => {
      const p = at(e);
      g.beginPath();
      g.moveTo(...(prev || p));
      g.lineTo(p[0] + 0.1, p[1]);
      g.stroke();
      prev = p;
      if (++moves % 8) return;
      const a = g.getImageData(0, 0, 300, 420).data;
      let bare = 0, n = 0;
      for (let i = 3; i < a.length; i += 164) {
        n++;
        if (a[i] < 90) bare++;
      }
      if (bare / n > 0.5) open();
    };
    c.addEventListener('pointerdown', (e) => {
      prev = null;
      c.setPointerCapture(e.pointerId);
      wipe(e);
    });
    c.addEventListener('pointermove', (e) => {
      if (e.buttons || e.pointerType === 'touch') wipe(e);
    });
    c.addEventListener('pointerup', () => (prev = null));
    all.addEventListener('click', open);
    return s;
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    const oy = Kino.MONTHS[m - 1];
    $('heroDate').textContent = `${day} / ${oy.toLowerCase()} / ${y}`;

    // Sanoq: o'rtada sana yozilgan gulchambar, to'rt burchagida medalyonlar
    const chambar = el('div', 'gp-chambar');
    const o = el('div', 'gp-sana');
    o.append(el('b', '', day), el('span', '', oy), el('small', '', y));
    chambar.append(bezak('gp-halqa'), o);
    $('cdBox').append(chambar);
    chambar.append($('cd'));

    document.querySelectorAll('.wrap > section:not(.hero):not([hidden])').forEach((s, i) => {
      s.classList.add(['gp-oq', 'gp-yashil', 'gp-pushti'][i % 3]);
      s.prepend(bezak('gp-friz'));
    });

    const card = document.querySelector('.card');
    const rom = el('i', 'gp-medal');
    rom.setAttribute('aria-hidden', 'true');
    card.querySelector('h2').after(rom);
    card.append(bezak('gp-gul a'), bezak('gp-gul b'));
    card.querySelector('.mapbtns').classList.add('gp-ustun');

    // Dastur: ark ostidan pastga kengayib tushadigan zinapoya
    const tl = $('tl');
    if (tl.children.length) {
      tl.classList.remove('rv');
      tl.classList.add('gp-zina');
      const n = tl.children.length;
      [...tl.children].forEach((r, i) => {
        r.classList.add('rv');
        r.style.setProperty('--e', `${68 + (32 * i) / Math.max(1, n - 1)}%`);
        r.style.setProperty('--k', `${Math.min(i, 5) * 0.18}s`);
      });
      const ark = el('div', 'gp-ark rv');
      const h = $('schedBox').querySelector('h2');
      h.classList.remove('rv');
      ark.append(h);
      tl.before(ark);
    }

    const muhr = el('div', 'gp-javob rv');
    muhr.setAttribute('aria-hidden', 'true');
    muhr.append(el('i', 'gp-tasma'), el('i', 'gp-muhr'));
    document.querySelector('#anketa h2').after(muhr);

    const tilak = $('tilaklar');
    const box = el('div', 'gp-panjara');
    box.append(...[...tilak.children].filter((e) => !e.matches('h2,.gp-friz')));
    const l = bezak('gp-qopqoq l'), r = bezak('gp-qopqoq r');
    box.append(l, r);
    tilak.append(box);
    const io = new IntersectionObserver((es) => {
      if (!es.some((x) => x.isIntersecting) || document.body.classList.contains('locked')) return;
      io.disconnect();
      box.classList.add('ochiq');
    }, { rootMargin: '0px 0px -38% 0px' });
    io.observe(box);
    if (calm()) box.classList.add('ochiq');

    const end = document.querySelector('.final');
    end.append(bezak('gp-bant rv'), names(d));
    end.querySelector('.gp-ism').classList.add('rv');
  }
  window.Gips = { build, finish, names, bezak, oyna };
})();
