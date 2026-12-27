// Yugurish poygasi: uch yo'lak, to'siqlar va tangalar. Yo'l hammaga bir xil.
// Telefon har qatordan qaysi yo'lakda va sakrab o'tganini yuboradi, urilgan-urilmaganini server hisoblaydi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const ROWS = 440;
const LIVES = 3;
const READY = 3500;
const SAFE = 6; // urilgandan keyin shuncha qator himoya
const COIN = 3;
const LEFT = 30; // qolgan har jon uchun
// Yo'l formulasi public/p-poyga.js da ham shunday: soniyasiga 5 qatordan boshlanib, tezlashib boradi.
const when = (row) => READY + (1000 * (-5 + Math.sqrt(25 + 0.16 * row))) / 0.08;
const LIMIT = Math.round(when(ROWS)) + 2500;

// Qator: uch belgi. "." bo'sh, "o" tanga, "h" past to'siq (sakraladi), "X" vagon (aylanib o'tiladi).
function track(id) {
  const rows = Array.from({ length: ROWS }, () => ['.', '.', '.']);
  const roll = (at, name, n) => shuffle(`${id}:${at}:${name}`, Array.from({ length: n }, (_, k) => k))[0];
  let lane = 1;
  for (let at = 14; at < ROWS - 10;) {
    // Bitta yo'lak doim o'tsa bo'ladigan: bo'sh yoki past to'siq.
    const near = [lane - 1, lane, lane + 1].filter((x) => x >= 0 && x < 3);
    const free = near[roll(at, 'yol', near.length)];
    const long = 1 + roll(at, 'uzun', 4);
    for (let x = 0; x < 3; x++) {
      const what = roll(at, `tosiq${x}`, 6);
      if (x === free) rows[at][x] = what < 2 ? 'h' : 'o';
      else if (what < 4) for (let k = 0; k < long; k++) rows[at + k][x] = 'X';
      else rows[at][x] = what === 4 ? 'h' : '.';
    }
    const gap = 7 + roll(at, 'oraliq', 3);
    if (roll(at, 'tanga', 3)) for (let k = 1; k < gap - 2; k++) if (rows[at + long - 1 + k][free] === '.') rows[at + long - 1 + k][free] = 'o';
    lane = free;
    at += long - 1 + gap;
  }
  return rows.map((r) => r.join(''));
}

const start = (id, n) => ({
  id, n, track: track(id), run: Array.from({ length: n }, () => ({ row: 0, lane: 1, lives: LIVES, coins: 0, safe: 0, done: false })),
  clock: 0, score: Array(n).fill(0), step: 0, over: null,
});
const waiting = (s) => (s.over ? [] : s.run.map((_, i) => i).filter((i) => !s.run[i].done));
// Yurish: "qator:yo'laklar", 0-2 yerda, 3-5 sakrab.
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || /^\d{1,3}:[0-5]{1,80}$/.test(id));

function pass(s, r, how) {
  const what = s.track[r.row][how % 3];
  if (what === 'o') r.coins++;
  if ((what === 'X' || (what === 'h' && how < 3)) && r.row >= r.safe) {
    r.lives--;
    r.safe = r.row + SAFE;
  }
  r.lane = how % 3;
  r.row++;
  r.done = !r.lives || r.row === ROWS;
}
function apply(s, i, id) {
  const r = s.run[i];
  if (id === '-') r.done = true;
  else {
    const [move, ms] = id.split('@');
    const [from, list] = move.split(':');
    s.clock = Math.max(s.clock, Number(ms) || 0);
    // Hali yetib bormagan qatorlar hisoblanmaydi, o'tkazib yuborilganlari - joyida yugurgandek.
    while (!r.done && r.row < Number(from) + list.length && when(r.row) <= s.clock + 500) pass(s, r, r.row < Number(from) ? r.lane : Number(list[r.row - from]));
  }
  s.score[i] = r.row + COIN * r.coins + (r.row === ROWS ? LEFT * r.lives : 0);
  if (!waiting(s).length) s.over = {};
}

function policy(s, i, easy) {
  const slip = easy ? 0.24 : 0.1;
  const r = s.run[i];
  let { lane } = r;
  let list = '';
  for (let k = r.row; k < Math.min(ROWS, r.row + 16); k++) {
    const here = s.track[k];
    const first = k && here !== s.track[k - 1];
    if (here[lane] === 'X' && !(first && Math.random() < slip)) lane = [0, 1, 2].filter((x) => here[x] !== 'X').sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0];
    list += here[lane] === 'h' && Math.random() > slip ? lane + 3 : lane;
  }
  return `${r.row}:${list}`;
}

module.exports = {
  name: 'Yugurish poygasi', icon: '🏃', sizes: [2, 3, 4], usual: 2, ms: LIMIT, ROWS, LIVES, READY, when, track,
  about: 'Chapga, oʻngga suring, tepaga sursangiz sakraydi. Toʻsiqqa urilmang, tanga yigʻing. 3 ta joningiz bor.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  clean: (s, id) => id.split('@')[0],
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  steady: true, delay: () => 900,
  seat: (s, i, done) => {
    const { row, lane, lives, coins } = s.run[i];
    return { score: s.score[i], row, lane, lives, coins, out: s.run[i].done, place: place(s, i, done) };
  },
  view: (s, me) => ({ track: s.track.join(''), rows: ROWS, ms: LIMIT, safe: s.run[me].safe, step: s.step, ...ending(s, me) }),
  say: (s, i) => `${final(s, i)}\nMasofa: ${s.run[i].row} m · tanga: ${s.run[i].coins}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
