// Rangli suvlar: idishni bosing, keyin quyiladigan idishni bosing.
import { el, button, wait } from './yakka.js';
import { sound, buzz } from './fx.js';

const sim = globalThis.yakkaSim;

export function mount(ctx) {
  let t = sim.suvLevel(ctx.level);
  let past = [];
  let pick = -1;
  let busy = false;
  let next = null; // quyish paytida bosilgan idish
  const rack = el('div', 'rack');
  const note = el('p', 'tip');
  ctx.root.append(rack, note);

  const layer = (c) => el('i', `w${c}`);
  function paint() {
    const n = t.length;
    const row = n <= 5 ? n : Math.ceil(n / 2);
    rack.style.setProperty('--row', row);
    rack.classList.toggle('one', n <= 5);
    rack.replaceChildren(...t.map((x, i) => {
      const b = button(`tube${i === pick ? ' up' : ''}${sim.full(x) ? ' full' : ''}`, '', () => tap(i));
      b.ariaLabel = `${i + 1}-idish, ${x.length} qavat`;
      b.append(el('span', 'glass', x.map(layer)));
      return b;
    }));
  }
  function lift(i) {
    pick = i;
    [...rack.children].forEach((b, k) => b.classList.toggle('up', k === i));
  }
  async function tap(i) {
    if (busy) {
      next = i;
      return;
    }
    if (pick < 0) {
      if (!t[i].length || sim.full(t[i])) return;
      sound('pop');
      lift(i);
      return;
    }
    if (pick === i) return lift(-1);
    const n = sim.pourable(t, pick, i);
    if (!n) {
      const b = rack.children[i];
      b.classList.remove('no');
      requestAnimationFrame(() => b.classList.add('no'));
      sound('miss');
      return t[i].length && !sim.full(t[i]) ? lift(i) : lift(-1);
    }
    return flow(pick, i, n);
  }
  async function flow(a, b, n) {
    busy = true;
    past.push(t);
    t = sim.pour(t, a, b);
    const [from, to] = [rack.children[a], rack.children[b]];
    const [r, q] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
    const side = q.left + q.width / 2 > innerWidth / 2 ? 1 : -1; // egilgan idish ekrandan chiqib ketmasin
    from.style.zIndex = 5;
    from.style.transform = `translate(${q.left - r.left - side * r.width * 0.62}px, ${q.top - r.top - r.height * 0.5}px) rotate(${side * 68}deg)`;
    await wait(230);
    const c = from.querySelector('i:last-child').className;
    const jet = el('span', `jet ${c}`);
    jet.style.setProperty('--to', `${(t[b].length - n) * 22}%`);
    to.append(jet);
    sound('card');
    const [out, into] = [from.firstChild, to.firstChild];
    [...out.children].slice(-n).forEach((x) => (x.style.height = 0));
    for (let k = 0; k < n; k++) {
      const x = el('i', c);
      x.style.height = 0;
      into.append(x);
      x.getBoundingClientRect();
      x.style.height = '';
    }
    await wait(130 + n * 70);
    jet.remove();
    from.style.transform = '';
    await wait(170);
    if (!ctx.alive()) return;
    pick = -1;
    paint();
    if (sim.full(t[b])) {
      rack.children[b].classList.add('pop');
      sound('coin');
      buzz('move');
    }
    busy = false;
    if (sim.suvDone(t)) return void ctx.win();
    if (stuck()) note.textContent = 'Yurish qolmadi. Bir qadam qaytaring yoki idish qoʻshing 👇';
    else note.textContent = '';
    if (next !== null) {
      const i = next;
      next = null;
      tap(i);
    }
  }
  const stuck = () => t.every((_, a) => t.every((__, b) => !sim.pourable(t, a, b) || (t[a].every((c) => c === t[a][0]) && !t[b].length)));

  ctx.tools([
    { icon: '↩️', text: 'Qaytarish', fn: () => {
      if (busy || !past.length) return;
      const extra = t.length - past.at(-1).length; // qo'shilgan idish yo'qolmaydi
      t = [...past.pop(), ...Array(extra).fill([])];
      pick = -1;
      note.textContent = '';
      paint();
    } },
    { icon: '🧪', text: '+1 idish', key: 'idish', can: () => !busy && t.length < 14, fn: () => {
      t = [...t, []];
      pick = -1;
      note.textContent = '';
      paint();
      sound('pop');
    } },
    { icon: '🔄', text: 'Boshidan', fn: () => {
      if (busy) return;
      t = sim.suvLevel(ctx.level);
      past = [];
      pick = -1;
      note.textContent = '';
      paint();
    } },
  ]);
  paint();
}
