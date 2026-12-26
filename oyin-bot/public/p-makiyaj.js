// "Makiyaj saloni" ekrani: mijozga makiyaj qilish. Umumiy qismi korik.js da.
import { contest } from './korik.js';
import { face, NAMES, SHADOWS, LIPS, CHEEKS, NAILS, hairColors } from './yuzcha.js';

export const quiet = true;
export const clock = true;
const PAINT = { shadow: SHADOWS, lips: LIPS, cheek: CHEEKS, nails: NAILS };
const roll = (n) => Math.floor(Math.random() * n);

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
  who: 'makiyaj',
  own: 'Sizning ishingiz',
  pick: 'Mijoz soʻraganiga eng mos va chiroylisini bosing',
  go: '✨ Tayyor, koʻrsataman!',
});
