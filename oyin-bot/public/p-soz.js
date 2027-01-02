// "Soʻz topish" ekrani: 6 qatorli maydon va oʻzbekcha klaviatura.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';

export const quiet = true;
export const clock = true;
const KEYS = ['qertyuiopO', 'asdfgGhjkl', 'zxvbnmSC'];
const SHOW = { O: 'oʻ', G: 'gʻ', S: 'sh', C: 'ch' };
export const big = (c) => (SHOW[c] || c).replace(/^./, (x) => x.toUpperCase());
let my = { at: '', typed: '' };

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
const solved = (g) => g.rows.at(-1)?.[1] === '22222';
export function effects(was, g) {
  if (g.q === was.q && g.rows.length > was.rows.length) {
    sound(solved(g) ? 'coin' : 'check');
    if (solved(g)) buzz('win');
  } else if (was.phase !== g.phase) sound(g.phase === 'show' && !solved(g) ? 'miss' : 'pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
}

export function render(root, g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size} quiz-seats`);
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.marks.at(-1) === '22222' ? '✅' : s.done ? '❌' : '', body, on: false });
  }));
  if (my.at !== `${g.id}${g.q}`) my = { at: `${g.id}${g.q}`, typed: '', rows: 0 };
  // Yuborilgan so'z javobi keldi: yozuv tozalanadi.
  const fresh = g.rows.length > my.rows;
  if (fresh) my = { ...my, rows: g.rows.length, typed: '' };

  const head = make('div', 'theme');
  const say = make('span');
  say.append(ui.text('small', '', `${g.q + 1} / ${g.total}-soʻz · 5 ta harf`), ui.text('strong', '', g.topic.slice(g.topic.indexOf(' ') + 1)));
  head.append(ui.text('b', '', g.topic.slice(0, g.topic.indexOf(' '))), say, make('span', 'quiz-time', '<i></i>'));

  // Raqiblarning faqat ranglari ko'rinadi.
  if (g.phase === 'guess') {
    const rivals = make('span', 'rivals');
    rivals.append(...ui.others().map((i) => {
      const el = make('span', '', `<span class="mini-rows">${Array.from({ length: g.tries }, (_, k) => [...(g.seats[i].marks[k] || '-----')].map((m) => `<i class="m${m === '-' ? 'x' : m}"></i>`).join('')).join('')}</span>`);
      el.prepend(ui.text('small', '', g.seats[i].name.slice(0, 7)));
      return el;
    }));
    say.after(rivals);
    head.classList.add('with-rivals');
  }

  const grid = make('div', 'word-grid');
  const typing = g.phase === 'guess' && !solved(g) ? g.rows.length : -1;
  for (let k = 0; k < g.tries; k++) {
    const row = make('div', `word-row${fresh && k === g.rows.length - 1 ? ' fresh' : ''}`);
    for (let j = 0; j < 5; j++) {
      const c = g.rows[k]?.[0][j] ?? (k === typing ? my.typed[j] : undefined);
      const cell = ui.text('span', g.rows[k] ? `m${g.rows[k][1][j]}` : c ? 'typed' : '', c ? big(c) : '');
      cell.style.setProperty('--d', `${j * 90}ms`);
      row.append(cell);
    }
    grid.append(row);
  }

  if (g.phase === 'show') {
    const word = make('div', 'quiz-card answer');
    word.append(ui.text('small', '', 'Yashirin soʻz'), ui.text('h3', '', big(g.word[0]) + [...g.word].slice(1).map((c) => SHOW[c] || c).join('')));
    const foot = done ? `${hint(g, ui).replace(/[^!]$/, '$&.')} Topgan soʻzlaringiz: ${g.seats[g.me].right} / ${g.total}` : solved(g) ? `${g.rows.length}-urinishda topdingiz! +${g.seats[g.me].gain}` : 'Bu safar topilmadi, keyingisi oson boʻladi 🙂';
    return root.replaceChildren(top, head, grid, word, ui.text('p', 'quiz-foot', foot));
  }
  const best = {};
  for (const [w, marks] of g.rows) [...w].forEach((c, j) => (best[c] = Math.max(best[c] ?? 0, Number(marks[j]))));
  const press = (fn) => g.mine && (() => {
    fn();
    sound('move');
    ui.redraw();
  });
  const pad = make('div', 'pad');
  pad.append(...KEYS.map((line, n) => {
    const row = make('div', 'pad-row');
    row.append(...[...line].map((c) => button(`key${best[c] === undefined ? '' : ` m${best[c]}`}`, big(c), my.typed.length < 5 && press(() => (my.typed += c)), big(c))));
    if (n === 2) row.append(button('key wide', '⌫', my.typed && press(() => (my.typed = my.typed.slice(0, -1))), 'Oʻchirish'));
    return row;
  }));
  const ended = g.seats[g.me].done;
  const act = button('act serve', ended ? (solved(g) ? '✅ Topdingiz! Kutyapmiz...' : 'Urinishlar tugadi, kutyapmiz...') : my.typed.length === 5 ? 'Tekshirish' : `Yana ${5 - my.typed.length} ta harf`, my.typed.length === 5 && g.mine && (() => ui.play(my.typed)));
  root.replaceChildren(head, grid, ...(ended ? [act] : [act, pad]));
}
