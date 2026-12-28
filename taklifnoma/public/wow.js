// 3D dizaynlar: ochilish sahnasi video (video/<id>.webm|mp4), oxirgi kadri bosh sahifaning foni bo'ladi.
// Sahnalar tools/wow3d.py da yasalgan; matn joyi va ranglari designs.css da.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const LEN = 2000; // video uzunligi, ms
  const two = (n) => String(n).padStart(2, '0');

  function build(d) {
    const own = THEMES[d.theme].moon && d.photo && d.photoCut; // mijoz dalada o'zi turadi: video ham juftliksiz
    const root = document.documentElement;
    const still = (k) => `/img/wow-${d.theme}-${k}.webp`;
    root.dataset.wow = '';
    root.dataset.hold = LEN + 150;
    root.style.setProperty('--first', `url(${still(0)})`);
    root.style.setProperty('--last', `url(${own ? '/img/tolinoy-bosh.webp' : still(1)})`);

    const cover = $('cover');
    const v = el('video', 'wv');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', poster: still(0), tabIndex: -1 });
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    for (const [ext, type] of [['mp4', 'video/mp4'], ['webm', 'video/webm']]) {
      const s = el('source');
      s.src = `/video/${d.theme}${own ? '-bosh' : ''}.${ext}`;
      s.type = type;
      v.append(s);
    }
    cover.prepend(el('span', 'wl'), v);
    // Video ochilmasa (eski telefon, tejash rejimi), oxirgi kadr asta ko'rinadi
    const plain = () => cover.classList.add('plain');
    cover.addEventListener('click', () => {
      const p = matchMedia('(prefers-reduced-motion:reduce)').matches ? null : v.play();
      if (p) p.catch(plain);
      else plain();
      setTimeout(() => v.currentTime < 0.05 && plain(), 700);
    }, { once: true });

    const h1 = document.querySelector('.hero h1');
    h1.removeAttribute('data-t');
    h1.style.setProperty('--n', Math.max(6, d.groom.length, d.bride.length));
    h1.replaceChildren(el('span', '', d.groom), el('small', '', '&'), el('span', '', d.bride));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    $('heroImg').src = own ? '/img/tolinoy-bosh.webp' : still(1);
    if (d.cut && THEMES[d.theme].cut === 'ramka') $('title').before(el('div', 'ph rv'));
    if (d.photo && !THEMES[d.theme].slot && !THEMES[d.theme].moon) {
      const f = el('div', 'ph rv');
      const i = el('img');
      i.src = d.photo;
      i.alt = `${d.groom}, ${d.bride}`;
      f.append(i);
      $('title').before(f);
    }
    const end = document.querySelector('.final');
    end.prepend(el('p', 'caps rv', 'Sizning ishtirokingiz'), el('p', 'we rv', 'Biz uchun'), el('p', 'caps rv', "eng muhim sovg'a!"));
  }

  // Gulli ravoq: orqada ipak va gullar, oldida och rangli ravoqda matn
  function arch(box, flowers, inside) {
    const w = el('div', 'gr');
    const f = el('img', 'gr-f');
    f.src = `/img/${flowers}.webp`;
    f.alt = '';
    f.loading = 'lazy';
    const a = el('div', 'gr-a');
    a.append(...inside);
    w.append(f, a);
    box.prepend(w);
  }
  function arches(y, m, day, time) {
    const root = document.documentElement;
    root.dataset.arch = '';
    $('heroDate').textContent = `${two(day)} / ${Kino.MONTHS[m - 1].toLowerCase()} / ${y}`;
    $('heroDate').after(el('p', 'down', 'Pastga suring'));
    const ph = document.querySelector('.ph');
    arch(document.querySelector('.welcome'), 'gul-pushti', [...(ph ? [ph] : []), $('title'), $('welcome')]);
    const ank = $('anketa');
    arch(ank, 'gul-bordo', [...ank.children]);
    const zal = el('div', 'zal');
    const day7 = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'][new Date(Date.UTC(y, m - 1, day)).getUTCDay()];
    const big = el('p', 'zal-d rv');
    big.append(el('span', '', two(day)), el('span', '', two(m)), el('span', '', String(y).slice(2)));
    zal.append(el('p', 'caps rv', day7), big, el('p', 'caps rv', `Soat ${time}`));
    $('manzil').prepend(zal);
  }

  // Oltin tirqishdan asta chiqib keladigan polaroid rasm, ostida manzil va sanoq
  function slot(d) {
    document.documentElement.dataset.slot = '';
    const h1 = document.querySelector('.hero h1');
    h1.style.setProperty('--tn', Math.max(12, d.groom.length + d.bride.length + 3));
    const box = el('div', 'slot');
    const feed = el('div', 'feed');
    const pola = el('div', 'pola');
    const i = el('img');
    i.src = d.photo || '/img/bantik-juft.webp';
    i.alt = d.photo ? `${d.groom}, ${d.bride}` : '';
    pola.append(i, $('heroDate'));
    feed.append(pola);
    box.append(el('i', 'bar'), feed);
    const under = el('div', 'under');
    $('cdBox').classList.remove('rv');
    under.append(el('p', 'sv', d.venue), $('cdBox'));
    h1.after(box, under);
  }

  // Tog' ortidan ko'tariladigan oy: osmon (heroImg), oy, oldingi qatlam. Ismlar oy ostida chiqadi
  function moon(d, y, m, day) {
    document.documentElement.dataset.moon = '';
    document.querySelector('.hero h1').style.setProperty('--tn', Math.max(13, d.groom.length + d.bride.length + 3));
    $('heroDate').textContent = `${two(day)}  |  ${two(m)}  |  ${y}`;
    const pic = document.querySelector('.hero .pic');
    for (const [cls, src] of [['oy', 'oy-tolin'], ['old', d.photoCut ? 'oy-old-bosh' : 'oy-old']]) {
      const i = el('img', cls);
      i.src = `/img/${src}.webp`;
      i.alt = '';
      pic.append(i);
    }
    if (d.photo && d.photoCut) {
      Dala.compose(d.photo).then(({ front, full }) => {
        front.className = 'old biz';
        front.setAttribute('role', 'img');
        front.setAttribute('aria-label', `${d.groom}, ${d.bride}`);
        pic.append(front);
        full.toBlob((b) => document.documentElement.style.setProperty('--last', `url(${URL.createObjectURL(b)})`), 'image/jpeg', 0.88);
      }).catch(() => {});
    }
    const face = d.photoCut ? '' : d.photo; // orqa foni olinmagan surat dalaga emas, oval ramkaga tushadi
    const oval = el('div', 'oval rv');
    const p = el('img');
    p.src = face || '/img/boshoq.webp';
    p.alt = face ? `${d.groom}, ${d.bride}` : '';
    oval.append(p);
    $('welcome').after(oval);
    const trio = el('div', 'trio rv');
    trio.append(el('i'), el('i'), el('i'));
    $('dressBox').before(trio);
    document.querySelector('.final').append(el('p', 'mg rv', `${[...d.groom][0]}&${[...d.bride][0]}`.toUpperCase()));
    document.querySelector('.mg').translate = false;
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').textContent = `${two(day)} · ${two(m)} · ${y}`;
    $('days').hidden = true;
    $('cdBox').after(Kino.calendar(y, m, day, d.time));
    Bloom.icons();
    if (THEMES[d.theme].slot) slot(d);
    if (THEMES[d.theme].moon) moon(d, y, m, day);
    if (THEMES[d.theme].arch) arches(y, m, day, d.time);
  }
  window.Wow = { build, finish };
})();
