// 2048: barmoqni surib, bir xil sonlarni qo'shish.
import { el } from './yakka.js';
import { sound, buzz } from './fx.js';
import { swipes } from './canvas.js';

const sim = globalThis.yakkaSim;

export function mount(ctx) {
  let s = ctx.store.get('save');
  let past = null;
  let over = false;
  const now = el('b');
  const field = el('div', 'grid4', Array.from({ length: 16 }, () => el('i')));
  ctx.root.append(el('div', 'points', now, el('small', '', ctx.best ? `Rekord: ${ctx.best}` : 'Birinchi rekordingizni qoʻying')), field);
  const nodes = new Map();

  function add() {
    const free = s.cells.flatMap((c, i) => (c ? [] : [i]));
    if (free.length) s.cells[free[Math.floor(Math.random() * free.length)]] = { id: ++s.n, v: Math.random() < 0.9 ? 2 : 4 };
  }
  const place = (node, i) => (node.style.transform = `translate(${(i % 4) * 100}%, ${Math.floor(i / 4) * 100}%)`);
  function paint(made = [], gone = []) {
    now.textContent = s.points;
    const live = new Set(s.cells.filter(Boolean).map((c) => c.id));
    for (const [id, to] of gone) {
      const node = nodes.get(id);
      if (!node) continue;
      nodes.delete(id);
      place(node, to);
      node.style.zIndex = 0;
      setTimeout(() => node.remove(), 120);
    }
    for (const [id, node] of nodes) if (!live.has(id)) {
      node.remove();
      nodes.delete(id);
    }
    s.cells.forEach((c, i) => {
      if (!c) return;
      let node = nodes.get(c.id);
      if (!node) {
        node = el('span', 'num new', el('b'));
        nodes.set(c.id, node);
        field.append(node);
      }
      place(node, i);
      const show = () => {
        node.className = `num v${Math.min(c.v, 4096)}${made.includes(c.id) ? ' made' : ''}${node.dataset.v ? '' : ' new'}`;
        node.dataset.v = c.v;
        node.firstChild.textContent = c.v;
      };
      if (made.includes(c.id)) setTimeout(show, 90);
      else show();
    });
  }
  function go(dir) {
    if (over || document.querySelector('dialog[open]')) return;
    const m = sim.slide(s.cells, dir);
    if (!m) return;
    past = structuredClone(s);
    s.cells = m.cells;
    s.points += m.gain;
    add();
    paint(m.made, m.gone);
    sound(m.made.length ? 'pop' : 'move');
    if (m.made.length) buzz('move');
    if (!s.won && s.cells.some((c) => c?.v === 2048)) {
      s.won = true;
      ctx.toast('🎉 2048! Davom eting');
      sound('win');
    }
    if (sim.stuck(s.cells)) {
      over = true;
      ctx.store.set(null, 'save');
      setTimeout(() => ctx.over(s.points, { key: 'olib', text: '🧹 Kichiklarini olib tashlash', fn: sweep }), 700);
    } else ctx.store.set(s, 'save');
  }
  // Eng kichik sonlar olib tashlanadi, o'yin davom etadi.
  function sweep() {
    over = false;
    past = null;
    const low = [...new Set(s.cells.filter(Boolean).map((c) => c.v))].sort((a, b) => a - b).slice(0, 2);
    const big = Math.max(...s.cells.filter(Boolean).map((c) => c.v));
    s.cells = s.cells.map((c) => (c && low.includes(c.v) && c.v !== big ? null : c));
    if (s.cells.every((c) => !c)) add();
    paint();
    sound('coin');
    ctx.store.set(s, 'save');
  }
  function fresh() {
    s = { cells: Array(16).fill(null), points: 0, n: 0 };
    add();
    add();
  }
  if (!s) fresh();
  swipes(ctx.root, go);
  ctx.tools([
    { icon: '↩️', text: 'Qaytarish', key: 'orqa', can: () => past && !over, fn: () => {
      s = past;
      past = null;
      paint();
      ctx.store.set(s, 'save');
    } },
    { icon: '🧹', text: 'Tozalash', key: 'olib', can: () => !over && s.cells.filter(Boolean).length > 6, no: 'Hozir joy koʻp.', fn: sweep },
    { icon: '🔄', text: 'Yangi oʻyin', fn: () => {
      ctx.store.set(null, 'save');
      ctx.again();
    } },
  ]);
  paint();
}
