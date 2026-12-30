// "Harflardan so'z" ekrani: doira shaklidagi harflarni barmoq bilan ulash.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { how, hint, seats } from './race.js';
import { onStage, feel } from './davra3.js';

export { how, hint };
export const mood = feel;
export const quiet = true;
export const clock = true;
const BIG = { O: 'Oʻ', G: 'Gʻ', S: 'Sh', C: 'Ch' };
const upper = (c) => BIG[c] || c.toUpperCase();
export const word = (w) => [...w].map(upper).join('');
const small = (w) => word(w).toLowerCase();
let my = null;

export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = g.phase === 'play' ? part : '0%';
}
const spot = (k, n) => {
  const a = (k / n) * Math.PI * 2 - Math.PI / 2;
  return [50 + Math.cos(a) * 34, 50 + Math.sin(a) * 34];
};
function lines(e) {
  const pts = my.path.map((k) => spot(my.places[k], my.letters.length));
  if (e && pts.length) {
    const box = my.wheel.getBoundingClientRect();
    pts.push([((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100]);
  }
  my.line.setAttribute('points', pts.map((p) => p.join()).join(' '));
  [...my.wheel.querySelectorAll('.ltr')].forEach((el, k) => el.classList.toggle('on', my.path.includes(k)));
  if (my.path.length) {
    my.word.textContent = my.path.map((k) => upper(my.letters[k])).join('');
    my.word.className = 'spell';
  }
}
function pick(e) {
  const box = my.wheel.getBoundingClientRect();
  const [x, y] = [((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100];
  const n = my.letters.length;
  const k = [...my.letters].findIndex((_, i) => {
    const [a, b] = spot(my.places[i], n);
    return Math.hypot(a - x, b - y) < 11.5;
  });
  if (k >= 0) {
    // Orqaga qaytsa, oxirgi harf olib tashlanadi.
    if (my.path.at(-2) === k) {
      my.path.pop();
      sound('pop');
    } else if (!my.path.includes(k)) {
      my.path.push(k);
      sound('pop');
      buzz('pop');
    }
  }
  lines(e);
}
function release() {
  if (!my?.hold) return;
  my.hold = false;
  const got = my.path.map((k) => my.letters[k]).join('');
  my.path = [];
  lines();
  if (got.length < 3) {
    my.word.textContent = got.length ? 'Kamida 3 ta harf' : '';
    return;
  }
  if (my.g.status === 'active' && my.g.phase === 'play' && my.g.mine) my.ui.send(got);
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

function wheel() {
  my.places = [...my.letters].map((_, k) => k);
  my.wheel = make('div', 'wheel', '<svg viewBox="0 0 100 100" aria-hidden="true"><polyline fill="none" stroke="#ffd54f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  my.line = my.wheel.querySelector('polyline');
  my.wheel.append(...[...my.letters].map((c) => make('b', 'ltr', upper(c))));
  const place = () => [...my.wheel.querySelectorAll('.ltr')].forEach((el, k) => {
    const [x, y] = spot(my.places[k], my.letters.length);
    Object.assign(el.style, { left: `${x}%`, top: `${y}%` });
  });
  place();
  const mix = button('mix', '🔄', () => {
    for (let k = my.places.length - 1; k; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [my.places[k], my.places[j]] = [my.places[j], my.places[k]];
    }
    place();
    sound('card');
  }, 'Harflarni aralashtirish');
  my.wheel.append(mix);
  my.wheel.onpointerdown = (e) => {
    if (e.target.closest('.mix')) return;
    e.preventDefault();
    my.hold = true;
    my.path = [];
    my.wheel.setPointerCapture?.(e.pointerId);
    pick(e);
  };
  my.wheel.onpointermove = (e) => my.hold && pick(e);
}
function answer(g) {
  const { how: end, word: w, gain } = g.last;
  my.word.textContent = { yes: `${word(w)} +${gain}`, again: `${word(w)} topilgan`, no: `${word(w)}: lugʻatda yoʻq` }[end];
  my.word.className = `spell ${end}`;
  sound(end === 'yes' ? 'coin' : 'miss');
  buzz(end === 'yes' ? 'win' : 'hit');
}
function list(g) {
  const open = g.phase === 'show';
  my.found.className = `got-words${open ? ' all' : ''}`;
  const words = open ? [...g.all].sort((a, b) => a.length - b.length) : [...g.got].reverse();
  my.found.replaceChildren(...words.map((w) => make('span', open && !g.got.includes(w) ? 'missed' : '', small(w))));
  my.sizes.replaceChildren(...g.sizes.map(([n, all]) => {
    const got = g.got.filter((w) => w.length === n).length;
    return make('span', got === all ? 'full' : '', `<small>${n} harfli</small><b>${got}/${all}</b>`);
  }));
}
const mark = (g) => `${g.id}${g.q}${g.phase}${g.status}`;
export function frame(g, ui) {
  if (my.at !== mark(g)) return render(my.root, g, ui); // raund tugadi yoki yangisi boshlandi
  const fresh = my.g && my.g.q === g.q && g.n > my.g.n;
  const before = my.g?.q === g.q ? my.g.seats : null;
  my.g = g;
  my.ui = ui;
  seats(my.top, g, ui, (s) => (g.phase === 'show' && g.status !== 'done' ? `+${s.gain}` : g.status === 'done' ? `${s.words} ta soʻz` : `${s.found} ta soʻz`));
  onStage(my.top, 'harf', g, ui, (s) => {
    const best = Math.max(...g.seats.map((x) => (g.phase === 'show' ? x.gain : x.score)));
    if (g.status === 'done') return { pose: s.place === 1 ? 'shod' : 'chapak' };
    return { pose: g.phase !== 'show' ? 'yoz' : s.gain === best && best ? 'shod' : 'chapak' };
  }, () => frame(my.g, my.ui));
  if (before) g.seats.forEach((s, i) => s.found > before[i].found && feel(i, 'shod', true)); // soʻz topgan odam quvonadi
  list(g);
  if (fresh && g.last && !my.hold) answer(g);
}
export function render(root, g, ui) {
  const at = mark(g);
  if (my?.at !== at) {
    my = { root, at, id: g.id, g: my?.id === g.id ? my.g : null, letters: g.letters, path: [], top: make('div'), sizes: make('div', 'word-sizes'), found: make('div', 'got-words'), word: ui.text('p', 'spell', '') };
    const time = make('span', 'quiz-time', '<i></i>');
    if (g.phase === 'show' || g.status === 'done') root.replaceChildren(my.top, ui.text('p', 'pick-ask', g.status === 'done' ? hint(g, ui) : `${g.q + 1}-raund tugadi`), my.sizes, my.found, ui.text('p', 'quiz-foot', g.got.length < g.all?.length ? 'Xira turganlarini topmadingiz' : 'Hammasini topdingiz! 👏'));
    else {
      wheel();
      my.word.textContent = 'Harflarni ulang 👇';
      root.replaceChildren(my.top, my.sizes, my.found, my.word, my.wheel, time);
    }
  }
  frame(g, ui);
}
