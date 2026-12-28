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
    const root = document.documentElement;
    const still = (k) => `/img/wow-${d.theme}-${k}.webp`;
    root.dataset.wow = '';
    root.dataset.hold = LEN + 150;
    root.style.setProperty('--first', `url(${still(0)})`);
    root.style.setProperty('--last', `url(${still(1)})`);

    const cover = $('cover');
    const v = el('video', 'wv');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', poster: still(0), tabIndex: -1 });
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    for (const [ext, type] of [['mp4', 'video/mp4'], ['webm', 'video/webm']]) {
      const s = el('source');
      s.src = `/video/${d.theme}.${ext}`;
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
    $('heroImg').src = still(1);
    if (d.photo) {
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

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').textContent = `${two(day)} · ${two(m)} · ${y}`;
    $('days').hidden = true;
    $('cdBox').after(Kino.calendar(y, m, day, d.time));
    Bloom.icons();
  }
  window.Wow = { build, finish };
})();
