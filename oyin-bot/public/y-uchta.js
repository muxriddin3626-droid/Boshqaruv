// Uchtasini top: ustma-ust toshlardan 3 ta bir xilini pastga yig'ish.
import { el, button, wait } from './yakka.js';
import { sound, buzz } from './fx.js';

const sim = globalThis.yakkaSim;
const PIC = ['🌸', '🍓', '🦋', '🍋', '🧁', '🍇', '🌻', '💎', '🍉', '🎀', '🐞', '🍩', '🌙', '🍀', '🍑', '🐚', '🍭', '🌹'];

export function mount(ctx) {
  let tiles = sim.uchtaLevel(ctx.level);
  let tray = []; // { id, k }
  let past = [];
  let over = false;
  const field = el('div', 'pile');
  const shelf = el('div', 'shelf', Array.from({ length: sim.TRAY }, () => el('span')));
  ctx.root.append(field, shelf);
  const nodes = new Map();
  const w = Math.max(...tiles.map((t) => t.x)) + 2;
  const h = Math.max(...tiles.map((t) => t.y)) + 2;
  field.style.setProperty('--w', w);
  field.style.setProperty('--h', h);

  function node(t) {
    const b = button('tile', '', () => take(t.id));
    b.append(el('i', '', PIC[t.k]));
    b.style.cssText = `left:${(t.x / w) * 100}%;top:${(t.y / h) * 100}%;z-index:${t.z * 20 + t.y + 1}`;
    b.style.setProperty('--z', t.z);
    b.dataset.i = t.id;
    nodes.set(t.id, b);
    return b;
  }
  function paint() {
    nodes.clear();
    field.replaceChildren(...tiles.map(node));
    light();
    slots();
  }
  function light() {
    for (const t of tiles) {
      const free = sim.isFree(tiles, t);
      nodes.get(t.id).classList.toggle('dim', !free);
      nodes.get(t.id).ariaLabel = `${PIC[t.k]}${free ? '' : ', yopiq'}`;
    }
  }
  function slots(hide = -1) {
    [...shelf.children].forEach((s, i) => {
      const t = tray[i];
      s.className = t ? 'has' : '';
      s.replaceChildren(...(t ? [el('i', t.id === hide ? 'hid' : '', PIC[t.k])] : []));
    });
    shelf.classList.toggle('hot', tray.length >= 5);
  }
  async function take(id) {
    if (over) return;
    const t = tiles.find((x) => x.id === id);
    if (!t) return;
    const b = nodes.get(id);
    if (!sim.isFree(tiles, t)) {
      b.classList.remove('no');
      requestAnimationFrame(() => b.classList.add('no'));
      sound('miss');
      return;
    }
    const from = b.getBoundingClientRect();
    tiles = tiles.filter((x) => x !== t);
    b.remove();
    nodes.delete(id);
    // Bir xillari yonma-yon turadi.
    const last = tray.findLastIndex((x) => x.k === t.k);
    tray.splice(last < 0 ? tray.length : last + 1, 0, t);
    past.push(t);
    const at = tray.indexOf(t);
    const three = tray.filter((x) => x.k === t.k).length === 3;
    if (!three && tray.length >= sim.TRAY) over = true;
    light();
    slots(id);
    sound('pop');
    buzz('move');
    const to = shelf.children[at].getBoundingClientRect();
    const fly = el('b', 'tile fly', el('i', '', PIC[t.k]));
    fly.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
    document.body.append(fly);
    if (three) {
      tray = tray.filter((x) => x.k !== t.k);
      past = past.filter((x) => tray.includes(x));
    }
    const end = !tiles.length && !tray.length;
    await fly.animate([{ transform: 'none' }, { transform: `translate(${(to.left - from.left) * 0.4}px, ${(to.top - from.top) * 0.3 - 26}px) scale(1.12)`, offset: 0.4 }, { transform: `translate(${to.left - from.left + (to.width - from.width) / 2}px, ${to.top - from.top + (to.height - from.height) / 2}px) scale(${to.width / from.width})` }], { duration: 270, easing: 'ease-in-out' }).finished.catch(() => 0);
    fly.remove();
    if (!ctx.alive()) return;
    if (three) {
      const s = shelf.children[at];
      [...shelf.children].forEach((x) => x.firstChild?.textContent === PIC[t.k] && x.classList.add('boom'));
      s.firstChild?.classList.remove('hid');
      sound('coin');
      await wait(190);
    }
    if (!ctx.alive()) return;
    slots();
    if (end) return void ctx.win();
    if (over) {
      await wait(250);
      ctx.lose('Pastdagi 7 ta joy toʻlib qoldi.', { key: 'uch', text: '3 tasini qaytarish', fn: () => {
        over = false;
        back(3);
      } });
    }
  }
  function back(n) {
    for (let i = 0; i < n && past.length; i++) {
      const t = past.pop();
      tray = tray.filter((x) => x !== t);
      tiles.push(t);
    }
    paint();
    sound('card');
  }
  ctx.tools([
    { icon: '↩️', text: 'Qaytarish', key: 'orqa', can: () => past.length > 0 && !over, fn: () => back(1) },
    { icon: '🔀', text: 'Aralashtirish', key: 'mix', can: () => tiles.length > 2 && !over, fn: () => {
      tiles = sim.uchtaMix(tiles, tray.map((t) => t.k), Math.random);
      paint();
      field.classList.remove('mix');
      requestAnimationFrame(() => field.classList.add('mix'));
      sound('card');
    } },
    { icon: '🔄', text: 'Boshidan', fn: ctx.again },
  ]);
  paint();
}
