// "Makiyaj saloni" ekrani: mijozga makiyaj qilish. Umumiy qismi korik.js da.
import { contest } from './korik.js';
import { make } from './table.js';
import { sound } from './fx.js';
import { stage3 } from './hajm.js';
import { face3, bust } from './salon3.js';
import { face, NAMES, SHADOWS, LIPS, CHEEKS, NAILS, hairColors } from './yuzcha.js';

export const quiet = true;
export const clock = true;
const PAINT = { shadow: SHADOWS, lips: LIPS, cheek: CHEEKS, nails: NAILS };
const roll = (n) => Math.floor(Math.random() * n);

// ---------- Jonli ko'zgu ----------
const SAY = ['Voy, zoʻr! 😍', 'Menga yarashdi!', 'Juda chiroyli ✨', 'Oʻzimni tanimadim 😄', 'Shunisi yoqdi! 💕', 'Ana endi gap yoʻq!'];
const NOISE = { shadow: 'brush', cheek: 'brush', lash: 'brush', lips: 'brush', nails: 'brush', hair: 'dryer', ear: 'sparkle', decor: 'sparkle' };
let my = null; // { box, bust, shown, key }
const album = new Map(); // tayyor suratlar: look + mijoz -> canvas

function room() {
  if (my) return my;
  const me = { bust: null, shown: '', wants: null };
  const el = stage3('salon-view', 'Koʻzgudagi mijoz', 0.98, (ctx, w, h, now, w3) => {
    if (!w3 || !me.bust) {
      if (me.wants && !me.flat.firstChild) me.flat.innerHTML = face(me.wants.look, { theme: me.wants.theme }); // 3D uzilib qoldi
      return;
    }
    if (me.flat.firstChild) me.flat.replaceChildren();
    // Mijoz sekin qimirlaydi: soniyasiga 30 ga yaqin kadr yetadi, telefon qizimaydi.
    if (now - (me.last || 0) < 28) return;
    me.last = now;
    me.bust.frame(now);
    w3.render(w, h);
  }, (w3) => {
    me.bust = bust(w3.T, w3, { size: devicePixelRatio > 1.5 && (navigator.deviceMemory || 4) >= 3 ? 2048 : 1024 });
    me.shown = '';
    if (me.wants) dressUp(me);
    if (me.queue?.length) snap(me);
  }, { fov: 30, area: 2.6, soft: 1024, sharp: 1, most: 1.8, more: face3 });
  me.el = el;
  me.box = make('div', 'mirror3');
  me.flat = make('div', 'flat');
  me.say = make('p', 'says');
  me.say.hidden = true;
  const frame = make('div', 'glass');
  frame.append(me.flat, el.box);
  me.box.append(frame, bulbs(), me.say);
  // Barmoq bilan surib, mijozni ikki tomondan ko'rish mumkin.
  let from = null;
  el.addEventListener('pointerdown', (e) => {
    from = e.clientX;
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (from === null) return;
    me.bust?.turn((from - e.clientX) / 130);
    from = e.clientX;
  });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => (from = null));
  return (my = me);
}
function bulbs() {
  const all = make('div', 'bulbs');
  for (let k = 0; k < 14; k++) all.append(make('i', k % 2 ? 'b' : ''));
  return all;
}
function dressUp(me) {
  const { look, key, theme, proud } = me.wants;
  if (!me.bust) return;
  me.bust.proud(proud);
  // Mijoz avval butun ko'rinadi, bo'lim yoki rang tanlangach kamera yaqinlashadi.
  me.bust.focus(proud || me.wants.first ? 'all' : key);
  const now = `${theme}:${look}`;
  if (me.shown === now) return;
  const same = me.shown.startsWith(`${theme}:`);
  me.shown = now;
  me.bust.wear(look, theme, same ? key : null);
}
let hush;
function speak(me) {
  clearTimeout(hush);
  hush = setTimeout(() => {
    me.say.textContent = SAY[roll(SAY.length)];
    me.say.hidden = false;
    sound('sparkle');
    hush = setTimeout(() => (me.say.hidden = true), 1700);
  }, 1300);
}
// Suratlar birma-bir olinadi, ekran qotib qolmaydi.
function snap(me) {
  const next = me.queue?.shift();
  if (!next) {
    me.busy = false;
    return;
  }
  me.busy = true;
  setTimeout(() => {
    if (me.bust && me.el.w3) {
      try {
        const c = album.get(next.key) || me.bust.photo(next.look, next.theme, 300, 330);
        me.shown = '';
        album.set(next.key, c);
        if (album.size > 40) album.delete(album.keys().next().value);
        next.put(c);
      } catch {
        // rasm o'rnida tekis ko'rinish qoladi
      }
    }
    snap(me);
  }, 30);
}
const live = {
  mirror(look, key, g, proud = false) {
    const me = room();
    const was = me.wants;
    const at = `${g.id}${g.q}`;
    const first = !proud && (me.at !== at || (was.first && was.key === key && was.look === look));
    me.at = at;
    me.wants = { look, key, theme: g.theme, proud, first };
    if (was && !proud && !first && was.theme === g.theme && was.look !== look) {
      sound(NOISE[key] || 'pop');
      speak(me);
    }
    if (!me.el.w3) me.flat.innerHTML = face(look, { theme: g.theme });
    dressUp(me);
    requestAnimationFrame(() => me.el.run());
    return me.box;
  },
  photo(look, g) {
    const me = room();
    const pic = make('div', 'shot', face(look, { theme: g.theme }));
    const key = `${g.theme}:${look}`;
    const put = (c) => {
      // Bitta canvas bir joyda turadi: nusxasi qo'yiladi.
      const x = document.createElement('canvas');
      [x.width, x.height] = [c.width, c.height];
      x.getContext('2d').drawImage(c, 0, 0);
      pic.replaceChildren(x);
    };
    if (album.has(key)) put(album.get(key));
    else {
      (me.queue ||= []).push({ key, look, theme: g.theme, put });
      if (!me.busy && me.bust) snap(me);
    }
    return pic;
  },
};

// Tugmalardagi rasmlar: lab bo'yog'i, lak shishasi, soya qutichasi.
const bottle = (c) => `<svg viewBox="0 0 48 64" aria-hidden="true"><path d="M17 3h14l2 28H15z" fill="#2b1d2b"/><path d="M20 5h3l-1 24h-3z" fill="#fff" opacity=".35"/><path d="M15 31h18q8 5 8 14v10q0 7-7 7H14q-7 0-7-7V45q0-9 8-14z" fill="${c}"/><path d="M13 42q1-5 6-7v22q-6 0-6-4z" fill="#fff" opacity=".5"/><path d="M15 31h18v4H15z" fill="#e8b85a"/></svg>`;
const stick = (c) => `<svg viewBox="0 0 48 64" aria-hidden="true"><path d="M17 31V13q0-3 3-5l8-6q3-1 3 3v26z" fill="${c}"/><path d="M20 30V14l5-4v20z" fill="#fff" opacity=".38"/><path d="M15 28h18v10H15z" fill="#f0c46a"/><path d="M12 37h24v25H12z" fill="#2b1d2b"/><path d="M16 37h4v25h-4z" fill="#fff" opacity=".25"/></svg>`;
const THINGS = { lash: ['kiprik', 4], hair: ['soch', 8], ear: ['sirga', 6], decor: ['bezak', 7] };
function art(key, k, color) {
  if (key === 'lips') return stick(color);
  if (key === 'nails') return bottle(color);
  const t = THINGS[key];
  return t && `<i class="mk" style="background-image:url(img/mk-${t[0]}-1.jpg);background-size:${t[1] * 100}% 100%;background-position:${(k / (t[1] - 1)) * 100}% 0"></i>`;
}

export const { how, hint, effects, tick, render } = contest({
  draw: (look, opts, g) => face(look, { ...opts, theme: g.theme }),
  tabs: [
    ['shadow', '🎨', 'Koʻz soyasi', 0, null],
    ['lash', '👁', 'Kiprik', 1, null, '84 92 66 76'],
    ['lips', '👄', 'Lab', 2, null],
    ['cheek', '☺️', 'Yonoq', 3, null],
    ['nails', '💅', 'Tirnoq', 4, null],
    ['hair', '💇‍♀️', 'Soch', 5, 6],
    ['ear', '💎', 'Sirgʻa', 7, null, '40 130 80 100'],
    ['decor', '👑', 'Bezak', 8, null, '50 -10 200 210'],
  ],
  NAMES,
  swatch: Object.keys(PAINT),
  colors: (key, look) => PAINT[key] || hairColors(look[5]),
  first: () => [0, 0, 0, 0, 0, 0, roll(4), 0, 0],
  cls: 'salon',
  live,
  art,
  who: 'makiyaj',
  own: 'Sizning ishingiz',
  pick: 'Mijoz soʻraganiga eng mos va chiroylisini bosing',
  go: '✨ Tayyor, koʻrsataman!',
});
