// "Uy dizayni" ekrani: mijoz istagi, xona, jihozlar do'koni, natija.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { room, thing, cost, SLOTS, STYLES, WALLS, CURTAINS } from './xona.js';

export const quiet = true;
export const clock = true;
const CLIENTS = [['👩🏻‍💼', 'Nilufar'], ['👵🏻', 'Xosiyat buvi'], ['👩🏻‍🎨', 'Rassom Sevara'], ['🤵🏻', 'Kuyov Jasur'], ['👩🏻‍🍳', 'Oshpaz Gulnoza'], ['👨🏻‍💻', 'Dasturchi Bekzod'], ['👰🏻', 'Kelinchak Madina'], ['👨🏻‍🏫', 'Ustoz Karim aka']];
const WANTS = ['zamonaviy', 'klassik', 'milliy', 'shinam'];
const PAINTS = [['wall', '🎨', 'Devor rangi', WALLS], ['curtain', '🪟', 'Parda', CURTAINS]];
const SHOP = [0, 5, 2, 7, 4, 1, 6, 3]; // bir uslubdagilar yonma-yon turmasin
const EMPTY = ['1', '1', 'x', 'x', 'x', 'x', 'x'];
let my = { at: '' };

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'build') {
    const good = (g.marks?.points || 0) >= 70;
    sound(good ? 'coin' : 'miss');
    buzz(good ? 'win' : 'loss');
  } else if (was.phase !== g.phase) sound('pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
  // Vaqt tugayapti: xona o'zi topshiriladi. Pul oshib ketgan bo'lsa, eng qimmati qaytariladi.
  if (g.phase === 'build' && g.mine && left > 0 && left < 900 && my.at === `${g.id}${g.q}`) {
    while (cost(my.room.slice(2)) > g.want.budget) {
      const prices = my.room.slice(2).map((x, k) => (x === 'x' ? 0 : SLOTS[k][3][x][1]));
      my.room[2 + prices.indexOf(Math.max(...prices))] = 'x';
    }
    my.send();
  }
}
const mln = (n) => `${n} mln`;

export function render(root, g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size} quiz-seats`);
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.ready ? '✅' : '', body, on: false });
  }));

  const [face, name] = CLIENTS[g.client];
  const { style, warm, slot, item, budget } = g.want;
  const card = make('div', 'quiz-card order brief');
  const head = make('div', 'guest', `<b>${face}</b>`);
  const say = make('span');
  say.append(ui.text('small', '', `${name} · ${g.q + 1} / ${g.total}-buyurtma`), ui.text('strong', '', `«Uyim ${WANTS[style]} boʻlsin»`));
  head.append(say);
  const wishes = make('div', 'wishes');
  wishes.append(ui.text('span', '', warm ? '🧡 Iliq rang' : '💙 Salqin rang'), ui.text('span', '', `⭐️ ${SLOTS[slot][3][item][0]}`), ui.text('span', '', `💰 ${mln(budget)} soʻm`));
  card.append(head, wishes, make('span', 'quiz-time', '<i></i>'));

  if (g.phase === 'build' && g.mine) return root.replaceChildren(card, ...shop(g, ui));
  if (g.phase === 'build') return root.replaceChildren(top, card, make('div', 'my-room', room(g.room || EMPTY.join('.'))), ui.text('p', 'quiz-foot', '✅ Topshirildi! Qolganlar bezayapti...'));

  const rooms = make('div', `rooms n${g.size}`);
  const most = Math.max(...g.seats.map((s) => s.gain));
  rooms.append(...list.map((i) => {
    const s = g.seats[i];
    const el = make('div', `show-room${i === g.me ? ' own' : ''}${s.gain && s.gain === most ? ' best' : ''}`, s.room ? room(s.room, `${i === g.me ? 'Sizning' : 'Raqib'} xonasi`) : '<span class="late">⌛️</span>');
    el.append(ui.text('b', '', `${i === g.me ? 'Siz' : ui.short(i)} · +${s.gain}`));
    return el;
  }));
  const marks = make('div', 'marks-list');
  if (g.marks) {
    const mine = g.room.split('.');
    const row = (good, value) => marks.append(ui.text('span', good ? 'good' : 'bad', `${good ? '✅' : '❌'} ${value}`));
    row(g.marks.colors[0], `${WALLS[mine[0]][0]} devor`);
    row(g.marks.colors[1], `${CURTAINS[mine[1]][0]} parda`);
    SLOTS.forEach(([, , title, items], k) => {
      const x = mine[k + 2];
      row(g.marks.style[k], x === 'x' ? `${title} yoʻq` : `${items[x][0]}${g.marks.style[k] ? '' : ` (${STYLES[Math.floor(x / 2)].toLowerCase()})`}`);
    });
    row(g.marks.must, `Shart: ${SLOTS[slot][3][item][0]}`);
  }
  const foot = done ? `${hint(g, ui).replace(/[^!]$/, '$&.')} Mijoz toʻliq rozi: ${g.seats[g.me].right} / ${g.total}`
    : !g.marks ? 'Bu safar ulgurmadingiz' : g.marks.points === 100 ? 'Mijoz xursand: «Aynan shuni xohlagandim!» 😍' : g.marks.points >= 60 ? 'Mijoz: «Yaxshi, lekin yana ozgina...» 🙂' : 'Mijoz: «Men boshqacha tasavvur qilgandim» 😅';
  root.replaceChildren(top, card, rooms, marks, ui.text('p', 'quiz-foot', foot));
}

// Do'kon: tepada xona, pastda bo'limlar va jihozlar.
function shop(g, ui) {
  if (my.at !== `${g.id}${g.q}`) my = { at: `${g.id}${g.q}`, tab: 2, room: [...EMPTY] };
  my.send = () => {
    sound('check');
    g.room = my.room.join('.');
    ui.play(g.room);
  };
  const set = (at, value) => () => {
    my.room[at] = value;
    sound('move');
    ui.redraw();
  };
  const tabs = make('div', 'shelf-tabs shop-tabs');
  tabs.append(...[...PAINTS, ...SLOTS].map(([, icon, title], k) => {
    const b = button(k === my.tab ? 'on' : '', icon, () => {
      my.tab = k;
      sound('card');
      ui.redraw();
    }, title);
    if (k > 1 && my.room[k] !== 'x') b.append(make('i', 'dot'));
    return b;
  }));
  const spent = cost(my.room.slice(2));
  const left = g.want.budget - spent;
  let goods;
  let title;
  if (my.tab < 2) {
    const [, , label, colors] = PAINTS[my.tab];
    title = `${label}: ${colors[my.room[my.tab]][0]} · bepul`;
    goods = make('div', 'colors-row paints');
    goods.append(...colors.map(([value, color], k) => {
      const b = button(my.room[my.tab] === String(k) ? 'on' : '', '', set(my.tab, String(k)), value);
      b.style.background = color;
      return b;
    }));
  } else {
    const slot = my.tab - 2;
    const items = SLOTS[slot][3];
    const now = my.room[my.tab];
    title = now === 'x' ? `${SLOTS[slot][2]} tanlang` : `${items[now][0]} · ${mln(items[now][1])}`;
    goods = make('div', 'shelf-grid shop-grid');
    goods.append(...SHOP.map((k) => {
      const on = now === String(k);
      const b = button(`thing${on ? ' on' : ''}`, thing(slot, k), set(my.tab, on ? 'x' : String(k)), `${items[k][0]}, ${mln(items[k][1])}`);
      b.append(ui.text('span', 'price', String(items[k][1])));
      return b;
    }));
  }
  const money = make('div', `money${left < 0 ? ' over' : ''}`);
  money.append(ui.text('small', '', title), ui.text('b', '', left < 0 ? `${mln(-left)} oshib ketdi` : `Qoldi: ${mln(left)}`));
  const full = !my.room.includes('x');
  const act = button('act serve', left < 0 ? 'Arzonrogʻini tanlang' : full ? '🔑 Tayyor, topshiraman!' : 'Topshirish (hali joy boʻsh)', left >= 0 && my.send);
  return [make('div', 'my-room small', room(my.room.join('.'), 'Sizning xonangiz')), tabs, money, goods, act];
}
