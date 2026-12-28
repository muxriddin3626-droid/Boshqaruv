// Bloklar: shaklni 8x8 maydonga olib borish, to'lgan qator va ustun yo'qoladi.
import { el, pic } from './yakka.js';
import { sound, buzz } from './fx.js';
import { bricks } from './ustki.js';

const sim = globalThis.yakkaSim;
const { N, SHAPES } = sim;
const LIFT = 70; // shakl barmoqdan shuncha tepada turadi

export function mount(ctx) {
  let s = ctx.store.get('save') || { b: Array(N * N).fill(0), points: 0, combo: 0, hand: null };
  s.hand ||= sim.blokHand(s.b, Math.random);
  let over = false;
  let drag = null;
  const now = el('b');
  const top = el('div', 'points', now, el('small', '', ctx.best ? `Rekord: ${ctx.best}` : 'Birinchi rekordingizni qoʻying'));
  const grid = el('div', 'grid', Array.from({ length: N * N }, () => el('i')));
  const hand = el('div', 'hand');
  ctx.root.append(top, grid, hand);
  bricks(grid, N, (x) => getComputedStyle(x).getPropertyValue('--a').trim());

  function shape(piece) {
    const cells = SHAPES[piece.s];
    const p = el('span', 'shape');
    p.style.setProperty('--w', Math.max(...cells.map(([, c]) => c)) + 1);
    p.style.setProperty('--h', Math.max(...cells.map(([r]) => r)) + 1);
    p.append(...cells.map(([r, c]) => {
      const i = el('i', `k${piece.c}`);
      i.style.gridArea = `${r + 1} / ${c + 1}`;
      return i;
    }));
    return p;
  }
  function paint() {
    [...grid.children].slice(0, N * N).forEach((x, i) => (x.className = s.b[i] ? `k${s.b[i]}` : ''));
    now.textContent = s.points;
    hand.replaceChildren(...s.hand.map((piece, k) => {
      const box = el('span', 'slot');
      if (!piece) return box;
      box.append(shape(piece));
      if (!sim.blokSpots(s.b, piece.s).length) box.classList.add('cant');
      box.onpointerdown = (e) => take(e, k);
      return box;
    }));
  }
  function take(e, k) {
    if (over || drag) return;
    e.preventDefault();
    const box = hand.children[k];
    const piece = s.hand[k];
    const cell = grid.getBoundingClientRect().width / N;
    const ghost = shape(piece);
    ghost.classList.add('held');
    ghost.style.setProperty('--c', `${cell}px`);
    document.body.append(ghost);
    drag = { k, piece, box, ghost, cell, at: null };
    box.classList.add('away');
    box.setPointerCapture?.(e.pointerId);
    box.onpointermove = move;
    box.onpointerup = box.onpointercancel = drop;
    sound('pop');
    move(e);
  }
  function move(e) {
    const { ghost, piece, cell } = drag;
    const [w, h] = [ghost.offsetWidth, ghost.offsetHeight];
    const [x, y] = [e.clientX - w / 2, e.clientY - h - (e.pointerType === 'mouse' ? h * -0.5 : LIFT)];
    ghost.style.transform = `translate(${x}px, ${y}px)`;
    const r = grid.getBoundingClientRect();
    const [col, row] = [Math.round((x - r.left) / cell), Math.round((y - r.top) / cell)];
    const ok = sim.blokFits(s.b, piece.s, row, col);
    drag.at = ok ? [row, col] : null;
    const key = ok ? `${row},${col}` : '';
    if (drag.key === key) return;
    drag.key = key;
    [...grid.children].slice(0, N * N).forEach((c, i) => (c.className = s.b[i] ? `k${s.b[i]}` : ''));
    if (!ok) return;
    const { lines } = sim.blokPut(s.b, piece.s, row, col, piece.c);
    for (const i of lines) grid.children[i].className = `k${piece.c} soon`;
    for (const [a, b] of SHAPES[piece.s]) {
      const c = grid.children[(row + a) * N + col + b];
      if (!c.className) c.className = `k${piece.c} ghost`;
    }
  }
  function drop(e) {
    const d = drag;
    drag = null;
    d.box.onpointermove = d.box.onpointerup = d.box.onpointercancel = null;
    d.ghost.remove();
    if (!d.at || e.type === 'pointercancel') {
      paint();
      return;
    }
    const { b, lines, n } = sim.blokPut(s.b, d.piece.s, ...d.at, d.piece.c);
    const gain = sim.blokScore(d.piece.s, n, s.combo);
    s = { b, points: s.points + gain, combo: n ? s.combo + 1 : 0, hand: s.hand.map((x, i) => (i === d.k ? null : x)) };
    if (s.hand.every((x) => !x)) s.hand = sim.blokHand(s.b, Math.random);
    paint();
    for (const [a, c] of SHAPES[d.piece.s]) grid.children[(d.at[0] + a) * N + d.at[1] + c].classList.add('put');
    buzz(n ? 'win' : 'move');
    sound(n ? 'coin' : 'move');
    for (const i of lines) {
      const x = pic(`dust k${d.piece.c}`, '');
      x.style.cssText = `left:${((i % N) / N) * 100}%;top:${(Math.floor(i / N) / N) * 100}%;animation-delay:${(i % N + Math.floor(i / N)) * 14}ms`;
      grid.append(x);
      setTimeout(() => x.remove(), 700);
    }
    if (n) {
      const shout = el('b', 'shout', `+${gain}`, el('small', '', s.combo > 1 ? `Kombo x${s.combo}` : ['', 'Yaxshi!', 'Zoʻr!', 'Ajoyib!'][Math.min(3, n)]));
      ctx.root.append(shout);
      setTimeout(() => shout.remove(), 1000);
      if (s.b.every((x) => !x)) {
        s.points += 200;
        now.textContent = s.points;
        ctx.toast('Maydon toza! +200 ✨');
      }
    }
    end();
  }
  function end() {
    if (s.hand.some((p) => p && sim.blokSpots(s.b, p.s).length)) return ctx.store.set(s, 'save');
    over = true;
    ctx.store.set(null, 'save');
    grid.classList.add('gray');
    const swap = { key: 'yangi', text: '🔁 Shakllarni almashtirish', fn: fresh };
    setTimeout(() => ctx.over(s.points, sim.SHAPES.some((_, k) => sim.blokSpots(s.b, k).length) ? swap : null), 700);
  }
  function fresh() {
    over = false;
    grid.classList.remove('gray');
    s.hand = sim.blokHand(s.b, Math.random);
    // Hech bo'lmasa bittasi sig'sin.
    if (!s.hand.some((p) => sim.blokSpots(s.b, p.s).length)) s.hand[0] = { s: SHAPES.findIndex((_, k) => sim.blokSpots(s.b, k).length), c: 1 };
    ctx.store.set(s, 'save');
    paint();
    sound('card');
  }
  ctx.tools([
    { icon: '🔁', text: 'Shakllar', key: 'yangi', can: () => !over && !drag, fn: fresh },
    { icon: '🔄', text: 'Yangi oʻyin', fn: () => {
      ctx.store.set(null, 'save');
      ctx.again();
    } },
  ]);
  paint();
  end();
}
