// "Makiyaj saloni" ekrani: mijozga makiyaj qilish. Umumiy qismi korik.js da.
import { contest } from './korik.js';
import { mirror, strip } from './jonli.js';
import { face3, bust } from './salon3.js';
import { face, NAMES, SHADOWS, LIPS, CHEEKS, NAILS, hairColors } from './yuzcha.js';

export const quiet = true;
export const clock = true;
const PAINT = { shadow: SHADOWS, lips: LIPS, cheek: CHEEKS, nails: NAILS };
const roll = (n) => Math.floor(Math.random() * n);

const live = mirror({
  name: 'salon-view', label: 'Koʻzgudagi mijoz', ratio: 0.98, frame: 'salon-glass', snap: [300, 330],
  flat: (look, g) => face(look, { theme: g.theme }),
  build: (w3) => bust(w3.T, w3, { size: devicePixelRatio > 1.5 && (navigator.deviceMemory || 4) >= 3 ? 2048 : 1024 }),
  options: { fov: 30, area: 2.6, soft: 1024, sharp: 1, most: 1.8, more: face3 },
  say: ['Voy, zoʻr! 😍', 'Menga yarashdi!', 'Juda chiroyli ✨', 'Oʻzimni tanimadim 😄', 'Shunisi yoqdi! 💕', 'Ana endi gap yoʻq!'],
  noise: { shadow: 'brush', cheek: 'brush', lash: 'brush', lips: 'brush', nails: 'brush', hair: 'dryer', ear: 'sparkle', decor: 'sparkle' },
});

// Tugmalardagi rasmlar: lab bo'yog'i, lak shishasi, soya qutichasi.
const bottle = (c) => `<svg viewBox="0 0 48 64" aria-hidden="true"><path d="M17 3h14l2 28H15z" fill="#2b1d2b"/><path d="M20 5h3l-1 24h-3z" fill="#fff" opacity=".35"/><path d="M15 31h18q8 5 8 14v10q0 7-7 7H14q-7 0-7-7V45q0-9 8-14z" fill="${c}"/><path d="M13 42q1-5 6-7v22q-6 0-6-4z" fill="#fff" opacity=".5"/><path d="M15 31h18v4H15z" fill="#e8b85a"/></svg>`;
const stick = (c) => `<svg viewBox="0 0 48 64" aria-hidden="true"><path d="M17 31V13q0-3 3-5l8-6q3-1 3 3v26z" fill="${c}"/><path d="M20 30V14l5-4v20z" fill="#fff" opacity=".38"/><path d="M15 28h18v10H15z" fill="#f0c46a"/><path d="M12 37h24v25H12z" fill="#2b1d2b"/><path d="M16 37h4v25h-4z" fill="#fff" opacity=".25"/></svg>`;
const THINGS = { lash: ['kiprik', 4], hair: ['soch', 8], ear: ['sirga', 6], decor: ['bezak', 7] };
function art(key, k, color) {
  if (key === 'lips') return stick(color);
  if (key === 'nails') return bottle(color);
  const t = THINGS[key];
  return t && strip(`mk-${t[0]}-1`, t[1], k);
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
