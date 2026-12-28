// "Penalti" ekrani: darvoza, tepish va sakrash.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { three, world, tell, loading } from './hajm.js';
import { people } from './odam.js';
import { pitch } from './sahna.js';

export const quiet = true;
export const clock = true;
const WHERE = ['chap tepa', 'oʻrta tepa', 'oʻng tepa', 'chap past', 'oʻrta past', 'oʻng past'];
let my = { at: '' };
// Hajmli maydon bir marta quriladi, har zarbada yangi sahnaga koʻchadi.
const field = { gl: null, w3: null, last: null, soon: null };
function deep() {
  if (field.soon) my.goal.append(field.soon); // har zarbada maydon yangidan chiziladi
  if (field.gl) return;
  field.gl = make('canvas', 'deep');
  my.goal.append((field.soon = loading()));
  Promise.all([three(), people()]).then(([T]) => {
    field.soon.remove();
    field.soon = null;
    if (!T) return;
    try {
      const w3 = world(T, field.gl, () => {
        field.w3 = null;
        my.goal.classList.remove('d3');
        my.zones.removeAttribute('style');
      }, { fov: 34, area: 9 });
      pitch(w3);
      w3.placed = () => {
        const [x, y] = [my.goal.clientWidth, my.goal.clientHeight];
        const m = w3.mouth(x, y);
        Object.assign(my.zones.style, { left: `${m.left + 4}px`, top: `${m.top + 4}px`, right: `${x - m.right + 4}px`, height: `${m.bottom - m.top - 4}px` });
      };
      field.w3 = w3;
      attach();
      const loop = (now) => {
        if (field.w3 !== w3) return;
        requestAnimationFrame(loop);
        if (!field.gl.isConnected) return;
        w3.pace(now);
        w3.resize(my.goal.clientWidth, my.goal.clientHeight);
        // Yangi maydon ekranga qo'yilgach tugmalar darvoza ustiga joylanadi (undan oldin eni nol bo'ladi).
        if (field.last !== my.goal && my.goal.clientWidth) {
          field.last = my.goal;
          w3.placed();
        }
        w3.live(now);
        w3.render(my.goal.clientWidth, my.goal.clientHeight);
      };
      requestAnimationFrame(loop);
    } catch (e) {
      tell(`xato ${e.message}`);
    }
  });
}
function attach() {
  if (!field.w3) return;
  my.goal.prepend(field.gl);
  my.goal.classList.add('d3');
  field.w3.placed();
  field.w3.show(my.kick, my.coats, my.shot, my.girls);
}

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '🤝 Durang' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase !== 'show' || was.phase === 'show') return was.phase !== g.phase && sound('pop');
  sound('move');
  const good = (g.shot.how === 'goal') === (g.shot.who === g.me);
  const real = field.w3?.real && field.w3.times;
  if (real) setTimeout(() => sound('hit'), real.hit);
  setTimeout(() => {
    sound(g.shot.how === 'goal' ? 'coin' : 'hit');
    buzz(good ? 'win' : 'loss');
  }, real ? real.end : 620);
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = g.phase === 'pick' ? part : '0%';
}

const keeper = (color) => `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M50 58L16 22M50 58L84 22" stroke="${color}" stroke-width="13" stroke-linecap="round"/><circle cx="15" cy="20" r="10" fill="#fff3c4"/><circle cx="85" cy="20" r="10" fill="#fff3c4"/><path d="M42 84L36 114M58 84L64 114" stroke="#20304f" stroke-width="12" stroke-linecap="round"/><rect x="32" y="44" width="36" height="46" rx="13" fill="${color}"/><circle cx="50" cy="29" r="15" fill="#ffd9ba"/><path d="M35 28Q35 11 50 11Q65 11 65 28Q58 20 50 20Q42 20 35 28Z" fill="#3a2417"/><circle cx="45" cy="30" r="2" fill="#222"/><circle cx="55" cy="30" r="2" fill="#222"/></svg>`;
const BALL = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="#fff" stroke="#222" stroke-width="2"/><path d="M20 12l7 5-2.6 8h-8.8L13 17z" fill="#222"/><path d="M20 12V3M27 17l9-3M24.4 25l5 8M15.6 25l-5 8M13 17l-9-3" stroke="#222" stroke-width="2"/></svg>';

export function render(root, g, ui) {
  const done = g.status === 'done';
  const she = 1 - g.me;
  const top = make('div', 'seats n2 quiz-seats');
  top.append(...[g.me, she].map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    const dots = make('span', 'kicks', Array.from({ length: Math.max(g.each, s.log.length) }, (_, k) => `<i class="${s.log[k] === 'goal' ? 'goal' : s.log[k] ? 'no' : ''}"></i>`).join(''));
    body.append(dots);
    return ui.seat(i, { role: done && g.how !== 'safe' ? (s.place === 1 ? '🥇' : '🥈') : g.kicker === i ? '⚽️' : '🧤', body, on: false });
  }));
  const kick = g.kicker === g.me;
  const show = g.phase === 'show';
  const say = done ? `${hint(g, ui)}` : show ? '' : !g.mine ? `✅ ${ui.short(she)} tanlayapti...` : kick ? '⚽️ Siz tepasiz. Joyni bosing!' : '🧤 Siz darvozabonsiz. Qayerga sakraysiz?';

  const at = `${g.id}${g.k}${show || done}`;
  if (my.at !== at) {
    // Sahna bir marta quriladi: qayta chizilsa, harakat boshidan ketib qolardi.
    const goal = make('div', 'goal');
    const zones = make('div', 'zones');
    const man = make('span', 'keeper', keeper(kick ? '#ff6b7d' : '#35b37e'));
    const ball = make('span', 'ball', BALL);
    goal.append(make('span', 'net'), man, zones, ball);
    const shot = g.shot && !done ? g.shot : null;
    const mine = shot ? shot.who === g.me : kick; // men tepaman
    my = { at, goal, zones, man, ball, word: ui.text('b', 'verdict', ''), shot, kick: mine, girls: (mine ? [she, g.me] : [g.me, she]).map((i) => g.seats[i].figure === 'f'), coats: mine ? ['#ff6b7d', '#2fa8ff'] : ['#35b37e', '#ff6b7d'] };
    goal.append(my.word);
    deep();
    attach();
    if (g.shot && !done) {
      const { to, dive, how: end, who } = g.shot;
      man.innerHTML = keeper(who === g.me ? '#ff6b7d' : '#35b37e');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ball.classList.add('fly', `z${to}`, end);
        man.classList.add(`d${dive}`);
      }));
      setTimeout(() => {
        my.word.textContent = end === 'goal' ? 'GOOOL! ⚽️' : end === 'save' ? 'Ushladi! 🧤' : 'Oshib ketdi! 😬';
        my.word.className = `verdict on ${end}`;
        goal.classList.toggle('shake', end === 'goal');
      }, field.w3?.real ? field.w3.times.end + 60 : 640);
    }
  }
  my.zones.replaceChildren(...(show || done ? [] : WHERE.map((name, k) => button(`zone${g.pick === k ? ' on' : ''}`, g.pick === k ? (kick ? '⚽️' : '🧤') : '', g.mine && (() => {
    g.pick = k;
    sound('check');
    ui.play(String(k));
  }), `${kick ? 'Tepish' : 'Sakrash'}: ${name}`))));
  const extra = g.k >= g.each * 2 && !done ? 'Qoʻshimcha zarbalar! ' : '';
  root.replaceChildren(top, ui.text('p', 'pick-ask', extra + say), my.goal, make('span', 'quiz-time', '<i></i>'),
    ui.text('p', 'quiz-foot', done ? `Hisob: ${g.seats[g.me].score} : ${g.seats[she].score}` : show ? '' : kick ? 'Tepaga tepsangiz ushlash qiyin, lekin oshib ketishi mumkin' : 'Tepaga sakrasangiz, pastni ham ushlab qolishingiz mumkin'));
}
