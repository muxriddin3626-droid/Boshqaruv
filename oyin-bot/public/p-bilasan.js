// "Meni bilasanmi?" ekrani: avval o'zi haqida, keyin sherigi haqida.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';

export const quiet = true;
export const clock = true;
let my = { at: '' };

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yaxshiroq bilasiz!', loser: `${ui.short(g.best)} sizni yaxshiroq biladi`, safe: '🤝 Bir-biringizni teng bilasiz' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'pick') {
    const good = g.seats[g.me].gain > 0;
    sound(good ? 'coin' : 'pop');
    buzz(good ? 'win' : 'move');
  } else if (was.phase !== g.phase) sound('pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
}

export function render(root, g, ui) {
  const done = g.status === 'done';
  const she = 1 - g.me;
  const top = make('div', 'seats n2 quiz-seats');
  top.append(...[g.me, she].map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', `${s.score} 💡`));
    if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
    return ui.seat(i, { role: done && g.how !== 'safe' ? (s.place === 1 ? '🥇' : '🥈') : s.ready ? '✅' : '', body, on: false });
  }));
  if (done) {
    const end = make('div', 'quiz-end match');
    if (g.match !== null) {
      end.append(make('div', 'heart', `<svg viewBox="0 0 120 108" aria-hidden="true"><defs><clipPath id="yurak"><path d="M60 104C10 68 2 46 6 28C12 4 44-2 60 22C76-2 108 4 114 28C118 46 110 68 60 104Z"/></clipPath></defs><g clip-path="url(#yurak)"><rect width="120" height="108" fill="#ffffff38"/><rect y="${108 - g.match * 1.08}" width="120" height="108" fill="#ff4d8d"/></g></svg>`));
      end.lastChild.append(ui.text('b', '', `${g.match}%`));
      end.append(ui.text('h2', '', g.match >= 70 ? 'Juda oʻxshashsiz! 😍' : g.match >= 40 ? 'Yaxshi moslik! 😊' : 'Har xilsiz, shunisi qiziq! 😄'));
      end.append(ui.text('p', '', `${g.same} ta savolga bir xil javob berdingiz`));
    }
    end.append(ui.text('p', '', `Siz ${g.seats[g.me].score} ta, ${ui.short(she)} ${g.seats[she].score} ta javobni topdi`));
    return root.replaceChildren(top, end);
  }
  if (my.at !== `${g.id}${g.q}`) my = { at: `${g.id}${g.q}`, own: null };
  const show = g.phase === 'show';
  const picked = g.mineIs;
  const second = g.mine && my.own !== null;

  const card = make('div', 'quiz-card');
  card.append(ui.text('small', '', `${g.q + 1} / ${g.total}-savol`), ui.text('h2', '', g.text), make('span', 'quiz-time', '<i></i>'));
  const ask = show ? (g.theirs && picked ? (g.theirs[0] === picked[0] ? 'Ikkalangiz bir xil tanladingiz! 💞' : 'Mana javoblaringiz') : 'Kimdir javob berishga ulgurmadi')
    : !g.mine ? `✅ Qabul qilindi. ${ui.short(she)} oʻylayapti...` : second ? `2. ${ui.short(she)} nimani tanlaydi?` : '1. Siz nimani tanlaysiz?';
  const list = make('div', `picks${second ? ' second' : ''}`);
  list.append(...g.options.map((text, k) => {
    const cut = text.indexOf(' ');
    const own = show ? picked?.[0] === k : (picked ? picked[0] : my.own) === k;
    const hers = show ? g.theirs?.[0] === k : false;
    const b = button(`pick${own ? ' own' : ''}${hers ? ' hers' : ''}${show && !own && !hers ? ' off' : ''}`, '', g.mine && (() => {
      sound('move');
      if (my.own === null) {
        my.own = k;
        return ui.redraw();
      }
      g.mineIs = [my.own, k];
      ui.play(`${my.own}-${k}`);
    }), text);
    b.append(ui.text('b', '', text.slice(0, cut)), ui.text('span', '', text.slice(cut + 1)));
    const tags = make('span', 'tags');
    if (own) tags.append(ui.text('i', 'me', 'Siz'));
    if (hers) tags.append(ui.text('i', 'her', ui.short(she)));
    if (picked && picked[1] === k) tags.append(ui.text('i', 'guess', show ? (hers ? '💡 Topdingiz' : '❌ Taxminingiz') : '💭 Taxmin'));
    b.append(tags);
    return b;
  }));
  const back = second && button('undo-pick', '↩️ Javobimni oʻzgartiraman', () => {
    my.own = null;
    ui.redraw();
  });
  root.replaceChildren(top, card, ui.text('p', 'pick-ask', ask), list, ...(back ? [back] : []));
}
