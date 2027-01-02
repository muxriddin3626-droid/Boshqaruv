// "Savdogar" ekrani: 24 katakli taxta. Har yurish voqealari (zar, yurish, ijara) navbat bilan ko'rsatiladi.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { trade } from './ustki.js';

const COLORS = [['#35d07f', '#157a45'], ['#ff6b7d', '#b52640'], ['#ffc53d', '#b87400'], ['#57b7ff', '#1c62bb']];
const GROUPS = ['#a9714b', '#5cc8e8', '#e866b0', '#f58a34', '#e5383b', '#e3b505', '#2b6fe0'];
const ICONS = { start: '🚩', jail: '🚔', rest: '🍵', police: '👮', card: '🎁' };
const ABOUT = {
  start: 'Oʻtgan har safar maosh olasiz', jail: 'Bu yerga tushib qolsangiz hech narsa boʻlmaydi. Faqat politsiya olib kelsa, qamoqda oʻtirasiz', rest: 'Choy ichib dam olasiz, hech narsa toʻlanmaydi',
  police: 'Bu katakka tushsangiz, qamoqqa olib ketadi', card: 'Omad kartasi: yaxshisi ham, yomoni ham chiqadi',
};
const DOTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const die = (n) => `<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="1" y="1" width="28" height="28" rx="7" fill="#fff" stroke="#c9c2b2"/>${DOTS[n].map((d) => `<circle cx="${7.5 + (d % 3) * 7.5}" cy="${7.5 + Math.floor(d / 3) * 7.5}" r="2.7" fill="#222"/>`).join('')}</svg>`;
// Start o'ng pastda, keyin soat yo'nalishida: chapga, tepaga, o'ngga, pastga. [qator, ustun]
const spot = (k) => (k <= 6 ? [6, 6 - k] : k <= 12 ? [12 - k, 0] : k <= 18 ? [0, k - 12] : [k - 18, 6]);
const icon = (c) => ICONS[c.kind] || (c.kind === 'road' ? (c.name === 'Poyezd' ? '🚆' : '✈️') : '');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export const wait = () => Math.max(0, (my?.until || 0) - Date.now());
export function hint(g, ui) {
  if (my?.busy) return '';
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} eng boy boʻldi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi savdo!' }[g.how];
  if (g.seats[g.me].out) return 'Pulingiz tugadi. Qolganlarni kuzating 👀';
  return g.turn === g.me ? '' : `${ui.short(g.turn)} navbati...`;
}

const name = (i) => (i === my.g.me ? 'Siz' : my.ui.short(i));
const mine = (i, me, other) => (i === my.g.me ? me : other);
function words(x) {
  const c = my.g.cells[x.c]?.name;
  return {
    maosh: () => `🚩 ${name(x.i)}: Startdan oʻtib, maosh +${x.sum}`,
    ol: () => `🏷 ${name(x.i)}: ${c} sotib ${mine(x.i, 'oldingiz', 'olindi')}, −${x.sum}`,
    qur: () => `🏠 ${name(x.i)}: ${c}da ${x.n}-uy qurildi, −${x.sum}`,
    yoq: () => `${name(x.i)}: ${mine(x.i, 'oʻtkazib yubordingiz', 'oʻtkazib yubordi')}`,
    ijara: () => (x.to === my.g.me ? `💰 ${my.ui.short(x.i)} sizga ${x.sum} ijara toʻladi (${c})` : `💸 ${name(x.i)}: ${c} uchun ${name(x.to) === 'Siz' ? 'sizga' : `${name(x.to)}ga`} ijara −${x.sum}`),
    omad: () => `🎁 ${name(x.i)}: ${x.t}${x.sum ? ` (${x.sum > 0 ? '+' : '−'}${Math.abs(x.sum)})` : ''}`,
    qamoq: () => `👮 ${name(x.i)}: ${mine(x.i, 'qamoqqa tushdingiz', 'qamoqqa tushdi')}`,
    garov: () => `🔓 ${name(x.i)}: garov uchun −${x.sum}`,
    chiq: () => `🔓 ${name(x.i)}: ${mine(x.i, 'qamoqdan chiqdingiz', 'qamoqdan chiqdi')}`,
    otir: () => `🚔 ${name(x.i)}: bir xil zar tushmadi, qamoqda`,
    sot: () => `📉 ${name(x.i)}: pul yetmadi, ${c} ${x.sum} ga sotildi`,
    sindi: () => `💥 ${name(x.i)}: ${mine(x.i, 'pulingiz tugadi', 'puli tugadi')}`,
    yana: () => `🎲 Bir xil zar: ${mine(x.i, 'yana tashlaysiz', `${name(x.i)} yana tashlaydi`)}`,
  }[x.k]?.();
}

function tokens() {
  const by = new Map();
  my.at.forEach((k, i) => my.g.seats[i].out || by.set(k, [...(by.get(k) || []), i]));
  my.men.forEach((el, i) => (el.hidden = my.g.seats[i].out));
  for (const [k, list] of by) {
    const [r, c] = spot(k);
    list.forEach((i, n) => {
      const [dx, dy] = list.length === 1 ? [0, 0] : [[-1, -1], [1, 1], [1, -1], [-1, 1]][n].map((v) => v * 2.7);
      my.spots[i] = [dx * 0.07, -dy * 0.07 - 0.12];
      my.men[i].style.left = `${((c + 0.5) / 7) * 100 + dx}%`;
      my.men[i].style.top = `${((r + 0.5) / 7) * 100 + dy + 2.4}%`;
    });
  }
  deep();
}
// Hajmli odamchalar, uylar va zar.
function deep(roll = false) {
  my.deep.show({ men: my.at.map((k, i) => ({ k, dx: my.spots[i]?.[0] || 0, dy: my.spots[i]?.[1] || 0, out: my.g.seats[i].out })), up: my.homes, dice: my.dice, faces: my.faces, roll });
}
function tell(text) {
  my.log = [...my.log, text].slice(-3);
  my.news.replaceChildren(...my.log.map((t) => my.ui.text('p', '', t)));
}

// Server show() bilan bir xil vaqtlar: hamma telefonda birga tugaydi.
async function play(g) {
  const run = ++my.run;
  my.busy = true;
  my.until = Date.now() + g.show;
  for (const x of g.last) {
    if (run !== my.run) return;
    if (x.k === 'zar') {
      my.dice.innerHTML = x.d.map(die).join('');
      my.dice.classList.remove('roll');
      void my.dice.offsetWidth;
      my.dice.classList.add('roll');
      my.faces = x.d;
      deep(true);
      sound('card');
      await pause(650);
      continue;
    }
    if (x.k === 'yur') {
      for (let k = 1; k <= Math.abs(x.n); k++) {
        if (run !== my.run) return;
        my.at[x.i] = (x.from + k * Math.sign(x.n) + 24) % 24;
        tokens();
        sound('move');
        await pause(Math.min(120, 1440 / Math.abs(x.n)));
      }
      continue;
    }
    const text = words(x);
    if (text) tell(text);
    if (x.k === 'qamoq') {
      my.at[x.i] = 6;
      tokens();
    }
    const me = x.i === g.me || x.to === g.me;
    if (['maosh', 'ol', 'qur'].includes(x.k) || (x.k === 'ijara' && x.to === g.me)) sound('coin');
    else if (x.k === 'omad') sound(x.sum < 0 ? 'miss' : 'check');
    else if (['ijara', 'qamoq', 'sindi'].includes(x.k)) sound('miss');
    if (me && ['ijara', 'qamoq', 'sindi'].includes(x.k)) buzz(x.to === g.me ? 'win' : 'hit');
    await pause({ omad: 1450, ijara: 850, qamoq: 650, sindi: 850 }[x.k] || 0);
  }
  if (run !== my.run) return;
  my.busy = false;
  my.at = g.at.slice();
  my.ui.redraw();
}

function card(k) {
  const { g, ui } = my;
  const c = g.cells[k];
  const box = make('div', 'deed');
  box.append(ui.text('b', 'deed-name', `${icon(c) || '🏙'} ${c.name}`));
  if (c.kind === 'city') box.firstChild.style.background = GROUPS[c.group];
  if (!c.price) {
    box.append(ui.text('p', '', c.kind === 'start' ? `${ABOUT.start}: +${g.pay}` : ABOUT[c.kind]));
    return box;
  }
  const owner = g.own[k];
  box.append(ui.text('p', '', owner === undefined ? `Narxi: ${c.price}` : `Egasi: ${owner === g.me ? 'siz' : ui.short(owner)} · ijara ${c.rent}`));
  const list = make('span', 'deed-rent');
  const names = c.kind === 'city' ? ['🏷', '1🏠', '2🏠', '3🏠'] : ['1 ta', '2 ta'];
  list.append(...c.table.map((v, n) => ui.text('i', owner !== undefined && c.kind === 'city' && (g.up[k] || 0) === n ? 'on' : '', `${names[n]} ${v}`)));
  box.append(list);
  return box;
}

function middle(g, ui) {
  const box = my.mid;
  const at = g.at[g.turn];
  const can = (id) => g.mine && !my.busy && g.moves.some((m) => m.id === id);
  const kids = [];
  if (my.look !== null) {
    kids.push(card(my.look), button('act soft', 'Yopish', () => {
      my.look = null;
      ui.redraw();
    }));
  } else if (g.status === 'done') {
    kids.push(ui.text('b', 'rich-title', '💰 Boylik'), ...g.seats.map((s, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place).map((i) => ui.text('p', i === g.me ? 'rich me' : 'rich', `${g.seats[i].place}. ${name(i)}: ${g.seats[i].out ? 'sindi' : g.seats[i].rich}`)));
  } else if (can('ol') || can('qur')) {
    const c = g.cells[at];
    const pair = make('div', 'deed-acts');
    const go = (id) => () => ui.play(id);
    pair.append(can('ol') ? button('act good', `Olish −${c.price}`, go('ol')) : button('act good', `🏠 Qurish −${c.upCost}`, go('qur')), button('act soft', 'Kerak emas', go('yoq')));
    kids.push(card(at), pair);
  } else {
    kids.push(my.dice, my.news);
    if (can('zar')) {
      const pair = make('div', 'deed-acts');
      pair.append(button('act', g.seats[g.me].jail ? '🎲 Bir xil zar' : '🎲 Zar tashlash', () => ui.play('zar')));
      if (can('tola')) pair.append(button('act soft', `Garov −${g.bail}`, () => ui.play('tola')));
      kids.push(pair);
    }
  }
  box.replaceChildren(...kids);
}

function build(g, ui) {
  my = { id: g.id, step: g.step, at: g.at.slice(), run: 0, log: [], look: null, top: make('div'), g, ui };
  my.board = make('div', 'trade');
  my.cells = g.cells.map((c, k) => {
    const el = button(`plot on-${c.kind}`, '', () => {
      my.look = my.look === k ? null : k;
      sound('check');
      my.ui.redraw();
    }, c.name);
    const [r, col] = spot(k);
    Object.assign(el.style, { gridRow: r + 1, gridColumn: col + 1 });
    return el;
  });
  my.mid = make('div', 'trade-mid');
  my.dice = make('div', 'trade-dice', (g.dice || [6, 6]).map(die).join(''));
  my.news = make('div', 'trade-news');
  my.news.append(ui.text('p', '', 'Shaharlarni sotib oling, uy quring, ijara yigʻing!'));
  my.men = g.seats.map((s, i) => {
    const el = make('span', `pawn${i === g.me ? ' me' : ''}`);
    el.style.background = `radial-gradient(circle at 35% 30%, #fff, ${COLORS[i][0]} 45%, ${COLORS[i][1]})`;
    return el;
  });
  my.board.append(...my.cells, my.mid, ...my.men);
  my.foot = ui.text('p', 'quiz-foot', '');
  Object.assign(my, { spots: [], homes: {}, faces: g.dice || [6, 6], deep: trade(my.board, COLORS) });
  tokens();
}
function paint(g) {
  g.cells.forEach((c, k) => {
    const [el, owner, up] = [my.cells[k], g.own[k], g.up[k] || 0];
    const key = `${owner}${up}${c.rent}`;
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.innerHTML = `${c.kind === 'city' ? `<i style="background:${GROUPS[c.group]}">${'🏠'.repeat(up)}</i>` : `<em>${icon(c)}</em>`}<span>${c.name}</span>${c.price ? `<b>${owner === undefined ? c.price : c.rent}</b>` : ''}`;
    el.style.background = owner === undefined ? '' : COLORS[owner][0];
    el.ariaLabel = `${c.name}${c.price ? (owner === undefined ? `, narxi ${c.price}` : `, egasi ${name(owner)}, ijara ${c.rent}`) : ''}`;
  });
}

export function render(root, g, ui) {
  if (my?.id !== g.id) build(g, ui);
  Object.assign(my, { g, ui });
  if (g.step !== my.step) {
    const near = g.step === my.step + 1;
    my.step = g.step;
    my.look = null;
    if (near) play(g);
    else {
      my.run++;
      my.busy = false;
      my.at = g.at.slice();
      tokens();
    }
  }
  const done = g.status === 'done' && !my.busy;
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats n${g.size} quiz-seats`;
  // Pul va egalar voqea ko'rsatib bo'lingach yangilanadi, natija oldindan bilinib qolmasin.
  if (!my.busy || !my.top.children.length) {
    my.top.replaceChildren(...list.map((i) => {
      const s = g.seats[i];
      return ui.seat(i, {
        role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.out ? '💥' : s.jail ? '🚔' : '', gone: s.out && !done, on: g.status === 'active' && g.turn === i,
        body: make('span', 'score', `<b><i class="snake-dot" style="background:${COLORS[i][0]}"></i> ${s.cash}</b>`),
      });
    }));
    paint(g);
    my.homes = g.up;
  }
  my.cells.forEach((el, k) => el.classList.toggle('here', g.status === 'active' && !my.busy && k === g.at[g.turn]));
  middle(g, ui);
  if (!my.busy) my.foot.textContent = done ? `Boyligingiz: ${g.seats[g.me].rich} (pul va mulk)` : `${Math.min(g.round, g.total)} / ${g.total}-aylanma · boyligingiz ${g.seats[g.me].rich}`;
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.board, my.foot);
  deep();
}
