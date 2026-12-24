// Rang-barang ekrani. Kartalar o'zimizniki, SVG.
import { make, button, spread } from './table.js';
import { sound, buzz } from './fx.js';

const COLOR = { r: ['#e5383b', '#a4161a', 'Qizil'], y: ['#f9b916', '#c98200', 'Sariq'], g: ['#2fa84f', '#17692d', 'Yashil'], b: ['#2b7de9', '#134ea0', 'Koʻk'] };
const ORDER = ['r', 'y', 'g', 'b'];
let seen = new Set();
let lastPly = -1;
let picking = null;

const SIGN = {
  S: (c) => `<circle cx="33" cy="47" r="13" fill="none" stroke="${c}" stroke-width="5"/><path d="M24 56 42 38" stroke="${c}" stroke-width="5"/>`,
  R: (c) => `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 52V44a8 8 0 0 1 8-8h12m-6-7 7 7-7 7"/><path d="M44 42v8a8 8 0 0 1-8 8H24m6 7-7-7 7-7"/></g>`,
};
const small = { S: '⊘', R: '⇄', D: '+2', F: '+4', W: '★' };
export function face(id, chosen) {
  const wild = id.length === 1;
  const [c1, c2] = wild ? ['#2b2b33', '#111'] : COLOR[id[0]];
  const mark = wild ? id : id[1];
  const ink = wild ? '#222' : c2;
  const corner = small[mark] || mark;
  const mid = SIGN[mark] ? SIGN[mark](ink) : `<text x="33" y="${mark.length > 1 ? 57 : 60}" text-anchor="middle" font-size="${small[mark] ? 27 : 37}" font-weight="900" fill="${ink}">${mark === 'W' ? '' : corner}</text>`;
  const pie = ORDER.map((k, i) => `<path d="M33 47V${47 - 25}A25 25 0 0 1 58 47Z" fill="${COLOR[k][0]}" transform="rotate(${i * 90} 33 47)"/>`).join('');
  return `<svg viewBox="0 0 66 94" font-family="Arial, sans-serif"><rect width="66" height="94" fill="#fff"/><rect x="4" y="4" width="58" height="86" rx="6" fill="${c1}"/>
    ${chosen ? `<rect x="4" y="4" width="58" height="86" rx="6" fill="none" stroke="${COLOR[chosen][0]}" stroke-width="7"/>` : ''}
    <ellipse cx="33" cy="47" rx="22" ry="35" fill="#fff" transform="rotate(24 33 47)"/>${wild ? pie : ''}${mark === 'F' ? '<circle cx="33" cy="47" r="15" fill="#fff"/>' : ''}
    ${mark === 'F' ? '<text x="33" y="55" text-anchor="middle" font-size="22" font-weight="900" fill="#222">+4</text>' : mid}
    <g fill="#fff" font-size="15" font-weight="800"><text x="8" y="20">${corner}</text><text x="8" y="20" transform="rotate(180 33 47)">${corner}</text></g></svg>`;
}
const nameOf = (id) => {
  const mark = { S: 'oʻtkazish', R: 'teskari', D: '+2', F: '+4', W: 'rang tanlash' }[id.at(-1)] || id.at(-1);
  return id.length === 1 ? mark : `${COLOR[id[0]][2]} ${mark}`;
};

export const how = (g) => (g.winner === g.me ? 'win' : 'loss');
export function hint(g, ui) {
  if (g.status === 'done') return g.winner === g.me ? '🏆 Siz yutdingiz!' : `${ui.short(g.winner)} yutdi`;
  if (g.turn !== g.me) return `${ui.short(g.turn)} oʻylayapti...`;
  if (g.drawn) return 'Olgan kartangizni tashlaysizmi?';
  return g.moves.length > 1 ? `Mos karta tashlang: ${COLOR[g.color][2].toLowerCase()}${g.top.length > 1 ? ` yoki «${small[g.top[1]] || g.top[1]}»` : ''}` : 'Mos karta yoʻq, bittasini oling';
}
export function effects(was, g) {
  if (was.plies === g.plies || !g.last) return;
  sound(g.last.what === 'pas' ? 'pop' : 'card');
  if (g.last.to === g.me && g.last.n) {
    sound('miss');
    buzz('hit');
  }
}

function news(g, ui) {
  const x = g.last;
  if (!x) return '';
  const who = (i) => (i === g.me ? 'Siz' : ui.short(i));
  if (x.what === 'ol') return `${who(x.by)}: karta oldi`;
  if (x.what === 'pas') return `${who(x.by)}: oʻtkazdi`;
  if (x.n) return `${who(x.to)} +${x.n} karta oldi!`;
  if (x.to !== undefined) return `${who(x.to)} navbatni oʻtkazdi`;
  if (x.card.length === 1) return `${who(x.by)}: ${COLOR[g.color][2].toLowerCase()} rang`;
  return x.card[1] === 'R' ? 'Yoʻnalish oʻzgardi!' : '';
}

export function render(root, g, ui) {
  const mine = g.mine;
  if (!mine) picking = null;
  const width = root.clientWidth - 40;
  const top = make('div', `seats n${g.size - 1}`);
  top.append(...ui.others().map((i) => {
    const x = g.seats[i];
    return ui.seat(i, { num: x.count, role: g.status === 'done' ? (g.winner === i ? '🏆' : '') : x.count === 1 ? '❗' : '', fan: x.hand ? x.hand.map((c) => make('span', 'card', face(c))) : x.count });
  }));

  const mid = make('div', `rang-mid bk-${g.seats[g.me].back}`);
  const can = (id) => g.moves.some((m) => m.id === id);
  const deck = button(`card back deck${can('ol') ? ' can' : ''}`, '', can('ol') && (() => ui.play('ol')), 'Karta olish');
  const pile = make('div', 'rang-top', `<span class="card${lastPly !== g.plies && g.last?.what === 'karta' ? (g.last.by === g.me ? ' fly-up' : ' fly-down') : ''}">${face(g.top, g.top.length === 1 ? g.color : null)}</span>`);
  pile.style.setProperty('--glow', COLOR[g.color][0]);
  lastPly = g.plies;
  const dir = make('span', `dir${g.dir < 0 ? ' back' : ''}`, '<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5"/></svg>');
  if (g.size === 2) dir.style.visibility = 'hidden';
  mid.append(deck, pile, dir, ui.text('span', 'news', news(g, ui)));

  const acts = make('div', 'acts');
  if (picking) {
    acts.classList.add('colors');
    acts.append(...ORDER.map((c) => {
      const el = button('pick', '', () => {
        const id = picking + c;
        picking = null;
        ui.play(id);
      }, COLOR[c][2]);
      el.style.background = COLOR[c][0];
      return el;
    }));
  } else if (can('ol')) acts.append(button('act', '🂠 Karta olish', () => ui.play('ol')));
  else if (can('pas')) acts.append(button('act take', 'Oʻtkazish', () => ui.play('pas')));
  else acts.append(ui.text('span', 'say', hint(g, ui)));

  const rank = (x) => (x.length === 1 ? 99 : ORDER.indexOf(x[0]) * 20 + '0123456789SRD'.indexOf(x[1]));
  const count = {};
  const hand = make('div', 'fan own');
  const cards = g.hand.slice().sort((a, b) => rank(a) - rank(b)).map((c) => {
    const key = `${c}${(count[c] = (count[c] || 0) + 1)}`;
    const wild = c.length === 1;
    const ok = mine && (wild ? can(`${c}r`) : can(c));
    const el = button(`card${mine ? (ok ? ' can' : ' cant') : ''}${seen.has(key) ? '' : ' deal'}${wild && picking === c ? ' picked' : ''}`, face(c), ok && (() => {
      if (!wild) return ui.play(c);
      picking = picking === c ? null : c;
      ui.redraw();
    }), nameOf(c));
    el.dataset.card = c;
    el.dataset.key = key;
    return el;
  });
  hand.style.setProperty('--rows', spread(cards, width, 66, 8) - 1);
  hand.append(...cards);
  seen = new Set(cards.map((el) => el.dataset.key));
  root.replaceChildren(top, mid, acts, hand);
}
