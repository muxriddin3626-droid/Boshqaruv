// "Oltin kalit": bosilganda kalit ko'tarilib, qulfga kiradi va buraladi; teshikdan nur chiqib, ichkaridagi qandilli zal ochiladi.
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
  const line = () => el('i', 'kt-bezak');
  const swag = () => {
    const g = el('i', 'kt-marjon');
    g.setAttribute('aria-hidden', 'true');
    return g;
  };
  function names(d) {
    const h = el('div', 'kt-ism2');
    h.translate = false;
    h.style.setProperty('--n', Math.max(d.groom.length, d.bride.length, 6));
    h.append(el('span', '', d.groom), el('b', '', '&'), el('span', '', d.bride));
    return h;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.kalit = '';
    root.dataset.hold = 4700;
    const box = el('span', 'kt-qulf');
    box.append(el('i', 'kt-lavha'));
    box.insertAdjacentHTML('beforeend', '<svg class="kt-teshik" viewBox="0 0 40 80" aria-hidden="true"><path class="kt-lab" d="M20 3a16 16 0 0 1 9 29l6 42a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3l6-42A16 16 0 0 1 20 3z"/><path class="kt-ich2" d="M20 7a12 12 0 0 1 6 22l5 43H9l5-43A12 12 0 0 1 20 7z"/></svg>'); // o'zgarmas chizma
    const key = el('span', 'kt-kalit');
    const turn = el('span', 'kt-bur');
    for (let i = 0; i < 7; i++) { // qatlamlar kalitga qalinlik beradi
      const l = el('i');
      l.style.setProperty('--z', `${i - 3}px`);
      turn.append(l);
    }
    key.append(turn);
    box.append(key);
    $('cover').prepend(box, el('span', 'kt-nur'));

    const hero = document.querySelector('.hero');
    const pic = hero.querySelector('.pic');
    $('heroImg').remove();
    const lamp = el('i', 'kt-qandil');
    for (const c of ['a', 'b', 'c', 'd']) lamp.append(el('i', `kt-sham ${c}`));
    pic.append(lamp);
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));

    const wel = document.querySelector('.welcome');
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
      wel.after(s);
    }
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').textContent = `${day} / ${MONTHS[m - 1].toLowerCase()} / ${y}`;
    $('heroDate').before(line());
    document.querySelectorAll('.silk h2, #dressBox h3, #anketa h2').forEach((h) => h.after(line()));
    $('manzil').before(swag());
    $('anketa').before(swag());
    const p = el('i', 'kt-liboslar rv');
    p.setAttribute('aria-hidden', 'true');
    $('dressBox').append(p);
    const end = document.querySelector('.final');
    end.append(names(d), el('i', 'kt-yotgan rv'));
    end.querySelector('.kt-ism2').classList.add('rv');
  }
  window.Kalit = { build, finish };
})();
