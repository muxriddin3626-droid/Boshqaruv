// "Moda bellashuvi" ekrani: kiyintirish, ovoz berish, natija.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { doll, COLORS, NAMES, hairColors } from './doll.js';

export const quiet = true;
export const clock = true;
// [kalit, belgi, nomi, satrdagi o'rni, rang o'rni, kichik rasm oynasi]
const TABS = [
  ['hair', '💇‍♀️', 'Soch', 0, 1, '38 -4 124 134'],
  ['dress', '👗', 'Kiyim', 2, 3, '14 112 172 262'],
  ['shoes', '👠', 'Oyoq kiyim', 4, 5, '58 304 84 74'],
  ['head', '👒', 'Bosh kiyim', 6, null, '34 -2 132 116'],
  ['extra', '👜', 'Qoʻshimcha', 7, null, '30 0 172 240'],
];
let my = { at: '' };

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'vote') {
    const mine = g.show.find((x) => x.own);
    const best = Math.max(...g.seats.map((s) => s.gain)) === g.seats[g.me].gain;
    sound(best || mine.votes ? 'coin' : 'pop');
    buzz(best ? 'win' : 'move');
  } else if (was.phase !== g.phase) sound('pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
  // Vaqt tugayapti: kiyintirib qo'ygani o'zi yuboriladi.
  if (g.phase === 'dress' && g.mine && left > 0 && left < 900 && my.at === `${g.id}${g.q}`) my.send();
}
const roll = (n) => Math.floor(Math.random() * n);

export function render(root, g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size > 4 ? 3 : g.size} quiz-seats${g.size > 4 ? ' tight' : ''}`);
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.ready ? '✅' : '', body, on: false });
  }));

  const head = make('div', 'theme');
  const title = make('span');
  title.append(ui.text('small', '', `${g.q + 1} / ${g.total}-mavzu`), ui.text('strong', '', g.title));
  head.append(ui.text('b', '', g.badge), title, make('span', 'quiz-time', '<i></i>'));

  if (g.phase === 'dress' && g.mine) return root.replaceChildren(head, closet(g, ui));
  if (g.phase === 'dress') {
    const mirror = make('div', 'mirror alone', doll(g.look));
    return root.replaceChildren(top, head, mirror, ui.text('p', 'quiz-foot', '✅ Tayyor! Qolganlar kiyintiryapti...'));
  }

  const most = g.phase === 'show' ? Math.max(...g.show.map((x) => x.fit + x.votes * 50)) : -1;
  const stage = make('div', `stage n${g.size}`);
  stage.append(...g.show.map((x, k) => {
    const can = g.phase === 'vote' && g.mine && !x.own;
    const cls = `model${x.own ? ' own' : ''}${g.vote === k ? ' on' : ''}${g.phase === 'show' && x.fit + x.votes * 50 === most ? ' best' : ''}`;
    const el = button(cls, doll(x.look), can && (() => {
      g.vote = k;
      sound('coin');
      ui.play(String(k));
    }), x.own ? 'Sizning qizchangiz' : `${k + 1}-qizcha${can ? ', ovoz berish' : ''}`);
    if (g.phase === 'vote') el.append(ui.text('span', 'tag', x.own ? 'Siz' : g.vote === k ? '❤️ Ovozim' : g.mine ? '🤍' : ''));
    else el.append(ui.text('span', 'tag', x.own ? 'Siz' : ui.short(x.who)), ui.text('span', 'marks', `${'❤️'.repeat(x.votes)} 🎯${x.fit}`));
    return el;
  }));
  const foot = done ? `${hint(g, ui)} Yigʻgan ovozlaringiz: ${g.seats[g.me].hearts}`
    : g.phase === 'show' ? `Sizga +${g.seats[g.me].gain}. 🎯 mavzuga mosligi, har ❤️ - 50`
      : g.mine ? 'Mavzuga eng mos va chiroylisini bosing' : 'Ovozingiz qabul qilindi, kutyapmiz...';
  // 6 kishida hamma qizcha ekranga sigʻishi uchun ovoz paytida joylar koʻrsatilmaydi.
  root.replaceChildren(...(g.size > 4 && g.phase === 'vote' ? [] : [top]), head, stage, ui.text('p', 'quiz-foot', foot));
}

// Shkaf: chapda oyna, o'ngda bo'limlar.
function closet(g, ui) {
  if (my.at !== `${g.id}${g.q}`) my = { at: `${g.id}${g.q}`, tab: 1, look: my.look ? [...my.look.slice(0, 2), 3, roll(6), 0, 6, 0, 0] : [roll(7), roll(5), 3, roll(6), 0, 6, 0, 0] };
  my.send = () => {
    sound('check');
    g.look = my.look.join('.');
    ui.play(g.look);
  };
  const set = (at, value) => () => {
    my.look[at] = value;
    sound('move');
    ui.redraw();
  };
  const [key, , title, at, colorAt, view] = TABS[my.tab];
  const box = make('div', 'closet');
  const left = make('div', 'mirror', doll(my.look.join('.')));
  const right = make('div', 'shelf');
  const tabs = make('div', 'shelf-tabs');
  tabs.append(...TABS.map(([, icon, name], k) => button(k === my.tab ? 'on' : '', icon, () => {
    my.tab = k;
    sound('card');
    ui.redraw();
  }, name)));
  const grid = make('div', `shelf-grid`);
  grid.append(...NAMES[key].map((name, k) => {
    const look = my.look.map((x, j) => (j === at ? k : x)).join('.');
    return button(`thing${my.look[at] === k ? ' on' : ''}`, doll(look, { view, label: name }), set(at, k), name);
  }));
  right.append(tabs, ui.text('small', '', `${title}: ${NAMES[key][my.look[at]]}`), grid);
  if (colorAt !== null) {
    const colors = make('div', 'colors-row');
    colors.append(...(key === 'hair' ? hairColors(my.look[0]) : COLORS).map((c, k) => {
      const b = button(my.look[colorAt] === k ? 'on' : '', '', set(colorAt, k), `${k + 1}-rang`);
      b.style.background = c;
      return b;
    }));
    right.append(colors);
  }
  box.append(left, right, button('act serve', '✨ Tayyor, sahnaga!', my.send));
  return box;
}
