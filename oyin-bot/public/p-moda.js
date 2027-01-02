// "Moda bellashuvi" ekrani: qizchani kiyintirish. Umumiy qismi korik.js da, jonli 3D modeli moda3.js da.
import { contest } from './korik.js';
import { mirror, strip } from './jonli.js';
import { catwalk, model3 } from './moda3.js';
import { doll, COLORS, NAMES, hairColors } from './doll.js';

export const quiet = true;
export const clock = true;
const roll = (n) => Math.floor(Math.random() * n);

const live = mirror({
  name: 'moda-view', label: 'Podiumdagi model', ratio: 0.86, frame: 'runway', snap: [260, 440], turn: 90,
  flat: (look) => doll(look),
  build: (w3) => catwalk(w3.T, w3, { size: devicePixelRatio > 1.5 && (navigator.deviceMemory || 4) >= 3 ? 1024 : 768 }),
  options: { fov: 30, area: 11, soft: 1024, sharp: 1, most: 1.8, more: model3 },
  say: ['Voy, zoʻr! 😍', 'Menga yarashdi!', 'Juda chiroyli ✨', 'Buni yechmayman 😄', 'Shunisi yoqdi! 💕', 'Podiumga tayyorman!'],
  noise: { hair: 'dryer', dress: 'card', shoes: 'take', head: 'sparkle', extra: 'sparkle' },
});
const SHEET = { hair: 8, dress: 8, shoes: 5, head: 7, extra: 8 };

export const { how, hint, effects, tick, render } = contest({
  draw: doll,
  tabs: [
    ['hair', '💇‍♀️', 'Soch', 0, 1],
    ['dress', '👗', 'Kiyim', 2, 3],
    ['shoes', '👠', 'Oyoq kiyim', 4, 5],
    ['head', '👒', 'Bosh kiyim', 6, null],
    ['extra', '👜', 'Qoʻshimcha', 7, null],
  ],
  NAMES,
  colors: (key, look) => (key === 'hair' ? hairColors(look[0]) : COLORS),
  first: (was) => [...(was ? was.slice(0, 2) : [roll(7), roll(5)]), 3, roll(6), 0, 6, 0, 0],
  tab: 1,
  cls: 'salon podium',
  live,
  art: (key, k) => ((key === 'head' || key === 'extra') && !k ? '<b class="none">🚫</b>' : strip(`md-${key}-1`, SHEET[key], k)),
  own: 'Sizning modelingiz',
  who: 'model',
  pick: 'Mavzuga eng mos va chiroylisini bosing',
  go: '✨ Tayyor, sahnaga!',
});
