// "Juftini top" ekrani. Kartalar DOM'da qoladi, faqat ag'dariladi.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { facing, moved, feels, ending } from './ropara3.js';
import { MOODS } from './tirik3.js';

const PICS = ['🌸', '🐱', '💄', '👠', '💎', '🦋', '🍓', '🎀', '👛', '💍', '🐰', '🌈', '🧁', '🍦', '👗', '🦄', '🌙', '🧸'];
let grid = null; // { id, el, cards }

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export const wait = () => 700;
export const mood = (seat, emoji) => feels(seat, MOODS[emoji]);
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  if (g.phase === 'show') return 'Bir xil emas. Eslab qoling!';
  if (g.turn !== g.me) return `${ui.short(g.turn)} qidiryapti...`;
  return g.open.length === 1 ? 'Endi juftini oching' : g.row ? '🎉 Topdingiz! Yana oching' : 'Navbat sizda: karta oching';
}
export function effects(was, g) {
  if (g.open.length && String(g.open) !== String(was.open) && was.turn >= 0) moved(was.turn);
  const pairs = (x) => x.owner.filter((o) => o !== null).length;
  if (pairs(g) > pairs(was)) {
    const mine = g.owner.filter((o) => o === g.me).length > was.owner.filter((o) => o === g.me).length;
    sound('coin');
    if (mine) buzz('win');
    feels(g.owner.find((o, k) => o !== was.owner[k]), 'shod');
  } else if (g.phase === 'show' && was.phase !== 'show') {
    sound('miss');
    feels(was.turn, 'yoq');
  } else if (g.open.length > was.open.length || (g.open.length === 1 && was.open.length === 2 && g.phase === 'pick')) sound('card');
}

export function render(root, g, ui) {
  const list = g.status === 'done' ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size} quiz-seats`);
  top.append(...list.map((i) => {
    const body = make('span', 'score');
    body.append(ui.text('b', '', `${g.seats[i].score} juft`));
    return ui.seat(i, { role: g.status === 'done' ? ['', '🥇', '🥈', '🥉'][g.seats[i].place] || '' : '', body, on: g.turn === i });
  }));
  if (grid?.id !== g.id) {
    const el = make('div', 'pairs');
    const cards = g.cards.map((_, k) => {
      const b = button('flip', '<span class="back"><i>🎀</i></span><span class="front"></span>', () => grid.pick(k));
      el.append(b);
      return b;
    });
    grid = { id: g.id, el, cards };
  }
  grid.pick = (k) => g.moves.some((m) => m.id === String(k)) && ui.play(String(k));
  const can = new Set(g.moves.map((m) => m.id));
  grid.cards.forEach((b, k) => {
    const pic = g.cards[k];
    const up = pic !== null;
    if (up) b.lastChild.textContent = PICS[pic];
    b.classList.toggle('up', up);
    if (g.owner[k] !== null && !b.classList.contains('found') && b.classList.contains('up')) b.classList.add('juftlandi');
    b.classList.toggle('found', g.owner[k] !== null);
    b.classList.toggle('mine', g.owner[k] === g.me);
    b.classList.toggle('bad', g.phase === 'show' && g.open.includes(k));
    b.classList.toggle('can', can.has(String(k)));
    b.ariaDisabled = String(!can.has(String(k)));
    b.ariaLabel = up ? `${k + 1}-karta: ${PICS[pic]}${g.owner[k] !== null ? ', topilgan' : ''}` : `${k + 1}-karta, yopiq`;
  });
  const left = g.total - g.owner.filter((o) => o !== null).length / 2;
  facing(top, 'juft', g, ui, [g.me, ...ui.others()], (s, i) => ({ turn: g.status === 'active' && g.turn === i, end: ending(g, i) }));
  root.replaceChildren(top, grid.el, ui.text('p', 'quiz-foot', g.status === 'done' ? `Siz ${g.seats[g.me].score} ta juft topdingiz` : `Yana ${left} juft qoldi`));
}
