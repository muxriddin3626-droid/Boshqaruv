// Kosinka: kartani bosish yoki surish. Har bir karta - bitta element, faqat joyi o'zgaradi.
import { el, button } from './yakka.js';
import { cardFace } from './cards.js';
import { sound, buzz } from './fx.js';

const sim = globalThis.yakkaSim;
const SUIT = ['♠', '♥', '♦', '♣'];

export function mount(ctx) {
  let g = sim.kosLevel(ctx.level);
  let past = [];
  let over = false;
  let size;
  const table = el('div', 'table');
  ctx.root.append(table);
  const holes = {};
  const hole = (at, text) => {
    holes[at] = el('span', 'hole', text);
    table.append(holes[at]);
  };
  const deck = button('hole deck', '↻', draw);
  deck.ariaLabel = 'Dastadan karta olish';
  table.append(deck);
  SUIT.forEach((s, i) => hole(`f${i}`, 'A'));
  for (let i = 0; i < 7; i++) hole(`t${i}`, '');

  const cards = new Map();
  for (const c of [...g.s, ...g.t.flat()]) {
    const node = button('pc', '');
    node.innerHTML = `<span class="front">${cardFace(c)}</span><span class="card back"></span>`;
    node.addEventListener('pointerdown', (e) => down(e, c));
    cards.set(c, { node, at: null });
    table.append(node);
  }

  function where(c) {
    for (const at of ['w', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) {
      const k = sim.kosPile(g, at).indexOf(c);
      if (k >= 0) return { at, k };
    }
    return { at: 's', k: g.s.indexOf(c) };
  }
  function measure() {
    const W = table.clientWidth;
    const gap = Math.max(3, W * 0.012);
    const w = (W - gap * 6) / 7;
    size = { W, w, h: w * 1.42, gap, top: w * 1.42 + 16 };
  }
  const col = (i) => i * (size.w + size.gap);
  function spot(at, k) {
    if (at === 's') return [col(6), 0];
    if (at === 'w') return [col(5) - Math.max(0, Math.min(2, g.w.length - 1) - (g.w.length - 1 - k)) * 0 - Math.min(2, g.w.length - 1 - k) * size.w * 0.34, 0];
    if (at[0] === 'f') return [col(Number(at[1])), 0];
    const i = Number(at[1]);
    const [n, d] = [g.t[i].length, g.d[i]];
    const room = table.clientHeight - size.top - size.h;
    const shut = Math.min(size.h * 0.13, 11);
    const step = Math.min(size.h * 0.36, (room - d * shut) / Math.max(1, n - d - 1));
    return [col(i), size.top + Math.min(k, d) * shut + Math.max(0, k - d) * step];
  }
  function put(c, x, y, z) {
    const { node } = cards.get(c);
    node.style.transform = `translate(${x}px, ${y}px)`;
    node.style.zIndex = z;
  }
  function paint(fast = false) {
    table.classList.toggle('still', fast);
    for (const [c, v] of cards) {
      const { at, k } = where(c);
      const [x, y] = spot(at, k);
      const moved = v.at && v.at !== at;
      put(c, x, y, moved ? 200 + k : k + 1);
      if (moved) setTimeout(() => !drag && (v.node.style.zIndex = where(c).k + 1), 240);
      v.at = at;
      const up = at !== 's' && (at[0] !== 't' || k >= g.d[at[1]]);
      v.node.classList.toggle('down', !up);
      v.node.disabled = !up && at !== 's';
      v.node.ariaLabel = up ? c : 'Yopiq karta';
    }
    deck.style.transform = `translate(${col(6)}px, 0)`;
    deck.style.zIndex = g.s.length ? 0 : 60;
    for (const [at, node] of Object.entries(holes)) node.style.transform = `translate(${col(Number(at[1]))}px, ${at[0] === 'f' ? 0 : size.top}px)`;
    if (fast) requestAnimationFrame(() => table.classList.remove('still'));
  }
  function set(next, name = 'card') {
    past.push(g);
    if (past.length > 300) past.shift();
    g = next;
    sound(name);
    paint();
    if (sim.kosDone(g)) {
      over = true;
      ctx.win();
    } else if (sim.kosOpen(g) && !over) finish();
  }
  function draw() {
    if (over || (!g.s.length && !g.w.length)) return;
    set(sim.kosDraw(g));
  }
  // Hamma karta ochilgan: qolgani o'zi yig'iladi.
  function finish() {
    over = true;
    const step = () => {
      if (!ctx.alive()) return;
      for (let i = 0; i < 7; i++) for (let f = 0; f < 4; f++) {
        const next = sim.kosMove(g, `t${i}`, `f${f}`);
        if (!next) continue;
        g = next;
        sound('card');
        paint();
        if (sim.kosDone(g)) setTimeout(ctx.win, 350);
        else setTimeout(step, 90);
        return;
      }
    };
    setTimeout(step, 300);
  }

  // ---------- Bosish va surish ----------
  let drag = null;
  function down(e, c) {
    if (over || drag) return;
    const { at, k } = where(c);
    if (at === 's') return draw();
    const pile = sim.kosPile(g, at);
    if (at[0] !== 't' && k !== pile.length - 1) return;
    if (at[0] === 't' && k < g.d[at[1]]) return;
    e.preventDefault();
    const list = pile.slice(k);
    drag = { at, n: list.length, x: e.clientX, y: e.clientY, from: list.map((x, i) => spot(at, k + i)), list, moved: false, id: e.pointerId };
    const node = cards.get(c).node;
    node.setPointerCapture?.(e.pointerId);
    node.onpointermove = move;
    node.onpointerup = node.onpointercancel = (ev) => {
      node.onpointermove = node.onpointerup = node.onpointercancel = null;
      drop(ev);
    };
  }
  function move(e) {
    if (!drag) return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    table.classList.add('still');
    drag.list.forEach((c, i) => put(c, drag.from[i][0] + dx, drag.from[i][1] + dy, 300 + i));
  }
  function drop(e) {
    const d = drag;
    drag = null;
    table.classList.remove('still');
    if (!d) return;
    let to = null;
    if (d.moved && e.type !== 'pointercancel') {
      const x = d.from[0][0] + e.clientX - d.x + size.w / 2;
      const y = d.from[0][1] + e.clientY - d.y + size.h / 2;
      const i = Math.max(0, Math.min(6, Math.floor(x / (size.w + size.gap))));
      const list = y < size.top ? [i, i - 1, i + 1].filter((k) => k >= 0 && k < 4).map((k) => `f${k}`) : [i, i - 1, i + 1].filter((k) => k >= 0 && k < 7).map((k) => `t${k}`);
      to = list.find((t, k) => (k === 0 || Math.abs(x - col(Number(t[1])) - size.w / 2) < size.w * 0.95) && sim.kosCan(g, d.at, t, d.n));
    } else if (!d.moved) to = best(d.at, d.n);
    if (to) {
      buzz('move');
      return set(sim.kosMove(g, d.at, to, d.n), to[0] === 'f' ? 'pop' : 'move');
    }
    paint();
    if (!d.moved) {
      for (const c of d.list) {
        const f = cards.get(c).node.firstChild;
        f.classList.remove('no');
        requestAnimationFrame(() => f.classList.add('no'));
      }
      sound('miss');
    }
  }
  function best(at, n) {
    const all = [...(at[0] === 'f' ? [] : [0, 1, 2, 3].map((i) => `f${i}`)), ...[0, 1, 2, 3, 4, 5, 6].map((i) => `t${i}`)];
    const can = all.filter((t) => sim.kosCan(g, at, t, n));
    // Bo'sh ustunga eng oxirida; qirol bo'sh ustundan bo'shiga ko'chmaydi.
    const good = can.filter((t) => t[0] === 'f' || g.t[t[1]].length);
    return good[0] || (at[0] === 't' && g.t[at[1]].length === n ? null : can[0]) || null;
  }

  ctx.tools([
    { icon: '↩️', text: 'Qaytarish', fn: () => {
      if (over || !past.length) return;
      g = past.pop();
      sound('card');
      paint();
    } },
    { icon: '💡', text: 'Maslahat', key: 'hint', can: () => !over, fn: () => {
      const m = sim.kosHint(g);
      if (!m) {
        if (!g.s.length && !g.w.length) return ctx.toast('Yurish qolmadi. Bir necha qadam qaytaring.');
        deck.classList.add('glow');
        if (g.s.length) cards.get(g.s.at(-1)).node.classList.add('glow');
        setTimeout(() => table.querySelectorAll('.glow').forEach((x) => x.classList.remove('glow')), 1800);
        return ctx.toast('Dastadan karta oling');
      }
      const pile = sim.kosPile(g, m[0]);
      const target = sim.kosPile(g, m[1]).at(-1);
      const list = [...pile.slice(-m[2]), target].filter(Boolean).map((c) => cards.get(c).node);
      if (!target) list.push(holes[m[1]]);
      list.forEach((x) => x.classList.add('glow'));
      setTimeout(() => list.forEach((x) => x.classList.remove('glow')), 1800);
    } },
    { icon: '🔄', text: 'Boshidan', fn: ctx.again },
  ]);
  const fit = () => {
    if (!ctx.alive() || !table.isConnected) return;
    measure();
    table.style.setProperty('--cw', `${size.w}px`);
    paint(true);
  };
  fit();
  addEventListener('resize', fit);
  return () => removeEventListener('resize', fit);
}
