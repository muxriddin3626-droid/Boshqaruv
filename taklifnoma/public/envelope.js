// «Oltin nur» dizayni: bo'rtma gulli konvert, ravoqli manzara va tirnab ochiladigan sana
(function () {
  'use strict';
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const $ = (id) => document.getElementById(id);
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  function build(d) {
    document.documentElement.dataset.env = '';
    document.documentElement.dataset.hold = 2500; // konvert ochilish vaqti, ms
    const ini = () => {
      const w = el('span', 'wax');
      w.append(el('b', '', [...d.groom][0].toUpperCase()), el('small', '', '&'), el('b', '', [...d.bride][0].toUpperCase()));
      return w;
    };
    // Konvert: to'rtta qanot; har birida bo'rtma gul va uning ustidan o'tadigan oltin nusxasi
    const env = el('span', 'env');
    env.append(el('i', 'ray'));
    for (const side of ['lf', 'rt', 'bt', 'tp']) {
      const flap = el('i', `flap ${side}`);
      const paper = el('i', 'pp');
      const gold = el('i', 'gold');
      paper.append(el('i', 'fl'), gold);
      gold.append(el('i', 'fl'));
      flap.append(paper);
      if (side === 'tp') flap.append(ini());
      env.append(flap);
    }
    env.append(el('i', 'flash'));
    $('cover').prepend(env);
    document.querySelector('.card').append(ini());

    // Bosh manzara
    const pic = document.querySelector('.pic');
    if (d.photo) document.querySelector('.hero').classList.add('photo');
    else {
      $('heroImg').src = '/img/nur-city.webp';
      pic.append(el('i', 'couple'));
    }
    pic.append(el('i', 'lamp a'), el('i', 'lamp b'), el('i', 'frame'));
    const h1 = document.querySelector('.hero h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(el('span', '', d.groom), el('small', '', 'va'), el('span', '', d.bride));
    h1.style.setProperty('--n', Math.max(d.groom.length, d.bride.length));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    $('heroDate').textContent = 'Pastga suring';
  }

  function confetti(box) {
    if (still()) return;
    for (let i = 0; i < 34; i++) {
      const c = el('i', 'cf');
      c.style.cssText = `left:${Math.random() * 100}%;--x:${(Math.random() - 0.5) * 160}px;--y:${120 + Math.random() * 200}px;--r:${Math.random() * 900}deg;animation-delay:${Math.random() * 0.35}s;background:${['#e9b95c', '#f6dc9c', '#c98f3a', '#f2cdb6'][i % 4]}`;
      box.append(c);
      setTimeout(() => c.remove(), 3200);
    }
  }

  // Uch katak: kun, oy, yil. Zar qatlami barmoq bilan tirnaladi; yarmi ochilsa, qolgani o'zi yo'qoladi
  function scratch(days, parts, auto) {
    const box = el('div', 'scr rv');
    const row = el('div', 'scr-row');
    const hint = el('p', 'small', 'Sanani bilish uchun zarni tirnang');
    const show = el('button', 'scr-all', "Tirnamasdan ko'rish");
    show.type = 'button';
    let left = parts.length;
    const cards = parts.map((text, i) => {
      const cell = el('div', 'scr-c');
      const val = el('b', '', text);
      const c = el('canvas');
      const inner = el('div', 'scr-in');
      val.setAttribute('aria-hidden', 'true');
      inner.append(val, c);
      cell.append(inner, el('span', '', ['Kun', 'Oy', 'Yil'][i]));
      row.append(cell);
      const N = 200;
      c.width = c.height = N;
      const g = c.getContext('2d', { willReadFrequently: true });
      const lg = g.createLinearGradient(0, 0, N, N);
      [[0, '#c98f3a'], [0.25, '#f3d391'], [0.45, '#d9a550'], [0.65, '#fbe7b4'], [1, '#c48835']].forEach(([p, col]) => lg.addColorStop(p, col));
      g.fillStyle = lg;
      g.fillRect(0, 0, N, N);
      for (let k = 0; k < 900; k++) {
        g.fillStyle = k % 2 ? 'rgba(255,248,220,.35)' : 'rgba(130,80,20,.14)';
        g.fillRect(Math.random() * N, Math.random() * N, 2, 2);
      }
      g.globalCompositeOperation = 'destination-out';
      g.lineCap = g.lineJoin = 'round';
      g.lineWidth = 58;
      let done = false, prev = null, moves = 0;
      const open = () => {
        if (done) return;
        done = true;
        c.classList.add('gone');
        val.removeAttribute('aria-hidden');
        if (--left) return;
        hint.textContent = 'Shu kuni sizni kutamiz!';
        show.hidden = true;
        confetti(box);
      };
      const to = (x, y) => {
        if (done) return;
        g.beginPath();
        g.moveTo(...(prev || [x, y]));
        g.lineTo(x + 0.1, y);
        g.stroke();
        prev = [x, y];
        if (++moves % 6) return;
        const px = g.getImageData(0, 0, N, N).data;
        let clear = 0;
        for (let k = 3; k < px.length; k += 64) clear += px[k] < 90;
        if (clear / (px.length / 64) > 0.4) open();
      };
      return { c, to, open, lift: () => (prev = null) };
    });
    // Barmoq bir katakdan ikkinchisiga o'tsa ham tirnash davom etadi
    let down = false;
    const move = (e) => {
      if (!down) return;
      for (const k of cards) {
        const r = k.c.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 200, y = ((e.clientY - r.top) / r.height) * 200;
        if (x > -20 && x < 220 && y > -20 && y < 220) k.to(x, y);
        else k.lift();
      }
    };
    row.addEventListener('pointerdown', (e) => {
      down = true;
      row.setPointerCapture(e.pointerId);
      cards.forEach((k) => k.lift());
      move(e);
    });
    row.addEventListener('pointermove', move);
    for (const ev of ['pointerup', 'pointercancel']) row.addEventListener(ev, () => (down = false));
    show.addEventListener('click', () => cards.forEach((k) => k.open()));
    box.append(el('h2', '', 'Sana'), hint, row, show);
    days.replaceWith(box);
    $('title').before(box);
    if (auto) {
      new IntersectionObserver((es, io) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        cards.forEach((k, i) => {
          for (let n = 0; n <= 30; n++) setTimeout(() => k.to(10 + 180 * (n / 30), 100 + 80 * Math.sin(n * 1.3)), 500 + i * 650 + n * 20);
          setTimeout(k.open, 1200 + i * 650);
        });
      }, { threshold: 0.6 }).observe(row);
    }
  }
  window.Envelope = { build, scratch };
})();
