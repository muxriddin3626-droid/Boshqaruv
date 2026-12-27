// Bitta rasm, ikki qo'l: biri qahramonning boshini, biri tanasini chizadi. Bir-birinikini oxirida ko'radi.
const { shuffle } = require('../dice');

const LIMIT = { draw: 80000, show: 20000, rate: 4500 };
const ROUNDS = 2;
const [W, H] = [1000, 700]; // har yarim rasm
const SIZE = 12000; // bitta rasm matnining eng uzuni
const THEMES = [
  'Kosmonavt mushuk', 'Kelin koʻylakdagi ayiqcha', 'Oshpaz ajdaho', 'Sportchi qurbaqa', 'Qirolicha asalari', 'Raqqosa robot',
  'Doʻppili quyon', 'Superqahramon tarvuz', 'Shifokor tulki', 'Qorbobo pingvin', 'Suzuvchi fil', 'Kuyov kaktus',
  'Politsiyachi oʻrdak', 'Sehrgar toshbaqa', 'Qoʻshiqchi sigir', 'Gʻavvos xoʻroz',
];

// Chiziq: rang, qalinlik, keyin har nuqta 4 belgi (x va y, 36 lik sanoqda). Chiziqlar nuqta bilan ajratiladi.
const two = (v) => v.toString(36).padStart(2, '0');
const pack = (lines) => `d${lines.map(([c, w, ...p]) => `${c}${w}${p.map(two).join('')}`).join('.')}`;
function good(id) {
  if (id[0] !== 'd' || id.length > SIZE) return false;
  if (id.length === 1) return true;
  return id.slice(1).split('.').every((line) => {
    if (!/^[0-7][0-2][0-9a-z]+$/.test(line) || (line.length - 2) % 4) return false;
    for (let k = 2; k < line.length; k += 4) if (parseInt(line.slice(k, k + 2), 36) > W || parseInt(line.slice(k + 2, k + 4), 36) > H) return false;
    return true;
  });
}

const start = (id, n) => turn({ n, list: shuffle(`${id}:ikki`, THEMES.map((_, k) => k)).slice(0, ROUNDS), q: 0, done: [], step: 0, over: null });
const turn = (s) => Object.assign(s, { phase: 'draw', pics: {}, votes: {} });
const top = (s) => s.q % 2; // boshini chizadigan odam har raundda almashadi
const waiting = (s) => (s.over || s.phase === 'rate' ? [] : [0, 1].filter((i) => !(i in (s.phase === 'draw' ? s.pics : s.votes))));
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || (s.phase === 'draw' ? good(id) : /^[1-5]$/.test(id)));

function apply(s, i, id) {
  if (s.phase === 'rate') {
    s.step++;
    if (s.q + 1 >= ROUNDS) s.over = {};
    else {
      s.q++;
      turn(s);
    }
    return;
  }
  (s.phase === 'draw' ? s.pics : s.votes)[i] = s.phase === 'draw' ? (id === '-' ? '' : id.slice(1)) : Number(id) || 0;
  if (waiting(s).length) return;
  if (s.phase === 'draw') s.phase = 'show';
  else {
    s.done.push({ theme: THEMES[s.list[s.q]], top: s.pics[top(s)], low: s.pics[1 - top(s)], hearts: s.votes[0] + s.votes[1] });
    s.phase = 'rate';
  }
  s.step++;
}

// Kompyuterning qo'li: tayyor bosh va tanalar.
const ring = (c, w, x, y, rx, ry = rx, a = 0, b = 360) => {
  const p = [c, w];
  for (let d = a; d <= b; d += 15) p.push(Math.round(x + rx * Math.cos((d * Math.PI) / 180)), Math.round(y + ry * Math.sin((d * Math.PI) / 180)));
  return p;
};
const face = [ring(0, 1, 430, 380, 22), ring(0, 1, 570, 380, 22), ring(3, 1, 500, 450, 70, 45, 15, 165)];
const TOPS = [
  () => [ring(0, 1, 500, 410, 210, 200), [0, 1, 330, 290, 310, 120, 440, 220], [0, 1, 560, 220, 690, 120, 670, 290], ...face, [0, 0, 320, 430, 180, 400], [0, 0, 320, 460, 180, 480], [0, 0, 680, 430, 820, 400], [0, 0, 680, 460, 820, 480], [0, 1, 400, 600, 400, 699], [0, 1, 600, 600, 600, 699]],
  () => [[4, 1, 310, 220, 690, 220, 690, 600, 310, 600, 310, 220], [4, 1, 500, 220, 500, 110], ring(3, 2, 500, 90, 24), ...face, [4, 1, 400, 600, 400, 699], [4, 1, 600, 600, 600, 699]],
  () => [ring(5, 1, 500, 420, 200, 190), [2, 2, 340, 250, 320, 90, 420, 180, 500, 60, 580, 180, 680, 90, 660, 250, 340, 250], ...face, [5, 1, 400, 595, 400, 699], [5, 1, 600, 595, 600, 699]],
];
const LOWS = [
  () => [[6, 1, 400, 0, 400, 90, 180, 560, 820, 560, 600, 90, 600, 0], [6, 1, 390, 120, 200, 260], [6, 1, 610, 120, 800, 260], [0, 1, 430, 560, 430, 670, 360, 680], [0, 1, 570, 560, 570, 670, 640, 680], ring(6, 1, 500, 300, 26)],
  () => [[1, 1, 400, 0, 330, 60, 330, 420, 670, 420, 670, 60, 600, 0], [1, 1, 330, 90, 170, 300], [1, 1, 670, 90, 830, 300], ring(0, 1, 390, 520, 90), ring(0, 1, 610, 520, 90), [2, 1, 420, 180, 580, 180, 580, 290, 420, 290, 420, 180]],
  () => [[3, 1, 400, 0, 340, 80, 360, 380, 640, 380, 660, 80, 600, 0], [3, 1, 345, 100, 160, 60], [3, 1, 655, 100, 840, 60], [4, 1, 370, 380, 330, 640, 240, 650], [4, 1, 630, 380, 670, 640, 760, 650], ring(2, 2, 500, 190, 50)],
];
const pickOf = (list) => list[Math.floor(Math.random() * list.length)]();
const policy = (s, i) => (s.phase === 'draw' ? pack(pickOf(i === top(s) ? TOPS : LOWS)) : String(3 + Math.floor(Math.random() * 3)));
const hearts = (s) => s.done.reduce((n, d) => n + d.hearts, 0);
// Ikkalasi ham hamma raundda chizgan bo'lsa - jamoa yutdi.
const result = (s) => [0, 1].map(() => (s.done.every((d) => d.top && d.low) ? 'first' : 'safe'));

module.exports = {
  name: 'Bitta rasm, ikki qoʻl', icon: '🖌', sizes: [2], ms: LIMIT.draw, ROUNDS, pack, medals: false, team: true, max: SIZE,
  about: 'Biringiz qahramonning boshini, biringiz tanasini chizasiz. Nima chiqqanini oxirida birga koʻrasiz!',
  adult: true, // begonalar bilan (ochiq stolda) faqat 18+: rasmda istalgan narsani chizish mumkin
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order: () => [0, 1],
  limit: (s) => LIMIT[s.phase],
  late: () => '-',
  delay: (s) => (s.phase === 'draw' ? 16000 + Math.random() * 14000 : 3000 + Math.random() * 4000),
  seat: (s, i) => ({ ready: s.phase === 'draw' ? i in s.pics : i in s.votes, vote: s.phase === 'rate' ? s.votes[i] : 0 }),
  view: (s, me) => ({
    phase: s.phase, q: s.q, total: ROUNDS, theme: THEMES[s.list[s.q]], part: me === top(s) ? 'top' : 'low', step: s.step, w: W, h: H,
    // Rasmlar ikkalasi topshirgandan keyin yuboriladi.
    pic: s.phase === 'draw' ? null : { top: s.pics[top(s)], low: s.pics[1 - top(s)] }, vote: s.votes[me] ?? null,
    hearts: hearts(s), gallery: s.over ? s.done : null, how: s.over ? result(s)[me] : null,
  }),
  say: (s) => `🖌 Rasmlaringiz tayyor!\n${s.done.map((d) => `${d.theme}: ${d.hearts} ❤️`).join('\n')}`,
  mark: () => '',
};
