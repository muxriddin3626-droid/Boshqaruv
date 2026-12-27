// "Bir xil oʻylaymizmi?" ekrani: ikkalasi yozadi, bir xil chiqsa yurak yonadi.
import { make } from './table.js';
import { sound, buzz, burst } from './fx.js';

export const quiet = true;
export const clock = true;
let form; // yozilayotgan javob savol davomida o'chib ketmasin
let at = '';

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export const hint = (g) => (g.status === 'done' ? { first: '💞 Fikringiz bir!', safe: '😊 Yaxshi natija!', loser: '😄 Har xil oʻylaysiz' }[g.how] : '');
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'write') {
    const same = g.hits.at(-1);
    sound(same ? 'coin' : 'pop');
    buzz(same ? 'win' : 'move');
    if (same) burst('❤️💖', 12);
  } else if (was.phase !== g.phase) sound('pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
}

function answer(g, ui) {
  const box = make('form', 'guess');
  const input = Object.assign(document.createElement('input'), { type: 'text', maxLength: g.max, autocomplete: 'off', placeholder: 'Javobingiz...', enterKeyHint: 'send' });
  input.ariaLabel = 'Javobingiz';
  input.setAttribute('autocorrect', 'off');
  input.spellcheck = false;
  const go = Object.assign(make('button', 'act', '➤'), { type: 'submit', ariaLabel: 'Yuborish' });
  box.onsubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!/[\p{L}\p{N}]/u.test(text)) return input.focus();
    input.blur();
    ui.play(`s${encodeURIComponent(text)}`);
  };
  box.append(input, go);
  return box;
}
const hearts = (g) => {
  const row = make('div', 'hearts-row');
  row.ariaLabel = `Bir xil javoblar: ${g.same}`;
  row.append(...Array.from({ length: g.total }, (_, k) => make('i', g.hits[k] ? 'on' : k < g.hits.length ? 'no' : '', g.hits[k] ? '❤️' : k < g.hits.length ? '💔' : '🤍')));
  return row;
};

export function render(root, g, ui) {
  const she = 1 - g.me;
  const done = g.status === 'done';
  const top = make('div', 'seats n2 quiz-seats');
  top.append(...[g.me, she].map((i) => ui.seat(i, { role: g.seats[i].ready ? '✅' : '', on: false })));
  if (done) {
    const end = make('div', 'quiz-end match');
    end.append(make('div', 'big-heart', g.how === 'first' ? '💞' : g.how === 'safe' ? '😊' : '😄'), ui.text('h2', '', `${g.same} / ${g.total}`), ui.text('p', '', g.same ? `${g.same} ta savolga bir xil javob berdingiz!` : 'Bu safar bir xil javob chiqmadi. Yana bir marta?'));
    return root.replaceChildren(top, hearts(g), end);
  }
  const show = g.phase === 'show';
  const card = make('div', 'quiz-card');
  card.append(ui.text('small', '', `${g.q + 1} / ${g.total}-savol`), ui.text('h2', '', g.text), make('span', 'quiz-time', '<i></i>'));
  if (show) {
    form = null;
    const same = g.hits.at(-1);
    const pair = make('div', `answers${same ? ' same' : ''}`);
    for (const [name, said] of [['Siz', g.said], [ui.short(she), g.theirs]]) {
      const b = make('div', 'said');
      b.append(ui.text('small', '', name), ui.text('b', '', said || '— ulgurmadi'));
      pair.append(b);
    }
    return root.replaceChildren(top, hearts(g), card, pair, ui.text('p', 'pick-ask', same ? '💞 Bir xil oʻyladingiz!' : 'Bu safar har xil'));
  }
  if (!g.mine) return root.replaceChildren(top, hearts(g), card, ui.text('p', 'pick-ask', `✅ ${g.said || 'Yuborildi'}. ${ui.short(she)} yozyapti...`));
  const key = `${g.id}${g.q}`;
  if (form?.isConnected && at === key) return form.parentElement.firstElementChild.replaceWith(top);
  form = answer(g, ui);
  at = key;
  root.replaceChildren(top, hearts(g), card, form, ui.text('p', 'quiz-foot', 'Sherigingiz ham shuni yozadi deb oʻylagan javobni yozing'));
}
