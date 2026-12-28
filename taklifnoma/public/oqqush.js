// "Oqqush": ikki oqqushli bo'rtma eshik ochiladi; ichida toshli qog'oz joyida turadi, yozuvlar uning ustida almashadi.
// Qog'ozning ikki nusxasi bor: pastdagisi fon, ustidagisi faqat tepa va pastki chetini yopadi (matn o'sha yerda yo'qoladi).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const MONTHS = Kino.MONTHS;
  const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

  function sheet(cls) {
    const z = el('div', `qz ${cls}`);
    z.setAttribute('aria-hidden', 'true');
    const s = el('div', 'qs');
    s.append(el('i', 'qog'), el('i', 'tamga'));
    z.append(s);
    return z;
  }
  function names(d) {
    const h = el('div', 'juft');
    h.translate = false;
    h.style.setProperty('--n', Math.max(6, d.groom.length, d.bride.length));
    h.innerHTML = '<svg viewBox="0 0 300 60" aria-hidden="true"><path pathLength="1" d="M4 34c40-20 78-14 104 0s34 14 26-2c-10-20-32 4-6 14M296 26c-40 20-78 14-104 0s-34-14-26 2c10 20 32-4 6-14"/></svg>'; // o'zgarmas chizma
    h.prepend(el('span', 'a', d.groom));
    h.append(el('b', '', '&'), el('span', 'b', d.bride));
    return h;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.swan = '';
    root.dataset.hold = 2300;
    const cover = $('cover');
    for (const side of ['r', 'l']) {
      const e = el('span', `esh ${side}`);
      const b = el('span', 'bet');
      b.append(el('i', 'rasm'), el('i', 'shu'));
      e.append(b);
      if (side === 'l') e.append(el('i', 'muhr'));
      cover.prepend(e);
    }
    document.body.prepend(sheet('ost'), sheet('ust'));

    const h1 = document.querySelector('.hero h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    if (d.photo || d.cut) {
      const s = el('section', 'silk rasmi');
      const f = el('div', 'ph rv');
      if (d.photo) {
        const i = el('img');
        i.src = d.photo;
        i.alt = `${d.groom}, ${d.bride}`;
        f.append(i);
      }
      s.append(f);
      document.querySelector('.welcome').after(s);
    }
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').textContent = `${day} / ${MONTHS[m - 1].toLowerCase()} / ${y}`;
    $('heroDate').after(el('p', 'down', 'Pastga suring'));
    $('days').hidden = true;

    // Sana va sanoq alohida sahifa bo'ladi: sadaf taxtachalar
    const s = el('section', 'silk sana');
    const big = el('div', 'sadaf katta rv');
    big.append(el('b', '', day), el('span', '', MONTHS[m - 1]), el('span', '', y));
    const row = el('div', 'juftlik rv');
    const w = el('div', 'sadaf', null);
    w.append(el('span', '', DAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()]));
    const t = el('div', 'sadaf');
    t.append(el('span', '', d.time));
    row.append(w, t);
    s.append(el('h2', 'rv', 'Sana'), big, row);
    const c = el('section', 'silk sanoq');
    for (const e of $('cd').children) e.classList.add('sadaf');
    c.append($('cdBox'));
    (document.querySelector('.rasmi') || document.querySelector('.welcome')).after(s, c);

    const end = document.querySelector('.final');
    end.append(names(d));
    end.lastChild.classList.add('rv');
  }
  window.Oqqush = { build, finish };
})();
