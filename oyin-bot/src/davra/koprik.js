// Ko'prik: ikki kishi bir jamoa. Har biri o'z qirg'og'idan taxta qo'yadi, daryo o'rtasida uchrashadi.
// Yurish: "p<joy>" - taxta tushgan payti (0-1000, 500 - aynan o'rtasi). Yuraklar ikkalasiga umumiy.
const LIMIT = 90000;
const PLANKS = 6; // har tomonda
const HEARTS = 5;
const [EXACT, HOLD] = [45, 190]; // shuncha adashsa: aynan joyida / qiyshiq, lekin turadi

const start = (id, n) => ({ n, laid: Array.from({ length: n }, () => []), hearts: HEARTS, last: null, turns: 0, step: 0, over: null });
const waiting = (s) => (s.over ? [] : s.laid.map((_, i) => i).filter((i) => s.laid[i].length < PLANKS));
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || (/^p\d{1,4}$/.test(id) && Number(id.slice(1)) <= 1000));

function apply(s, i, id) {
  if (id === '-') {
    s.over = { won: false, late: true };
    return;
  }
  const off = Number(id.slice(1)) - 500;
  const held = Math.abs(off) <= HOLD;
  if (held) s.laid[i].push(Math.abs(off) <= EXACT ? 0 : off);
  else s.hearts--;
  s.last = { n: ++s.turns, seat: i, off, held, exact: Math.abs(off) <= EXACT };
  if (!s.hearts) s.over = { won: false };
  else if (!waiting(s).length) s.over = { won: true };
}
// Kompyuter ba'zan adashadi, shunda sherigining mahorati ham kerak bo'ladi.
const policy = () => `p${Math.max(0, Math.min(1000, 500 + Math.round((Math.random() - 0.5) * (Math.random() < 0.12 ? 700 : 240))))}`;
const exact = (s, i) => s.laid[i].filter((x) => !x).length;
const stars = (s) => (!s.over?.won ? 0 : s.hearts === HEARTS ? 3 : s.hearts > 2 ? 2 : 1);

module.exports = {
  name: 'Koʻprik', icon: '🌉', sizes: [2], ms: LIMIT, PLANKS, HEARTS, EXACT, HOLD, stars, medals: false, team: true,
  about: 'Ikkalangiz bir jamoasiz. Daryoning ikki tomonidan taxta qoʻyib, oʻrtada uchrashasiz.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy,
  result: (s) => s.laid.map(() => (s.over?.won ? 'first' : 'loser')),
  order: (s) => s.laid.map((_, i) => i),
  late: () => '-',
  delay: () => 2600 + Math.random() * 2400,
  seat: (s, i) => ({ laid: s.laid[i].length, exact: exact(s, i) }),
  view: (s) => ({ planks: PLANKS, exactAt: EXACT, holdAt: HOLD, hearts: s.hearts, max: HEARTS, laid: s.laid, last: s.last, won: s.over ? s.over.won : null, late: Boolean(s.over?.late), stars: stars(s) }),
  say: (s) => (s.over.won ? `💞 Koʻprik tayyor, uchrashdingiz!\n${'⭐️'.repeat(stars(s))}` : '🌊 Koʻprik qulab tushdi. Yana urinib koʻring!'),
  mark: (s, i) => ` - ${s.laid[i].length} ta taxta, ${exact(s, i)} tasi aynan joyida`,
};
