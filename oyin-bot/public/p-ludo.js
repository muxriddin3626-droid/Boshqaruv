// Ludo ekrani: 15x15 taxta. O'z rangim doim chap pastda turadi.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { ludo } from './ustki.js';

const COLOR = ['#e5383b', '#2fa84f', '#f4b400', '#2b7de9'];
const DEEP = ['#9d1217', '#17692d', '#a87600', '#134ea0'];
const line = (n, f) => Array.from({ length: n }, (_, k) => f(k));
// Umumiy yo'l: 0 - qizilning boshi, soat yo'nalishida.
const PATH = [
  ...line(5, (k) => [6, 1 + k]), ...line(6, (k) => [5 - k, 6]), [0, 7], ...line(6, (k) => [k, 8]), ...line(6, (k) => [6, 9 + k]), [7, 14],
  ...line(6, (k) => [8, 14 - k]), ...line(6, (k) => [9 + k, 8]), [14, 7], ...line(6, (k) => [14 - k, 6]), ...line(6, (k) => [8, 5 - k]), [7, 0], [6, 0],
];
const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const turn = ([r, c], times) => line(((times % 4) + 4) % 4, () => 0).reduce(([a, b]) => [b, 14 - a], [r, c]);
const place = (color, pos, k) => {
  if (pos === -1) return turn([[2, 2], [2, 3.4], [3.4, 2], [3.4, 3.4]][k].map((v) => v - 0.2), color);
  if (pos === 56) return turn([7, 6.1], color);
  return pos <= 50 ? PATH[(color * 13 + pos) % 52] : turn([7, pos - 50], color);
};
const DOTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const die = (n) => `<svg viewBox="0 0 30 30" width="100%" height="100%"><rect x="1" y="1" width="28" height="28" rx="7" fill="#fff" stroke="#c9c2b2"/>${(DOTS[n] || []).map((d) => `<circle cx="${7.5 + (d % 3) * 7.5}" cy="${7.5 + Math.floor(d / 3) * 7.5}" r="2.7" fill="${n === 1 ? '#d6382b' : '#222'}"/>`).join('')}</svg>`;

let shown = null; // ekrandagi toshlar joyi
let shownPly = -1;
let busyUntil = 0;
let board = null;
let men = null; // hajmli toshlar
let run = 0;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export const how = (g) => (g.winner === g.me ? 'win' : 'loss');
export const wait = () => Math.max(0, busyUntil - Date.now());
export function hint(g, ui) {
  if (g.status === 'done') return g.winner === g.me ? '🏆 Siz yutdingiz!' : `${ui.short(g.winner)} yutdi`;
  if (g.turn !== g.me) return `${ui.short(g.turn)} navbati...`;
  if (g.die) return `${g.die} katak. Yonib turgan toshni bosing`;
  const x = g.last;
  return x?.by === g.me && (x.die === 6 || x.hit?.length || x.to === 56) ? 'Yana tashlang, zarni bosing!' : 'Zarni bosing';
}

function news(g, ui) {
  const x = g.last;
  if (!x) return '';
  const who = x.by === g.me ? 'Siz' : ui.short(x.by);
  if (x.three) return `${who}: uch marta 6, navbat oʻtdi`;
  if (x.hit?.length) return `${who}: ${ui.short(x.hit[0].i)}ni urdi! 💥`;
  if (x.to === 56) return `${who}: tosh uyda! 🏠`;
  return x.k === undefined && x.die !== undefined && g.die === null ? `${who}: ${x.die}, yurish yoʻq` : '';
}

// Bir katakdagi toshlar yonma-yon turadi.
function layout(g, view) {
  const cells = new Map();
  view.forEach((list, i) => list.forEach((pos, k) => {
    const at = turn(place(g.seats[i].color, pos, k), view.spin);
    const key = `${at[0].toFixed(1)}:${at[1].toFixed(1)}`;
    cells.set(key, [...(cells.get(key) || []), { i, k, at }]);
  }));
  const all = [];
  for (const list of cells.values()) {
    list.forEach(({ i, k, at: [r, c] }, n) => {
      const el = board.querySelector(`[data-t="${i}${k}"]`);
      const shift = list.length > 1 ? (n - (list.length - 1) / 2) * Math.min(0.42, 1 / list.length) : 0;
      el.style.transform = `translate(${c + 0.5 + shift}px, ${r + 0.5}px) scale(${list.length > 1 ? 0.78 : 1})`;
      all.push({ i, k, x: c + 0.5 + shift, y: r + 0.62, s: list.length > 1 ? 0.8 : 1 });
    });
  }
  men?.show(all);
}

async function animate(g) {
  const my = ++run;
  const x = g.last;
  const view = shown;
  if (x?.k !== undefined) {
    const steps = x.from === -1 ? [0] : line(x.to - x.from, (n) => x.from + n + 1);
    busyUntil = Date.now() + 350 + steps.length * 130 + (x.hit.length ? 350 : 0);
    await pause(350);
    for (const pos of steps) {
      if (my !== run) return;
      view[x.by][x.k] = pos;
      layout(g, view);
      sound('move');
      await pause(130);
    }
    if (my !== run) return;
    if (x.hit.length) {
      sound('hit');
      buzz('hit');
    } else if (x.to === 56) sound('coin');
  }
  shown = Object.assign(g.tokens.map((l) => l.slice()), { spin: view.spin });
  layout(g, shown);
}

function build(g, ui) {
  const spin = (3 - g.seats[g.me].color + 4) % 4; // o'z bazam chap pastda
  const rect = ([r, c], fill, extra = '') => `<rect x="${c + 0.04}" y="${r + 0.04}" width=".92" height=".92" rx=".14" fill="${fill}" ${extra}/>`;
  const star = ([r, c], fill) => `<path transform="translate(${c + 0.5} ${r + 0.5}) scale(.34)" d="M0-1 .29-.4.95-.31.48.15.59.81 0 .5-.59.81-.48.15-.95-.31-.29-.4Z" fill="${fill}"/>`;
  const used = g.seats.map((s) => s.color);
  let svg = '<rect width="15" height="15" rx=".5" fill="#f7efe0"/>';
  for (let c = 0; c < 4; c++) {
    const corners = [turn([0, 0], c + spin), turn([5, 5], c + spin)];
    const [r, x] = [Math.min(corners[0][0], corners[1][0]), Math.min(corners[0][1], corners[1][1])];
    const dim = used.includes(c) ? 1 : 0.35;
    svg += `<g opacity="${dim}"><rect x="${x + 0.1}" y="${r + 0.1}" width="5.8" height="5.8" rx=".7" fill="${COLOR[c]}"/><rect x="${x + 1}" y="${r + 1}" width="4" height="4" rx="1" fill="#fff"/>
      ${line(4, (k) => turn(place(c, -1, k), spin)).map(([a, b]) => `<circle cx="${b + 0.5}" cy="${a + 0.5}" r=".56" fill="${COLOR[c]}" opacity=".3"/>`).join('')}</g>`;
  }
  PATH.forEach((p, k) => {
    const at = turn(p, spin);
    const home = k % 13 === 0 ? COLOR[k / 13] : null;
    svg += rect(at, home || '#fff', 'stroke="#d8c9ab" stroke-width=".04"') + (SAFE.includes(k) ? star(at, home ? '#fff' : '#c9b78f') : '');
  });
  for (let c = 0; c < 4; c++) {
    for (let k = 1; k <= 5; k++) svg += rect(turn([7, k], c + spin), COLOR[c]);
    const pts = [[6, 6], [9, 6], [7.5, 7.5]].map(([r, x]) => {
      let [a, b] = [r, x];
      for (let n = 0; n < (c + spin) % 4; n++) [a, b] = [b, 15 - a];
      return `${b},${a}`;
    });
    svg += `<polygon points="${pts.join(' ')}" fill="${COLOR[c]}" stroke="#fff" stroke-width=".05"/>`;
  }
  svg += g.tokens.map((list, i) => list.map((_, k) => {
    const c = g.seats[i].color;
    return `<g class="tok" data-t="${i}${k}"><circle class="halo" r=".62"/><ellipse cy=".34" rx=".36" ry=".14" fill="rgba(0,0,0,.3)"/><path d="M-.36.32C-.3-.02-.2-.12-.2-.24h.4c0 .12.1.22.16.56Z" fill="${COLOR[c]}" stroke="${DEEP[c]}" stroke-width=".07"/><circle cy="-.32" r=".24" fill="${COLOR[c]}" stroke="${DEEP[c]}" stroke-width=".07"/><circle cx="-.07" cy="-.4" r=".07" fill="#fff" opacity=".8"/><circle class="tap" r=".75" fill="transparent"/></g>`;
  }).join('')).join('');
  board = make('div', 'ludo', `<svg viewBox="0 0 15 15">${svg}</svg>`);
  board.onclick = (e) => {
    const t = e.target.closest('.tok.can');
    if (t) ui.play(`t${t.dataset.t[1]}`);
  };
  return spin;
}

export function render(root, g, ui) {
  if (!board) {
    shown = Object.assign(g.tokens.map((l) => l.slice()), { spin: build(g, ui) });
    shownPly = g.plies;
    men = ludo(board, g.seats.map((s) => COLOR[s.color]));
    layout(g, shown);
  }
  const fresh = shownPly !== g.plies;
  if (fresh) {
    shownPly = g.plies;
    animate(g);
  }
  const can = new Set(g.moves.map((m) => m.id));
  board.querySelectorAll('.tok').forEach((el) => el.classList.toggle('can', el.dataset.t[0] === String(g.me) && can.has(`t${el.dataset.t[1]}`)));

  const top = make('div', `seats n${g.size - 1}`);
  top.append(...ui.others().map((i) => {
    const el = ui.seat(i, { role: g.winner === i ? '🏆' : '', num: g.seats[i].home ? `🏠 ${g.seats[i].home}` : 0 });
    if (g.last?.by === i) el.append(make('span', `mini-die${fresh ? ' roll' : ''}`, die(g.last.die)));
    el.style.setProperty('--team', COLOR[g.seats[i].color]);
    return el;
  }));
  const acts = make('div', 'acts ludo-acts');
  const mineLast = g.last?.by === g.me;
  const cube = button(`cube${can.has('zar') ? ' can' : ''}${fresh && mineLast ? ' roll' : ''}`, die(g.die ?? (mineLast ? g.last.die : 6)), can.has('zar') && (() => {
    sound('card');
    ui.play('zar');
  }), 'Zar tashlash');
  acts.append(cube, ui.text('span', 'say', (g.mine ? hint(g, ui) : news(g, ui) || hint(g, ui))), ui.text('span', 'homes', `🏠 ${g.seats[g.me].home} / ${g.need}`));
  // Taxta DOM da qoladi: ko'chirilsa animatsiya uzilib qoladi.
  if (board.parentNode !== root) root.replaceChildren(top, board, acts);
  else {
    root.firstChild.replaceWith(top);
    root.lastChild.replaceWith(acts);
  }
}
