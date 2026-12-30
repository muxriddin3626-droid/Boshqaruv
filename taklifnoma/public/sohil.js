// "Moviy sohil": lenta yechiladi, konvert qopqog'i ko'tariladi, ichidan dengiz manzarali taklifnoma chiqadi. Rasmlar public/img/so-*.webp.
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
  const an = (e, frames, dur, delay = 0, easing = 'cubic-bezier(.55,.05,.25,1)') => e.animate(frames, { duration: dur, delay, easing, fill: 'both' });
  const BELGI = ['limon', 'guldasta', 'dasturxon', 'tort', 'fonus', 'qayiq'];

  // Qo'lda yirtilgan qog'oz cheti
  function yirtiq(n, q) {
    const p = [];
    const j = () => (Math.random() * q).toFixed(2);
    for (let i = 0; i < n; i++) p.push(`${((i / n) * 100).toFixed(1)}% ${j()}%`);
    for (let i = 0; i < n * 1.6; i++) p.push(`${100 - j()}% ${((i / (n * 1.6)) * 100).toFixed(1)}%`);
    for (let i = n; i > 0; i--) p.push(`${((i / n) * 100).toFixed(1)}% ${100 - j()}%`);
    for (let i = n * 1.6; i > 0; i--) p.push(`${j()}% ${((i / (n * 1.6)) * 100).toFixed(1)}%`);
    return `polygon(${p.join(',')})`;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.sohil = '';
    root.dataset.hold = 3300;
    const cover = $('cover');
    cover.querySelectorAll('.half').forEach((h) => h.remove());
    const zarf = el('span', 'so-zarf');
    const ich = el('i', 'so-ich'), tana = el('i', 'so-tana'), qop = el('span', 'so-qop'), old = el('i', 'so-old'), orqa = el('i', 'so-orqa');
    qop.append(old, orqa);
    const soya = el('i', 'so-soya');
    const lt = el('i', 'so-lenta t'), lp = el('i', 'so-lenta p'), bant = el('i', 'so-bant');
    zarf.append(ich, soya, tana, qop, lp, lt, bant);
    cover.prepend(zarf);
    cover.querySelector('.cv').prepend(el('span', 'so-taklif', "Nikoh to'yiga taklifnoma"));
    cover.addEventListener('click', () => {
      if (calm()) return an(cover, [{ opacity: 1 }, { opacity: 0 }], 300);
      an(bant, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.08,.94)', opacity: 1, offset: 0.25 }, { transform: 'scale(.22,.6)', opacity: 1, offset: 0.85 }, { transform: 'scale(.05,.4)', opacity: 0 }], 850);
      an(lt, [{ transform: 'none' }, { transform: 'translateY(-105%) rotate(4deg)' }], 850, 700, 'cubic-bezier(.6,0,.9,.6)');
      an(lp, [{ transform: 'none' }, { transform: 'translateY(105%) rotate(-3deg)' }], 850, 760, 'cubic-bezier(.6,0,.9,.6)');
      an(qop, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(180deg)' }], 1500, 1250, 'cubic-bezier(.5,0,.35,1)');
      an(soya, [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0.25 }], 1500, 1250);
      an(ich, [{ opacity: 1 }, { opacity: 0 }], 900, 1850);
      an(tana, [{ transform: 'none' }, { transform: 'translateY(103%)' }], 1500, 2350, 'cubic-bezier(.6,0,.4,1)');
      an(qop.parentElement, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], 1500, 2450);
    }, { once: true });

    const hero = document.querySelector('.hero');
    $('heroImg').remove();
    hero.querySelector('.pic').append(bezak('so-fon'));
    const txt = hero.querySelector('.hero-txt');
    const q = bezak('so-qogoz');
    q.style.clipPath = yirtiq(20, 2.4);
    hero.append(bezak('so-karta'), bezak('so-novda'));
    hero.querySelector('.so-karta').append(q);
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    txt.append(el('p', 'so-joy', d.venue));

    const wel = document.querySelector('.welcome');
    if (d.photo) {
      const s = el('section', 'silk so-suratli');
      const f = el('div', 'so-surat rv');
      const i = el('img');
      i.src = d.photo;
      i.alt = Events.alt(d);
      f.append(i);
      s.append(f);
      wel.after(s);
    }
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    const oy = Kino.MONTHS[m - 1];
    const hd = $('heroDate');
    hd.replaceChildren(el('span', '', oy), el('b', '', day), el('span', '', y));

    // Sanoq gulli koshin ramka ichida
    const box = el('div', 'so-ramka');
    box.append($('cdLabel'), $('cd'));
    $('cdBox').append(box);

    document.querySelector('.welcome').prepend(bezak('so-bulut'));
    const joy = $('manzil');
    joy.prepend(bezak('so-favvora'));
    joy.append(bezak('so-qishloq'));
    document.querySelector('.card').prepend(bezak('so-hoshiya'));

    const tl = $('tl');
    if (tl.children.length) {
      tl.classList.remove('rv');
      tl.classList.add('so-kun');
      const n = tl.children.length;
      [...tl.children].forEach((r, i) => {
        r.classList.add('rv');
        // Oxirgi band - fonus, oldingilari tartib bilan
        const b = bezak('so-belgi');
        b.style.backgroundImage = `url(/img/so-${n > 1 && i === n - 1 ? 'fonus' : BELGI[i % BELGI.length]}.webp)`;
        r.append(b);
      });
      tl.before(bezak('so-yurak rv'));
    }
    $('dressBox').prepend(bezak('so-koshin'));
    $('dressBox').querySelector('h3').after(bezak('so-kiyim rv'));
    const end = document.querySelector('.final');
    end.append(bezak('so-qayiq rv'), names(d));
    end.querySelector('.gp-ism').classList.add('rv');
    end.append(bezak('so-dengiz'));
  }
  window.Sohil = { build, finish };
})();
