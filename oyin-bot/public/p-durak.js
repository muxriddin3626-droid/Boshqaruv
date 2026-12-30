// 3-4 kishilik durak ekrani.
import { cardFace, suitIcon } from './cards.js';
import { make, button, cardName, spread, RANKS, closeHint } from './table.js';
import { sound } from './fx.js';
import { facing, moved, feels } from './ropara3.js';
import { MOODS } from './tirik3.js';

let seen = { hand: new Set(), table: new Set() };
const MEDAL = ['', '🥇', '🥈', '🥉'];

export function hint(g, ui) {
  if (g.status === 'done') return g.loser === null ? '🤝 Durang' : g.loser === g.me ? '🤡 Siz durak boʻldingiz!' : `🏆 Siz qutuldingiz! ${ui.short(g.loser)} - durak`;
  if (g.seats[g.me].place) return `Siz ${g.seats[g.me].place}-boʻlib chiqdingiz! Qolganlar oʻynayapti`;
  if (g.turn !== g.me) return g.defender === g.me ? (g.taking ? 'Olyapsiz. Yana tashlashlari mumkin' : 'Sizga tashlashyapti...') : `${ui.short(g.turn)} oʻylayapti...`;
  if (g.defender === g.me) return closeHint(g.table.at(-1).a, g.trump, g.moves);
  if (!g.table.length) return `${ui.short(g.defender)}ga istalgan kartani tashlang`;
  return g.taking ? `${ui.short(g.defender)} olyapti. Yana tashlaysizmi?` : (g.moves.length === 1 ? 'Qoʻshadigan karta yoʻq, «Bito» bosing' : 'Yorqin kartani qoʻshing yoki «Bito» bosing');
}
export const how = (g) => (g.loser === g.me ? 'loss' : g.loser === null ? 'draw' : 'win');
export const lost = '🤡';
export const mood = (seat, emoji) => feels(seat, MOODS[emoji]);
export function effects(was, g) {
  if (JSON.stringify([was.table, was.prev]) !== JSON.stringify([g.table, g.prev])) {
    sound('card');
    if (was.turn !== g.me) moved(was.turn);
    if (g.prev && !was.prev && g.prev.how !== 'bito' && g.prev.by !== g.me) feels(g.prev.by, 'xafa');
  }
}

function seat(i, g, ui) {
  const x = g.seats[i];
  const role = g.status === 'done' ? (g.loser === i ? '🤡' : MEDAL[x.place]) : x.place ? MEDAL[x.place] : g.defender === i ? '🛡' : g.attacker === i ? '⚔️' : '';
  return ui.seat(i, { role, num: x.count, gone: x.place > 0, fan: x.hand ? x.hand.map((c) => make('span', 'card', cardFace(c))) : x.count });
}

export function render(root, g, ui) {
  const mine = g.moves.length > 0;
  const width = root.clientWidth - 40;
  const top = make('div', `seats n${g.size - 1}`);
  top.append(...ui.others().map((i) => seat(i, g, ui)));

  const deck = make('div', 'stock');
  if (g.deck) deck.append(make('span', 'card trump', cardFace(g.trumpCard)));
  if (g.deck > 1) deck.append(make('span', 'card back pile'));
  deck.append(make('small', '', g.deck ? `${suitIcon(g.trump)} ${g.deck} ta` : `${suitIcon(g.trump)} kozir`));
  if (!g.deck) deck.classList.add('empty');

  const old = !g.table.length && g.prev;
  const table = make('div', `felt${old ? ' old' : ''}`);
  for (const p of old ? g.prev.table : g.table) {
    const pair = make('div', 'pair');
    const defender = old ? g.prev.by : g.defender;
    for (const [c, by, cls] of [[p.a, p.by, ''], [p.b, defender, ' over']]) {
      if (c) pair.append(make('span', `card${cls}${seen.table.has(c) ? '' : by === g.me ? ' fly-up' : ' fly-down'}`, cardFace(c)));
    }
    table.append(pair);
  }
  if (old) table.append(ui.text('em', g.prev.how, g.prev.how === 'bito' ? '✔ Bito' : g.prev.by === g.me ? 'Siz oldingiz' : `${ui.short(g.prev.by)} oldi`));
  seen.table = new Set((old ? g.prev.table : g.table).flatMap((p) => [p.a, p.b]));

  const heap = make('div', 'heap');
  if (g.out) heap.append(...Array.from({ length: Math.min(3, Math.ceil(g.out / 8)) }, () => make('span', 'card back')));
  const mid = make('div', `mid-row bk-${g.seats[g.me].back}`);
  mid.append(deck, table, heap);

  const play = ui.play;
  const can = (id) => g.moves.some((m) => m.id === id);
  const order = (c) => (c[1] === g.trump ? 100 : 'shcd'.indexOf(c[1]) * 10) + RANKS.indexOf(c[0]);
  const hand = make('div', 'fan own');
  const cards = g.hand.slice().sort((a, b) => order(a) - order(b)).map((c) => {
    const el = button(`card${mine ? (can(c) ? ' can' : ' cant') : ''}${seen.hand.has(c) ? '' : ' deal'}`, cardFace(c), can(c) && (() => play(c)), cardName(c));
    el.dataset.card = c;
    return el;
  });
  hand.style.setProperty('--rows', spread(cards, width, 66, 9) - 1);
  hand.append(...cards);
  seen.hand = new Set(g.hand);

  const acts = make('div', 'acts');
  if (can('bito')) acts.append(button('act', g.taking ? 'Boʻldi, olsin' : '✔ Bito', () => play('bito')));
  if (can('oldi')) acts.append(button('act take', '✋ Olaman', () => play('oldi')));
  if (!acts.children.length && g.status === 'active') acts.append(ui.text('span', 'say', hint(g, ui)));
  facing(top, 'durak', g, ui, ui.others(), (s, i) => ({
    n: s.hand ? 0 : s.count, turn: g.status === 'active' && g.turn === i, gone: false, end: g.status === 'done' ? (g.loser === i ? 'yutqazdi' : 'yutdi') : s.place ? 'yutdi' : null,
  }));
  root.replaceChildren(top, mid, acts, hand);
}

