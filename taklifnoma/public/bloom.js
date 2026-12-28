// «Qirmizi gul» dizayni: qizil konvert, gulbargli va ipak bo'limlar almashib keladi
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  // Kun tartibi belgilari: matndagi so'zga qarab tanlanadi
  const ICONS = [
    [/tort|shirinlik|desert|торт/i, 'M14 46h36M18 46V34h28v12M22 34V24h20v10M32 24v-7M18 40c4 3 6-3 10 0s6-3 10 0 5-2 8 0M22 29c3 2 5-2 8 0s5-2 12 0M32 17c-3-3 0-6 0-7 0 1 3 4 0 7'],
    [/nikoh|zags|uzuk|marosim|никох|загс/i, 'M39 44a12 12 0 11-1-20M29 23a12 12 0 111 21M21 17l4-5h6l4 5-7 7zM21 17h14'],
    [/raqs|musiqa|konsert|kuy(?!ov)|qo'shiq|рақс|муси/i, 'M24 44V18l22-5v26M24 25l22-5M24 44c0 7-12 7-12 1s12-6 12-1zM46 39c0 7-12 7-12 1s12-6 12-1z'],
    [/bazm|\bosh|taom|kechki|tushlik|nahor|ziyofat|базм/i, 'M32 46a14 14 0 100-28 14 14 0 000 28zM32 40a8 8 0 100-16 8 8 0 000 16zM10 14v10c0 5 6 5 6 0V14M13 14v36M54 50V14c-6 4-6 14-4 20h4'],
    [/yakun|xayr|kuzat|якун/i, 'M32 50S12 39 12 25c0-6 4-10 9-10s9 4 11 8c2-4 6-8 11-8s9 4 9 10c0 14-20 25-20 25z'],
    [/kelin|kuyov|келин/i, 'M32 52V32M32 32c-9 0-13-6-12-14 5 0 8 2 10 5 0-5 1-8 2-11 1 3 2 6 2 11 2-3 5-5 10-5 1 8-3 14-12 14zM32 44c-4-5-9-6-13-5 2 5 7 8 13 8M32 41c4-5 9-6 13-5-2 5-7 8-13 8'],
    [/./, 'M20 12l8 2-3 17c-1 5-10 4-9-2zM22 34l-3 15M13 47l11 3M44 12l-8 2 3 17c1 5 10 4 9-2zM42 34l3 15M51 47l-11 3M18 22l8 2M46 22l-8 2M30 9l-1-4M35 9l1-4'],
  ];
  const svg = (tag, at) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in at) e.setAttribute(k, at[k]);
    return e;
  };
  function petals(sec) {
    sec.classList.add('fl-sec');
    sec.prepend(el('i', 'pm'), el('i', 'pt'), el('i', 'pb'));
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.bloom = '';
    root.dataset.hold = 2000;
    const env = el('span', 'cvr');
    const flap = el('i', 'flap');
    flap.append(el('i', 'pp'), el('i', 'em'));
    const pocket = el('i', 'pocket');
    pocket.append(el('i', 'pp'));
    env.append(el('i', 'sheet'), pocket, flap);
    $('cover').prepend(env);

    const [y, m, day] = d.date.split('-').map(Number);
    const two = (n) => String(n).padStart(2, '0');
    const hero = document.querySelector('.hero');
    petals(hero);
    if (d.photo) hero.classList.add('photo');
    else $('heroImg').hidden = true;
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.style.setProperty('--n', Math.max(6, d.groom.length, d.bride.length));
    h1.replaceChildren(el('span', '', d.groom), el('small', '', '&'), el('span', '', d.bride));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    $('heroDate').after(el('p', 'down', 'Pastga suring'));

    // Manzil bo'limi: katta sana va to'yxona
    petals($('manzil'));
    const card = document.querySelector('.card');
    const big = el('div', 'big');
    big.append(el('p', '', DAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()]), el('b', '', `${two(day)} · ${two(m)} · ${two(y % 100)}`), el('p', '', `Soat ${d.time}`));
    card.prepend(big);

    // Dress-kod alohida gulbargli bo'lim bo'ladi
    const dress = el('section', 'dress');
    dress.id = 'dresskod';
    dress.append($('dressBox'));
    $('dastur').after(dress);
    petals(dress);
    petals($('tilaklar'));
  }

  function rack(colors) {
    const s = svg('svg', { viewBox: '0 0 320 236', class: 'rack', 'aria-hidden': 'true' });
    const defs = svg('defs', {});
    const lg = svg('linearGradient', { id: 'fold', x1: 0, x2: 1, y1: 0, y2: 0 });
    [[0, '#000', 0.42], [0.18, '#fff', 0.16], [0.34, '#000', 0.24], [0.52, '#fff', 0.26], [0.7, '#000', 0.2], [0.85, '#fff', 0.12], [1, '#000', 0.45]].forEach(([o, c, a]) => lg.append(svg('stop', { offset: o, 'stop-color': c, 'stop-opacity': a })));
    defs.append(lg);
    s.append(defs, svg('path', { d: 'M22 222V22h276v200M10 222h24M286 222h24M22 206h276', class: 'bar' }));
    const CUTS = [
      'M-10 40L-6 58C-14 62-15 68-13 80C-10 90-12 96-16 112L-24 196Q0 204 24 196L16 112C12 96 10 90 13 80C15 68 14 62 6 58L10 40L7 40L2 60Q0 63-2 60L-7 40z',
      'M-9 38C-10 48-15 54-16 62Q-8 68 0 62Q8 68 16 62C15 54 10 48 9 38L6 38Q6 52 0 56Q-6 52-6 38zM-16 62C-12 74-12 84-14 94L-20 200Q-2 194 22 188L14 94C12 84 12 74 16 62Q8 70 0 64Q-8 70-16 62z',
      'M-8 40L-15 60Q0 70 15 60L8 40L5 40L8 56Q0 60-8 56L-5 40zM-15 60C-11 76-11 84-12 92L-26 184Q-12 192 0 184Q12 192 26 184L12 92C11 84 11 76 15 60Q0 70-15 60z',
    ];
    for (let i = 0; i < 8; i++) {
      const g = svg('g', { transform: `translate(${48 + i * 32} 0)` });
      const sway = svg('g', { class: 'gown', style: `animation-delay:${-i * 0.7}s` });
      const cut = CUTS[i % CUTS.length];
      sway.append(svg('path', { d: 'M0 30V24C0 19 5 19 5 15.5A4 4 0 00-3 14M-13 41L0 30L13 41', class: 'hang' }), svg('path', { d: cut, fill: colors[i % colors.length] }), svg('path', { d: cut, fill: 'url(#fold)' }));
      g.append(sway);
      s.append(g);
    }
    return s;
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').textContent = `${day} / ${MONTHS[m - 1]} / ${y}`;
    $('dresskod').hidden = !d.dress;
    if (d.dress && d.colors.length) $('sws').after(rack(d.colors));
    if (!d.schedule.length) {
      $('dastur').hidden = true;
      if (d.dress) document.querySelector('#nav [href="#dastur"]').setAttribute('href', '#dresskod');
    }
    icons();
  }
  function icons() {
    document.querySelectorAll('.tl > div').forEach((row) => {
      const text = row.querySelector('dd').textContent;
      const ic = svg('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true' });
      ic.append(svg('path', { d: ICONS.find(([re]) => re.test(text))[1] }));
      const c = el('span', 'ic');
      c.append(ic);
      row.prepend(c);
    });
  }
  window.Bloom = { build, finish, icons };
})();
