// "Mushukcha tarbiyasi" ekrani. Hisob shu telefonda darhol yuradi, bosishlar to'planib serverga boradi va u ham xuddi shuni hisoblaydi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { how, hint, seats } from './race.js';
import { cat } from './mushukcha.js';
import './mushuk-sim.js';

export { how, hint };
export const quiet = true;
export const clock = true;
const sim = globalThis.mushukSim;
const { TIME, STEP, STEPS } = sim;
const READY = 3000;
const PIC = ['🐟', '🥛', '🛁', '🧶', '🤚', '😴'];
const NAME = ['Baliq', 'Sut', 'Vanna', 'Oʻyin', 'Silash', 'Uyqu'];
const TODO = ['Baliqni bosib yediring!', 'Sut kosasini bosib turing!', 'Koʻpiklarni yoring!', 'Koptokni tuting!', 'Mushukchani silang!', 'Chiroqlarni oʻchiring!'];
// Koptok, ko'pik va chiroqlar turadigan joylar (foizda).
const SPOTS = [[20, 34], [76, 28], [50, 16], [80, 62], [18, 66], [50, 80]];
let my = null;

const now = () => Math.floor((performance.now() - my.zero) / my.scale) - READY;
function flush() {
  if (!my.queue.length || my.g.status !== 'active') return;
  my.ui.send(my.queue.splice(0, 20).map((x) => x.join(':')).join());
  my.n++;
  my.sent = performance.now();
}
function act(a) {
  const t = now();
  if (my.g.status !== 'active' || t < 0 || t >= TIME) return false;
  const was = [my.s.k, my.s.on, my.s.left];
  const count = my.s.count;
  sim.tap(my.s, t, a);
  // Hisobga ta'sir qilmagan bosish serverga ketmaydi.
  if (count === my.s.count && was[0] === my.s.k && was[1] === my.s.on && was[2] === my.s.left) return false;
  my.queue.push([t, a]);
  if (my.queue.length === 1) my.first = performance.now();
  news();
  paint();
  return true;
}
const step = () => act(STEP);

function float(text, cls = '', x = 50, y = 30) {
  const el = make('b', `tip ${cls}`, text);
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  my.room.append(el);
  setTimeout(() => el.remove(), 1000);
}
function news() {
  for (const [n, what, a, gain] of my.s.news) {
    if (n <= my.seen) continue;
    my.seen = n;
    if (what === 'pick') {
      sound('check');
      begin(a);
    } else if (what === 'wrong') {
      float(`Yoʻq! −${-gain}`, 'bad');
      sound('miss');
      buzz('loss');
      mood('sad', 600);
      my.tools[a].classList.remove('no');
      requestAnimationFrame(() => my.tools[a].classList.add('no'));
      setTimeout(() => my.tools[a].classList.remove('no'), 600);
    } else if (what === 'lost') {
      float(`😿 −${-gain}`, 'bad');
      sound('hit');
      mood('sad', 900);
    } else {
      float(`+${gain} ${what === 'grow' ? '👑' : '💖'}`);
      sound(what === 'grow' ? 'win' : 'coin');
      buzz('win');
      mood(a === 5 ? 'sleep' : 'love', 850);
      hearts();
      if (what === 'grow') float('Mushukcha ulgʻaydi! 🎉', 'grow', 50, 8);
    }
  }
}
function hearts() {
  for (let i = 0; i < 7; i++) {
    const h = make('i', 'puff', ['💗', '💖', '✨'][i % 3]);
    h.style.cssText = `left:${26 + Math.random() * 48}%;top:${36 + Math.random() * 28}%;--x:${Math.round(Math.random() * 70 - 35)}px;animation-delay:${i * 45}ms`;
    my.room.append(h);
    setTimeout(() => h.remove(), 1400);
  }
}
function mood(name, ms) {
  my.mood = name;
  my.until = performance.now() + ms;
}
// Tanlangan ish uchun ekranga kerakli narsalar chiqadi.
function begin(a) {
  my.work = a;
  my.worked = my.s.k;
  my.play.replaceChildren();
  my.play.className = `play w${a}`;
  const thing = (pic, [x, y], fn, cls = '') => {
    const el = make('button', `toy ${cls}`, pic);
    el.type = 'button';
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      fn(el, e);
    });
    my.play.append(el);
    return el;
  };
  if (a === 0) thing('🐟', [50, 76], (el) => {
    if (!step()) return;
    sound('pop');
    el.classList.remove('bite');
    requestAnimationFrame(() => el.classList.add('bite'));
    if (my.s.on) mood('eat', 260);
  }, 'big');
  if (a === 1) {
    const el = thing('🥛', [50, 76], () => (my.hold = true), 'big');
    el.append(make('small', '', 'bosib turing'));
  }
  if (a === 2 || a === 5) SPOTS.slice(0, STEPS[a]).forEach((at) => thing(a === 2 ? '' : '💡', at, (el) => {
    if (el.classList.contains('off') || !step()) return;
    el.classList.add('off');
    sound(a === 2 ? 'pop' : 'move');
  }, a === 2 ? 'foam' : 'lamp'));
  if (a === 3) {
    let k = 0;
    thing('🧶', SPOTS[0], (el) => {
      if (!step()) return;
      sound('pop');
      k++;
      [el.style.left, el.style.top] = SPOTS[(k * 2 + my.s.k) % SPOTS.length].map((v) => `${v}%`);
      el.style.rotate = `${k * 200}deg`;
    }, 'yarn');
  }
  if (a === 4) my.rub = null;
}
function rub(e) {
  if (my.work !== 4 || !my.s.on) return;
  const [x, y] = [e.clientX, e.clientY];
  if (!my.rub) {
    my.rub = [x, y, 0];
    return;
  }
  my.rub[2] += Math.hypot(x - my.rub[0], y - my.rub[1]);
  my.rub[0] = x;
  my.rub[1] = y;
  if (my.rub[2] < 38 || !step()) return;
  my.rub[2] = 0;
  const r = my.room.getBoundingClientRect();
  const h = make('i', 'puff', '💗');
  h.style.cssText = `left:${x - r.left}px;top:${y - r.top}px;--x:0px`;
  my.room.append(h);
  setTimeout(() => h.remove(), 1000);
  if (my.s.on) mood('happy', 420);
}
function paint() {
  const t = now();
  const { s } = my;
  const live = my.g.status === 'active' && t < TIME;
  const asks = live && t >= s.at;
  if (my.work >= 0 && (!s.on || my.worked !== s.k || !live)) {
    my.work = -1;
    my.hold = false;
    my.play.replaceChildren();
    my.play.className = 'play';
  }
  if (s.on && live && (my.work < 0 || my.worked !== s.k)) begin(s.a); // qayta kirganda
  const timed = performance.now() < my.until;
  const face = timed ? my.mood : !live ? 'happy' : !asks ? 'happy' : s.on ? { 2: 'bath', 4: 'happy', 5: 'sleep' }[s.a] || 'want' : t - s.at > sim.patience(s.k) * 0.6 ? 'sad' : 'want';
  const level = sim.level(s);
  const key = `${face}${level}`;
  if (my.face !== key) {
    my.face = key;
    my.pet.innerHTML = cat(face, my.g.me, level);
  }
  const say = asks && !s.on ? `${PIC[s.a]}` : '';
  if (my.said !== say) {
    my.said = say;
    my.bubble.hidden = !say;
    my.bubble.firstChild.textContent = say;
  }
  my.room.classList.toggle('night', Boolean(s.on && s.a === 5));
  my.wait.firstChild.style.width = `${asks ? Math.max(0, 1 - (t - s.at) / sim.patience(s.k)) * 100 : 100}%`;
  const word = asks && s.on ? TODO[s.a] : asks ? 'Mushukcha nima xohlayapti?' : '';
  if (my.todo.textContent !== word) my.todo.textContent = word;
  const part = s.on ? 1 - s.left / STEPS[s.a] : 0;
  my.done.firstChild.style.width = `${part * 100}%`;
  my.done.classList.toggle('on', s.on && live);
  my.kit.classList.toggle('busy', s.on || !asks);
  if (my.shown !== s.score) my.score.textContent = my.shown = s.score;
}
function loop() {
  if (!my.box.isConnected) {
    my.on = false;
    return;
  }
  const t = now();
  if (my.g.status === 'active') {
    if (t >= 0) sim.run(my.s, t);
    if (my.hold && my.s.on && my.s.a === 1 && t - my.s.tap > 210 && step()) {
      sound('move');
      if (my.s.on) mood('eat', 260);
    }
    news();
    paint();
    if (my.queue.length && (performance.now() - my.first > 1100 || my.queue.length > 14 || t >= TIME - 400)) flush();
    const word = t < 0 ? String(Math.ceil(-t / 1000)) : t < 800 ? 'Boshladik!' : t >= TIME ? 'Vaqt tugadi! 🌙' : '';
    if (my.big.textContent !== word) my.big.textContent = word;
  } else if (performance.now() - my.until < 400) paint();
  requestAnimationFrame(loop);
}
// Server ko'rgan holatdan davom etadi (qayta kirganda yoki aloqa uzilganda).
function resume(g, ui) {
  my.scale = g.limit / g.ms;
  my.zero = performance.now() - ui.age() - (g.limit - g.time);
  my.s = structuredClone(g.cat);
  Object.assign(my, { n: g.n, queue: [], seen: g.cat.count, shown: null, sent: performance.now(), work: -1, hold: false });
}
export const rejoined = (g, ui) => resume(g, ui);
export function frame(g, ui) {
  my.g = g;
  my.ui = ui;
  if (g.status === 'active' && (g.n > my.n || (g.n < my.n && performance.now() - my.sent > 4000))) resume(g, ui);
  seats(my.top, g, ui, (s) => `💖 ${s.happy}${['', ' 🔔', ' 🎀', ' 👑'][s.level]}`, (s, i) => (i === g.me && g.status === 'active' ? my.s.score : s.score));
  my.score = my.top.querySelector(`[data-seat="${g.me}"] .score b`);
  my.shown = null;
  if (g.status === 'done') {
    my.big.textContent = '';
    my.kit.hidden = true;
    my.s.score = g.seats[g.me].score;
    my.until = 0;
    paint();
    my.foot.textContent = `${hint(g, ui)} Bajarilgan istaklar: ${g.seats[g.me].happy}`;
  }
  if (!my.on) {
    my.on = true;
    requestAnimationFrame(loop);
  }
}
const ROOM = `<svg class="wall" viewBox="0 0 360 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="mw" x2="0" y2="1"><stop stop-color="#ffe3ef"/><stop offset="1" stop-color="#ffc4db"/></linearGradient><linearGradient id="ms" x2="0" y2="1"><stop stop-color="#7fd0ff"/><stop offset="1" stop-color="#e2f6ff"/></linearGradient></defs>
  <path d="M0 0h360v240H0z" fill="url(#mw)"/>${[30, 90, 150, 210, 270, 330].map((x) => `<path d="M${x} 0v240" stroke="#fff" stroke-width="14" opacity=".28"/>`).join('')}
  <path d="M0 236h360v94H0z" fill="#e9b27d"/><path d="M0 262h360M0 294h360M60 236v26M190 236v26M300 236v26M120 262v32M250 262v32" stroke="#c98d57" stroke-width="2.5" opacity=".7"/><path d="M0 232h360v8H0z" fill="#fff"/>
  <g transform="translate(26 0)"><rect x="22" y="34" width="86" height="96" rx="43" fill="#fff"/><path d="M30 77a35 35 0 0 1 70 0v45H30z" fill="url(#ms)"/><path d="M65 42v80M30 84h70" stroke="#fff" stroke-width="5"/><circle cx="84" cy="66" r="9" fill="#ffe27a"/><path d="M36 108q8-12 16-3 8-8 14 3z" fill="#fff"/><path d="M14 28q18 24 6 74M116 28q-18 24-6 74" fill="none" stroke="#ff7fae" stroke-width="13" stroke-linecap="round"/></g><g transform="translate(-30 0)">
  <rect x="262" y="44" width="74" height="60" rx="7" fill="#fff"/><rect x="268" y="50" width="62" height="48" rx="4" fill="#cdb4ff"/><path d="M299 90c-18-11-13-24-6-24q5 0 6 6 1-6 6-6c7 0 12 13-6 24z" fill="#fff"/><path d="M252 142h96v8h-96z" fill="#c98d57"/><path d="M264 142v-20h14v20zM280 142v-26h11v26z" fill="#7fb8ff"/><path d="M293 142v-17h12v17z" fill="#ff9ac0"/><circle cx="328" cy="132" r="10" fill="#5fc58a"/><path d="M320 134h16l-3 8h-10z" fill="#ff8a5c"/></g>
  <ellipse cx="180" cy="288" rx="138" ry="32" fill="#ff8fb5"/><ellipse cx="180" cy="286" rx="118" ry="25" fill="#ffd1e1"/><ellipse cx="180" cy="285" rx="92" ry="18" fill="#ff8fb5" opacity=".55"/></svg>`;
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, g, ui, top: make('div'), box: make('div', 'pet-box'), room: make('div', 'pet-room', ROOM), pet: make('div', 'pet'), play: make('div', 'play'), bubble: make('div', 'pet-ask', '<b></b>'), wait: make('span', 'wait', '<i></i>'), done: make('span', 'pet-done', '<i></i>'), todo: make('p', 'pet-todo'), big: make('b', 'cafe-word'), kit: make('div', 'pet-kit'), until: 0, work: -1, foot: make('p', 'quiz-foot', '') };
    resume(g, ui);
    my.bubble.append(my.wait);
    my.bubble.hidden = true;
    my.room.append(my.pet, my.play, my.bubble, my.big, my.todo, my.done);
    my.tools = PIC.map((pic, a) => {
      const el = make('button', 'care', `<b>${pic}</b><small>${NAME[a]}</small>`);
      el.type = 'button';
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        act(a);
      });
      el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && act(a));
      return el;
    });
    my.kit.append(...my.tools);
    my.box.append(my.room, my.kit);
    const me = my;
    my.room.addEventListener('pointermove', (e) => me === my && rub(e));
    my.room.addEventListener('pointerdown', () => (me.rub = null));
    for (const name of ['pointerup', 'pointercancel']) addEventListener(name, () => (me.hold = false));
    my.foot.textContent = 'Nima xohlasa, pastdan oʻshani tanlang';
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.box, my.foot);
  frame(g, ui);
}
