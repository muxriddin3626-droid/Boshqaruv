// "Tort ustasi" ekrani: buyurtmani eslab qolish, bezash, baholash.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { cake, FLAVORS, CREAMS, TOPS } from './sweets.js';

export const quiet = true;
export const clock = true;
const GUESTS = [['👩🏻', 'Lola opa'], ['👵🏻', 'Buvijon'], ['👧🏻', 'Madina'], ['👨🏻', 'Anvar aka'], ['👴🏻', 'Bobojon'], ['👰🏻', 'Kelinchak'], ['👩🏻‍⚕️', 'Doktor opa'], ['👩🏻‍🏫', 'Ustoz']];
let my = { at: '' };

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'build') {
    const good = g.cake === g.want;
    sound(good ? 'coin' : 'miss');
    buzz(good ? 'win' : 'loss');
  } else if (was.phase !== g.phase) sound('pop');
}
const code = () => `${my.layers}.${my.cream}.${my.top}.${my.candles}`;
const ready = () => my.layers.length > 0 && my.top !== '-';
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
  // Vaqt tugayapti: tayyor tortni o'zi topshiradi.
  if (g.phase === 'build' && g.mine && left > 0 && left < 900 && my.at === `${g.id}${g.q}` && my.layers) {
    if (my.top === '-') my.top = 0;
    my.send();
  }
}

export function render(root, g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size} quiz-seats`);
  const shown = g.phase === 'show' && !done;
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
    if (shown) body.append(make('span', 'mini-cake', s.cake ? cake(s.cake) : '⌛️'));
    const role = done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : shown ? (s.cake === g.want ? '✅' : '❌') : s.ready ? '✅' : '';
    return ui.seat(i, { role, body, on: false });
  }));
  if (done) {
    const end = make('div', 'quiz-end');
    end.append(make('div', 'big-cake', cake(g.want)), ui.text('h2', '', hint(g, ui)), ui.text('p', '', `Xatosiz tortlaringiz: ${g.seats[g.me].right} / ${g.total}`));
    return root.replaceChildren(top, end);
  }
  if (my.at !== `${g.id}${g.q}`) my = { at: `${g.id}${g.q}`, layers: '', cream: 0, top: '-', candles: 0 };
  my.send = () => {
    sound('check');
    ui.play(code());
  };

  const [face, name] = GUESTS[g.guest];
  const line = { look: 'Menga xuddi shunday tort kerak. Eslab qoling!', build: g.mine ? 'Qanday edi? Eslang va bezang' : 'Tortingiz topshirildi, kutyapmiz...', show: g.cake === g.want ? 'Voy, xuddi oʻzi! Rahmat! 😍' : g.cake ? 'Men mana bunaqa degandim 🙂' : 'Ulgurmadingiz 😔 Mana buyurtmam' }[g.phase];
  const card = make('div', 'quiz-card order');
  const head = make('div', 'guest', `<b>${face}</b>`);
  const say = make('span');
  say.append(ui.text('small', '', `${name} · ${g.q + 1} / ${g.total}-buyurtma`), ui.text('strong', '', line));
  head.append(say);
  const view = g.phase === 'build' ? (g.mine ? code() : g.cake || code()) : g.want;
  card.append(head, make('div', `big-cake${g.phase === 'look' ? ' pop' : ''}`, cake(view, g.phase === 'build' ? 'Sizning tortingiz' : 'Buyurtma')), make('span', 'quiz-time', '<i></i>'));

  const tray = make('div', 'tray');
  if (g.phase === 'build') {
    const change = (fn) => g.mine && (() => {
      fn();
      sound('move');
      ui.redraw();
    });
    const row = (title, ...items) => {
      const el = make('div', 'tray-row');
      el.append(ui.text('small', '', title), ...items);
      tray.append(el);
    };
    row('Qavat', ...FLAVORS.map(([label, color], k) => {
      const b = button('dab', '', my.layers.length < 5 && change(() => (my.layers += k)), `Qavat: ${label}`);
      b.style.background = color;
      return b;
    }), button('dab undo', '⌫', my.layers && change(() => (my.layers = my.layers.slice(0, -1))), 'Oxirgi qavatni olish'));
    if (g.need.cream) {
      row('Krem', ...CREAMS.slice(1).map(([label, color], k) => {
        const b = button(`dab drop${my.cream === k + 1 ? ' on' : ''}`, '', change(() => (my.cream = my.cream === k + 1 ? 0 : k + 1)), label);
        b.style.background = color;
        return b;
      }));
    }
    row('Bezak', ...TOPS.map(([label, emoji], k) => button(`dab${my.top === k ? ' on' : ''}`, emoji, change(() => (my.top = k)), label)));
    if (g.need.candles) row('Sham', ...[1, 2, 3, 4, 5].map((k) => button(`dab${my.candles === k ? ' on' : ''}`, String(k), change(() => (my.candles = my.candles === k ? 0 : k)), `${k} ta sham`)));
    if (g.mine) tray.append(button('act serve', ready() ? '🎂 Tayyor!' : my.layers ? 'Endi bezak tanlang' : 'Qavatlarni qoʻying', ready() && my.send));
  }
  const foot = g.phase === 'look' ? 'Pastdan tepaga eslab qoling' : shown ? (g.seats[g.me].gain ? `+${g.seats[g.me].gain} ochko` : 'Bu safar ochko yoʻq') : '';
  root.replaceChildren(top, card, tray, ...(foot ? [ui.text('p', 'quiz-foot', foot)] : []));
}
