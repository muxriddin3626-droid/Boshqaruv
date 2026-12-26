// "Moda bellashuvi" ekrani: qizchani kiyintirish. Umumiy qismi korik.js da.
import { contest } from './korik.js';
import { doll, COLORS, NAMES, hairColors } from './doll.js';

export const quiet = true;
export const clock = true;
const roll = (n) => Math.floor(Math.random() * n);

export const { how, hint, effects, tick, render } = contest({
  draw: doll,
  tabs: [
    ['hair', '💇‍♀️', 'Soch', 0, 1, '38 -4 124 134'],
    ['dress', '👗', 'Kiyim', 2, 3, '14 112 172 262'],
    ['shoes', '👠', 'Oyoq kiyim', 4, 5, '58 304 84 74'],
    ['head', '👒', 'Bosh kiyim', 6, null, '34 -2 132 116'],
    ['extra', '👜', 'Qoʻshimcha', 7, null, '30 0 172 240'],
  ],
  NAMES,
  colors: (key, look) => (key === 'hair' ? hairColors(look[0]) : COLORS),
  first: (was) => [...(was ? was.slice(0, 2) : [roll(7), roll(5)]), 3, roll(6), 0, 6, 0, 0],
  tab: 1,
  own: 'Sizning qizchangiz',
  pick: 'Mavzuga eng mos va chiroylisini bosing',
  go: '✨ Tayyor, sahnaga!',
});
