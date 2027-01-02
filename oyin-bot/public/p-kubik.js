// "Kubiklar jangi" ekrani: shaklni barmoq bilan maydonga olib borib qo'yish.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { bricks } from './ustki.js';

export const quiet = true;
export const clock = true;
const N = 8;
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
const fits = (cells, piece, row, col) => piece.cells.every(([r, c]) => row + r >= 0 && col + c >= 0 && row + r < N && col + c < N && cells[(row + r) * N + col + c] === '.');
const size = (piece) => [Math.max(...piece.cells.map(([r]) => r)) + 1, Math.max(...piece.cells.map(([, c]) => c)) + 1];
function shape(piece) {
  const [h, w] = size(piece);
  const el = make('span', 'bricks');
  el.style.setProperty('--w', w);
  el.style.setProperty('--h', h);
  el.append(...piece.cells.map(([r, c]) => {
    const i = make('i', `brick k${piece.color}`);
    i.style.gridArea = `${r + 1} / ${c + 1}`;
    return i;
  }));
  return el;
}
function shout(text, cls = '') {
  const el = make('b', `shout ${cls}`, text);
  my.wrap.append(el);
  setTimeout(() => el.remove(), 1100);
}

function paint(cells) {
  my.cells = cells;
  [...my.field.children].slice(0, N * N).forEach((el, k) => (el.className = cells[k] === '.' ? 'brick' : `brick k${cells[k]}`));
}
function hand(g) {
  if (my.drag) return; // barmoq ostidagi shakl almashsa, telefonda surish uzilib qoladi
  const key = `${g.n}${my.sent?.k}${my.cells}${g.status}`;
  if (my.handKey === key) {
    my.hand.querySelector('.away')?.classList.remove('away');
    return;
  }
  my.handKey = key;
  my.hand.replaceChildren(...g.hand.map((piece, k) => {
    const box = make('span', 'piece');
    if (!piece || (my.sent && my.sent.k === k)) return box;
    box.append(shape(piece));
    if (![...Array(N * N).keys()].some((at) => fits(my.cells, piece, Math.floor(at / N), at % N))) box.classList.add('cant');
    box.onpointerdown = (e) => take(e, k);
    return box;
  }));
}
function seats(g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats n${g.size} quiz-seats`;
  my.top.replaceChildren(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b>${s.score}</b>`);
    // Raqibning maydoni kichkina ko'rinib turadi.
    if (i !== g.me && !done) body.append(make('span', 'mini-field', [...s.cells].map((c) => `<i${c === '.' ? '' : ` class="k${c}"`}></i>`).join('')));
    if (i === g.me && !done) body.append(ui.text('small', '', `${s.lines} qator`));
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : '', body, on: false });
  }));
}

function take(e, k) {
  const { g } = my;
  const piece = g.hand[k];
  if (!piece || my.sent || my.drag || g.status !== 'active' || !g.mine) return;
  e.preventDefault();
  const cell = my.field.getBoundingClientRect().width / N;
  const el = shape(piece);
  el.classList.add('flying');
  el.style.setProperty('--s', `${cell}px`);
  document.body.append(el);
  my.drag = { k, piece, el, cell, at: null };
  sound('card');
  e.currentTarget.classList.add('away');
  my.wrap.setPointerCapture?.(e.pointerId);
  move(e);
}
function move(e) {
  const d = my?.drag;
  if (!d) return;
  const [h, w] = size(d.piece);
  // Shakl barmoqdan tepada turadi, aks holda ko'rinmay qoladi.
  const [left, top] = [e.clientX - (w * d.cell) / 2, e.clientY - h * d.cell - (e.pointerType === 'mouse' ? 0 : 46)];
  d.el.style.transform = `translate(${left}px, ${top}px)`;
  const box = my.field.getBoundingClientRect();
  const [row, col] = [Math.round((top - box.top) / d.cell), Math.round((left - box.left) / d.cell)];
  const at = fits(my.cells, d.piece, row, col) ? row * N + col : null;
  if (at === d.at) return;
  d.at = at;
  paint(my.cells);
  if (at === null) return;
  const next = [...my.cells];
  for (const [r, c] of d.piece.cells) {
    next[at + r * N + c] = '#';
    my.field.children[at + r * N + c].classList.add('ghost', `k${d.piece.color}`);
  }
  for (const x of full(next)) my.field.children[x].classList.add('glow');
}
const nums = [...Array(N).keys()];
const full = (cells) => [...new Set([...nums.map((r) => nums.map((c) => r * N + c)), ...nums.map((c) => nums.map((r) => r * N + c))].filter((l) => l.every((x) => cells[x] !== '.')).flat())];
function drop(e) {
  const d = my?.drag;
  if (!d) return;
  my.drag = null;
  d.el.remove();
  if (e.type === 'pointerup' && d.at !== null && my.g.mine) {
    const next = [...my.cells];
    for (const [r, c] of d.piece.cells) next[d.at + r * N + c] = String(d.piece.color);
    my.sent = { k: d.k, n: my.g.n, at: Date.now() };
    paint(next.join(''));
    sound('move');
    my.ui.send(`${d.k}-${d.at}`);
  } else paint(my.cells);
  hand(my.g);
}
addEventListener('pointermove', move);
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);

function pop(last) {
  if (!last?.lines && !last?.stuck) return;
  last.gone.forEach((x, k) => {
    const el = my.field.children[x];
    el.style.setProperty('--d', `${(k % 8) * 22}ms`);
    el.classList.add('boom');
    setTimeout(() => el.classList.remove('boom'), 620);
  });
  if (last.lines) {
    sound('coin');
    buzz('win');
    shout(`${last.combo > 1 ? `Ketma-ket x${last.combo}! ` : last.lines > 2 ? 'Ajoyib! ' : last.lines > 1 ? 'Zoʻr! ' : ''}+${last.gain}`);
  }
  if (last.stuck) {
    sound('miss');
    buzz('loss');
    shout('Joy qolmadi: −30. Maydon tozalandi', 'low');
  }
}
export function frame(g, ui) {
  my.g = g;
  my.ui = ui;
  seats(g, ui);
  if (my.sent && g.n === my.sent.n && Date.now() - my.sent.at < 2500 && g.status === 'active') return; // javob hali kelmadi
  const moved = my.sent && g.n > my.sent.n;
  my.sent = null;
  if (!my.drag) paint(g.seats[g.me].cells);
  hand(g);
  if (moved) pop(g.last);
}
export function rejoined() {
  my.sent = null;
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my?.drag?.el.remove();
    my = { id: g.id, top: make('div'), wrap: make('div', 'brick-wrap'), field: make('div', 'brick-field'), hand: make('div', 'brick-hand'), foot: ui.text('p', 'quiz-foot', '') };
    my.field.setAttribute('role', 'application');
    my.field.ariaLabel = 'Kubiklar maydoni';
    my.field.append(...Array.from({ length: N * N }, () => make('i', 'brick')));
    my.wrap.append(my.field);
    bricks(my.field, N, (el) => getComputedStyle(el).getPropertyValue('--c').trim());
  }
  const done = g.status === 'done';
  my.foot.textContent = done ? `Portlatgan qatorlaringiz: ${g.seats[g.me].lines}` : 'Shaklni barmoq bilan maydonga suring';
  if (done && my.drag) drop({ type: 'pointercancel' });
  my.hand.hidden = done;
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.wrap, my.hand, my.foot);
  frame(g, ui);
}
