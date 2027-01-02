// "Kafe bekasi" ekrani. Hisob shu telefonda darhol yuradi, bosishlar to'planib serverga boradi va u ham xuddi shuni hisoblaydi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { how, hint, seats } from './race.js';
import './kafe-sim.js';

export { how, hint };
export const quiet = true;
export const clock = true;
const sim = globalThis.kafeSim;
const { TIME, FOOD, NAMES } = sim;
const READY = 3000;
const PIC = ['☕️', '🍵', '🥟', '🍩', '🍦', '🍰'];
const FACE = ['👩', '👨', '👵', '👴', '👧', '👦', '👱‍♀️', '🧔'];
let my = null;

const now = () => Math.floor((performance.now() - my.zero) / my.scale) - READY;
function flush() {
  if (!my.queue.length || my.g.status !== 'active') return;
  my.ui.send(my.queue.splice(0, 20).map((x) => x.join(':')).join());
  my.n++;
  my.sent = performance.now();
}
function press(a) {
  const t = now();
  if (my.g.status !== 'active' || t < 0 || t >= TIME) return;
  const before = sim.stage(my.s, a, t);
  sim.tap(my.s, t, a);
  my.queue.push([t, a]);
  if (my.queue.length === 1) my.first = performance.now();
  if (before === 'idle') sound('card');
  else if (before === 'cook' || (before === 'ready' && my.s.on[a] >= 0)) {
    sound('pop');
    const el = my.food[a];
    el.classList.remove('no');
    requestAnimationFrame(() => el.classList.add('no'));
  }
  paint();
}
function float(box, text, cls) {
  const el = make('b', `tip ${cls}`, text);
  box.append(el);
  setTimeout(() => el.remove(), 1000);
}
function news() {
  for (const [n, what, i, gain] of my.s.news) {
    if (n <= my.seen) continue;
    my.seen = n;
    if (what === 'burnt') {
      sound('miss');
      float(my.food[i], 'Kuydi! 🗑', 'bad');
    } else {
      float(my.guests[i], what === 'lost' ? `😡 −${-gain}` : `+${gain}${what === 'happy' ? ' 😍' : ''}`, what === 'lost' ? 'bad' : '');
      sound(what === 'happy' ? 'coin' : what === 'lost' ? 'hit' : 'check');
      buzz(what === 'happy' ? 'win' : what === 'lost' ? 'loss' : 'pop');
    }
  }
}
function paint() {
  const t = now();
  my.s.spots.forEach((g, i) => {
    const el = my.guests[i];
    const key = g ? `${g.k}:${g.need}` : '';
    if (el.dataset.key !== key) {
      if (g && !el.dataset.key.startsWith(`${g.k}:`)) el.classList.add('come');
      el.dataset.key = key;
      el.classList.toggle('empty', !g);
      el.querySelector('.ask-row').replaceChildren(...(g ? g.need.map((a) => make('i', '', PIC[a])) : []));
    }
    if (!g) {
      el.querySelector('.who-face').textContent = '';
      el.classList.remove('come');
      return;
    }
    const left = Math.max(0, 1 - (t - g.at) / g.long);
    el.querySelector('.who-face').textContent = left < 0.25 ? '😠' : FACE[g.face];
    const bar = el.querySelector('.wait i');
    bar.style.width = `${left * 100}%`;
    bar.style.background = left > 0.5 ? '#35c46e' : left > 0.25 ? '#ffb52e' : '#ff4d5e';
  });
  my.food.forEach((el, a) => {
    const stage = sim.stage(my.s, a, t);
    const wanted = my.s.spots.some((g) => g?.need.includes(a));
    const cls = `dish ${stage}${wanted ? ' wanted' : ''}${el.classList.contains('no') ? ' no' : ''}`;
    if (el.className !== cls) {
      if (stage === 'ready' && !el.className.includes('ready')) sound('check');
      el.className = cls;
      el.querySelector('small').textContent = { idle: NAMES[a][0].toUpperCase() + NAMES[a].slice(1), cook: 'kuting...', ready: wanted ? 'BERING!' : 'tayyor', burnt: 'kuydi! 🗑' }[stage];
    }
    const [cook, burn] = FOOD[a];
    const gone = t - my.s.on[a];
    const part = stage === 'cook' ? gone / cook : stage === 'ready' && burn ? 1 - (gone - cook) / burn : 0;
    el.style.setProperty('--p', `${part * 360}deg`);
  });
  if (my.shown !== my.s.score) my.score.textContent = my.shown = my.s.score;
}
function loop() {
  if (!my.box.isConnected) {
    my.on = false;
    return;
  }
  const t = now();
  if (my.g.status === 'active') {
    if (t >= 0) sim.run(my.s, t);
    news();
    paint();
    if (my.queue.length && (performance.now() - my.first > 1100 || my.queue.length > 14 || t >= TIME - 400)) flush();
    const word = t < 0 ? String(Math.ceil(-t / 1000)) : t < 900 ? 'Ochildik! 🔔' : t >= TIME ? 'Yopildik! 🌙' : '';
    if (my.big.textContent !== word) my.big.textContent = word;
  }
  requestAnimationFrame(loop);
}
// Server ko'rgan holatdan davom etadi (qayta kirganda yoki aloqa uzilganda).
function resume(g, ui) {
  my.scale = g.limit / g.ms;
  my.zero = performance.now() - ui.age() - (g.limit - g.time);
  my.s = structuredClone(g.cafe);
  Object.assign(my, { n: g.n, queue: [], seen: g.cafe.count, shown: null, sent: performance.now() });
}
export const rejoined = (g, ui) => resume(g, ui);
export function frame(g, ui) {
  my.g = g;
  my.ui = ui;
  if (g.status === 'active' && (g.n > my.n || (g.n < my.n && performance.now() - my.sent > 4000))) resume(g, ui);
  seats(my.top, g, ui, (s) => `😍 ${s.served}${s.lost ? ` · 😡 ${s.lost}` : ''}`, (s, i) => (i === g.me && g.status === 'active' ? my.s.score : s.score));
  my.score = my.top.querySelector(`[data-seat="${g.me}"] .score b`);
  my.shown = null;
  if (g.status === 'done') {
    my.big.textContent = 'Yopildik! 🌙';
    my.kitchen.hidden = true;
    my.guests.forEach((el) => el.classList.add('empty'));
  }
  if (!my.on) {
    my.on = true;
    requestAnimationFrame(loop);
  }
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, g, ui, top: make('div'), box: make('div', 'cafe'), big: make('b', 'cafe-word'), kitchen: make('div', 'kitchen') };
    resume(g, ui);
    my.guests = my.s.spots.map(() => {
      const el = make('div', 'visitor empty', '<span class="ask-row"></span><b class="who-face"></b><span class="wait"><i></i></span>');
      el.dataset.key = '';
      return el;
    });
    const hall = make('div', 'hall');
    hall.append(...my.guests);
    my.food = PIC.map((pic, a) => {
      const el = make('button', 'dish idle', `<span class="plate"><b>${pic}</b></span><small></small>`);
      el.type = 'button';
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        press(a);
      });
      el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && press(a));
      return el;
    });
    my.food.forEach((el, a) => (el.querySelector('small').textContent = NAMES[a][0].toUpperCase() + NAMES[a].slice(1)));
    my.kitchen.append(...my.food);
    my.box.append(hall, my.big, my.kitchen);
    my.foot = ui.text('p', 'quiz-foot', 'Bir bosish - pishirish, tayyor boʻlgach yana bosish - berish');
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.box, my.foot);
  frame(g, ui);
}
