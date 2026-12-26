// Avtobus bekati: yo'li ochiq odamchalarni o'z rangidagi avtobusga chiqarish.
// Hisob darhol yuradi, ko'rinish esa orqasidan yetib boradi: tez-tez bossa ham adashmaydi.
import { el, pic, button, wait } from './yakka.js';
import { sound, buzz } from './fx.js';

const sim = globalThis.yakkaSim;
const HUE = [['#ff5c7c', '#d92a50'], ['#4aa8ff', '#1c74d4'], ['#ffc83d', '#e09a00'], ['#5fd07a', '#2b9c4a'], ['#b47bff', '#8145d8'], ['#ff9a4d', '#dd6a14'], ['#35d0cf', '#109a9c'], ['#ff8fd0', '#dd4fa2']];
const HAIR = ['#3a2418', '#6b3d1e', '#1f1a24', '#a8612a'];

function man(c, i) {
  const [a, b] = HUE[c];
  const long = i % 2;
  return `<svg viewBox="0 0 60 66" aria-hidden="true"><ellipse cx="30" cy="61" rx="17" ry="4" fill="#000" opacity=".16"/><rect x="19" y="46" width="9" height="15" rx="4.5" fill="${b}"/><rect x="32" y="46" width="9" height="15" rx="4.5" fill="${b}"/>
    <rect x="8" y="33" width="9" height="19" rx="4.5" fill="${b}"/><rect x="43" y="33" width="9" height="19" rx="4.5" fill="${b}"/><path d="M13 42c0-10 7-14 17-14s17 4 17 14v7c0 5-34 5-34 0z" fill="${a}"/>
    ${long ? `<path d="M13 20c0 14 0 18 4 18h26c4 0 4-4 4-18z" fill="${HAIR[i % 4]}"/>` : ''}<circle cx="30" cy="20" r="15" fill="#ffd9b8"/><path d="M14 20C13 6 22 2 30 2s17 4 16 18c-3-7-8-9-16-9s-13 2-16 9z" fill="${HAIR[i % 4]}"/>
    <circle cx="24.500" cy="21" r="2.200" fill="#2b2030"/><circle cx="35.500" cy="21" r="2.200" fill="#2b2030"/><circle cx="20" cy="26" r="2.600" fill="#ff8f8f" opacity=".7"/><circle cx="40" cy="26" r="2.600" fill="#ff8f8f" opacity=".7"/><path class="mouth" d="M26 27q4 4 8 0" fill="none" stroke="#a3384e" stroke-width="1.800" stroke-linecap="round"/></svg>`;
}
function busArt(c) {
  const [a, b] = HUE[c];
  return `<svg viewBox="0 0 170 92" aria-hidden="true"><ellipse cx="85" cy="86" rx="74" ry="5" fill="#000" opacity=".16"/><rect x="6" y="10" width="158" height="66" rx="17" fill="${b}"/><rect x="6" y="8" width="158" height="60" rx="17" fill="${a}"/><rect x="6" y="50" width="158" height="7" fill="#fff" opacity=".75"/>
    ${[0, 1, 2].map((i) => `<rect x="${18 + i * 38}" y="18" width="31" height="27" rx="7" fill="#e9f7ff"/>`).join('')}<path d="M134 18h17c6 0 9 5 9 12v15h-26z" fill="#e9f7ff"/><circle cx="158" cy="60" r="4" fill="#fff6c2"/><path d="M20 14h90" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    ${[42, 126].map((x) => `<circle cx="${x}" cy="75" r="12" fill="#2d2a3a"/><circle cx="${x}" cy="75" r="5" fill="#c9cbd6"/>`).join('')}</svg>`;
}

export function mount(ctx) {
  const lv = sim.busLevel(ctx.level);
  const g = { w: lv.w, h: lv.h, cells: lv.cells.slice() };
  const { buses } = lv;
  let bus = 0; // hisobdagi avtobus
  let on = 0;
  let slots = sim.WAIT;
  const waiting = []; // { man, slot }
  let over = false;

  const road = el('div', 'road');
  const next = el('div', 'nexts');
  const spots = el('div', 'spots');
  const field = el('div', 'crowd');
  field.style.setProperty('--w', g.w);
  field.style.setProperty('--h', g.h);
  ctx.root.append(next, road, spots, field);

  // ---------- Ko'rinish: avtobuslar ----------
  const stands = buses.map(() => {
    let open;
    const ready = new Promise((r) => (open = r));
    return { ready, open, in: 0 };
  });
  let shown = -1;
  let carEl;
  async function arrive(i) {
    shown = i;
    next.replaceChildren(el('small', '', `Yana ${buses.length - i} ta avtobus`), ...buses.slice(i + 1, i + 5).map((c) => {
      const d = el('i');
      d.style.background = HUE[c][0];
      return d;
    }));
    carEl = pic('bus', busArt(buses[i]));
    carEl.append(el('div', 'heads', [0, 1, 2].map(() => el('span'))));
    road.replaceChildren(carEl);
    await carEl.animate([{ transform: 'translateX(-130%)' }, { transform: 'translateX(4%)', offset: 0.85 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }).finished.catch(() => 0);
    stands[i].open();
  }
  async function seated(i, face) {
    const seat = stands[i].in++;
    carEl.querySelectorAll('.heads span')[seat]?.append(pic('', face));
    carEl.classList.remove('hop');
    requestAnimationFrame(() => carEl.classList.add('hop'));
    sound('pop');
    if (stands[i].in < sim.SEATS) return;
    sound('coin');
    await wait(200);
    await carEl.animate([{ transform: 'none' }, { transform: 'translateX(140%)' }], { duration: 360, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => 0);
    if (!ctx.alive()) return;
    if (i + 1 < buses.length) arrive(i + 1);
    else ctx.win();
  }

  // ---------- Odamchalar ----------
  const men = new Map();
  const spotAt = (node) => {
    const [a, b] = [node.getBoundingClientRect(), ctx.root.getBoundingClientRect()];
    return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
  };
  const cellAt = (i) => {
    const r = field.getBoundingClientRect();
    const b = ctx.root.getBoundingClientRect();
    const s = r.width / g.w;
    return [r.left - b.left + (i % g.w + 0.5) * s, r.top - b.top + (Math.floor(i / g.w) + 0.5) * (r.height / g.h)];
  };
  async function go(m, points, speed = 0.62) {
    const frames = [];
    let long = 0;
    let was = m.at;
    const steps = [m.at, ...points].map((p) => {
      const d = Math.hypot(p[0] - was[0], p[1] - was[1]);
      was = p;
      return [p, (long += d)];
    });
    for (const [p, d] of steps) frames.push({ transform: `translate(${p[0] - m.base[0]}px, ${p[1] - m.base[1]}px)`, offset: long ? d / long : 1 });
    m.at = points.at(-1);
    m.node.classList.add('walk');
    await m.node.animate(frames, { duration: Math.max(90, long / speed), fill: 'forwards' }).finished.catch(() => 0);
    m.node.classList.remove('walk');
  }
  const later = (m, fn) => (m.line = m.line.then(fn));
  function board(m, i) {
    later(m, async () => {
      await stands[i].ready;
      if (!ctx.alive()) return;
      m.node.classList.remove('sit');
      await go(m, [spotAt(road)], 1);
      m.node.remove();
      seated(i, man(m.c, m.i));
    });
  }

  function crowd() {
    const s = field.clientWidth / g.w;
    g.cells.forEach((c, i) => {
      const box = el('span', c === 'x' ? 'wall' : 'spot');
      field.append(box);
      if (c === 'x' || c === null) return;
      const node = button('man', '', () => tap(i));
      node.dataset.i = i;
      node.innerHTML = man(c, i);
      node.style.cssText = `left:${(i % g.w) * (100 / g.w)}%;top:${Math.floor(i / g.w) * (100 / g.h)}%;width:${100 / g.w}%;height:${100 / g.h}%`;
      node.ariaLabel = `Odamcha, ${i % g.w + 1}-ustun, ${Math.floor(i / g.w) + 1}-qator`;
      men.set(i, { node, c, i, line: Promise.resolve(), at: null, base: null });
    });
    field.append(...[...men.values()].map((m) => m.node));
    return s;
  }
  function light() {
    for (const [i, m] of men) if (g.cells[i] !== null) m.node.classList.toggle('free', Boolean(sim.busPath(g, i)));
  }
  function bench() {
    spots.replaceChildren(...Array.from({ length: slots }, () => el('span')));
  }
  function tap(i) {
    if (over || g.cells[i] === null) return;
    const m = men.get(i);
    const path = sim.busPath(g, i);
    const mine = m.c === buses[bus];
    const slot = Array.from({ length: slots }, (_, k) => k).find((k) => !waiting.some((x) => x.slot === k));
    if (!path || (!mine && slot === undefined)) {
      m.node.classList.remove('no');
      requestAnimationFrame(() => m.node.classList.add('no'));
      sound('miss');
      return;
    }
    g.cells[i] = null;
    m.base = m.at = cellAt(i);
    m.node.classList.remove('free');
    m.node.classList.add('go');
    buzz('move');
    sound('move');
    const points = path.slice(1).map(cellAt);
    points.push([cellAt(path.at(-1))[0], cellAt(path.at(-1))[1] - field.clientWidth / g.w * 0.8]);
    later(m, () => go(m, points));
    if (mine) {
      board(m, bus);
      on++;
      while (on === sim.SEATS && bus < buses.length - 1) {
        bus++;
        on = 0;
        for (const x of waiting.slice()) if (x.man.c === buses[bus] && on < sim.SEATS) {
          waiting.splice(waiting.indexOf(x), 1);
          board(x.man, bus);
          on++;
        }
      }
    } else {
      waiting.push({ man: m, slot });
      later(m, async () => {
        await go(m, [spotAt(spots.children[slot])], 0.8);
        m.node.classList.add('sit');
      });
    }
    light();
    spots.classList.toggle('hot', waiting.length >= slots - 1);
    check();
  }
  async function check() {
    if (waiting.length < slots || g.cells.some((c, i) => c === buses[bus] && sim.busPath(g, i))) return;
    over = true;
    await wait(900);
    ctx.lose('Bekat toʻlib qoldi, kerakli rang esa yopiq.', slots < 8 ? { key: 'joy', text: '+1 kutish joyi', fn: () => {
      over = false;
      more();
    } } : null);
  }
  function more() {
    slots++;
    spots.append(el('span', 'new'));
    // Joylar surildi: kutib turganlar o'z joyiga qayta turadi.
    for (const { man: m, slot } of waiting) later(m, () => go(m, [spotAt(spots.children[slot])], 0.8));
    spots.classList.remove('hot');
    sound('pop');
  }
  ctx.tools([
    { icon: '🪑', text: '+1 joy', key: 'joy', can: () => slots < 8 && !over, no: 'Boshqa joy sigʻmaydi.', fn: more },
    { icon: '🔄', text: 'Boshidan', fn: ctx.again },
  ]);
  bench();
  crowd();
  light();
  arrive(0);
}
