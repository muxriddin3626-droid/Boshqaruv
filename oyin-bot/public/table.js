// Durak, domino va dengiz jangi ko'rinishi. Bu yerga faqat server ma'lumoti (karta kodlari, raqamlar) keladi.
import { fleet } from './ustki.js';
import { cardFace, suitIcon, tileFace, chainSvg, shipSvg } from './cards.js';

const other = (c) => (c === 'w' ? 'b' : 'w');
// Yangi koʻrinishli asosiy oʻyinlar: sahifa rangi va muhiti olam.css da.
const WORLDS = ['chess', 'checkers', 'durak', 'mafiya', 'billiard', 'xokkey', 'penalti', 'avto', 'tank', 'kontra', 'juft', 'meva', 'nardi', 'domino', 'sea'];
export function world(kind) {
  if (WORLDS.includes(kind)) document.body.classList.add('olam', `w-${kind}`);
  return WORLDS.includes(kind);
}
export const make = (tag, cls = '', html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
export const button = (cls, html, onclick, label) => {
  const b = make('button', cls, html);
  b.type = 'button';
  if (onclick) b.onclick = onclick;
  else b.disabled = true;
  if (label) b.ariaLabel = label;
  return b;
};
const canPlay = (g, id) => g.moves.find((m) => m.id === id);

// ---------- Durak ----------

export const cardName = (c) => `${c[0] === 'T' ? 10 : c[0]} ${{ s: '♠', h: '♥', d: '♦', c: '♣' }[c[1]]}`;
export const RANKS = '6789TJQKA';
let seen = { game: null, hand: new Set(), table: new Set() }; // faqat yangi karta uchib tushadi

// Kartalarni yelpig'ich qilib joylaydi. Barmoq sig'ishi uchun bir qatorda ko'pi bilan `most` ta.
export function spread(cards, width, size, most = 99) {
  const count = Math.max(1, Math.ceil(cards.length / most));
  const per = Math.ceil(cards.length / count);
  const rows = Array.from({ length: count }, (_, r) => cards.slice(r * per, (r + 1) * per));
  rows.forEach((row, r) => {
    const mid = (row.length - 1) / 2;
    const step = Math.min(size * 0.86, (width - size - 8) / Math.max(1, row.length - 1));
    const bend = Math.min(4, 24 / row.length);
    row.forEach((el, i) => {
      el.style.setProperty('--x', `${((i - mid) * step).toFixed(1)}px`);
      el.style.setProperty('--y', `${((i - mid) ** 2 * bend * 0.22 + r * size * 0.9).toFixed(1)}px`);
      el.style.setProperty('--r', `${((i - mid) * bend).toFixed(1)}deg`);
    });
  });
  return rows.length;
}

function durak(g, root, play) {
  const x = g.extra;
  const mine = g.moves.length > 0;
  const foe = other(g.me);
  if (seen.game !== g.id) seen = { game: g.id, hand: new Set(), table: new Set() };
  const width = root.clientWidth - 40;

  const rival = make('div', 'fan top');
  const backs = x.rival
    ? x.rival.map((c) => make('span', 'card', cardFace(c)))
    : Array.from({ length: Math.min(x.counts[foe], 14) }, () => make('span', 'card back'));
  spread(backs, width * (x.rival ? 1 : 0.62), x.rival ? 50 : 38);
  if (x.rival?.length) rival.classList.add('open');
  if (!x.rival) rival.append(make('span', 'count', String(x.counts[foe])));
  rival.prepend(...backs);

  // Koloda: kozir ostida ko'ndalang yotadi.
  const deck = make('div', 'stock');
  if (x.deck) deck.append(make('span', 'card trump', cardFace(x.trumpCard)));
  if (x.deck > 1) deck.append(make('span', 'card back pile'));
  deck.append(make('small', '', x.deck ? `${suitIcon(x.trump)} ${x.deck} ta` : `${suitIcon(x.trump)} kozir`));
  if (!x.deck) deck.classList.add('empty');

  // Raund tugagach, oxirgi stol keyingi yurishgacha ko'rinib turadi.
  const old = !x.table.length && x.prev;
  const table = make('div', `felt${old ? ' old' : ''}`);
  for (const p of old ? x.prev.table : x.table) {
    const pair = make('div', 'pair');
    [p.a, p.b].forEach((c, k) => {
      if (!c) return;
      const by = (k === 0) === ((old ? other(x.prev.by) : x.attacker) === g.me) ? 'up' : 'down';
      pair.append(make('span', `card${k ? ' over' : ''}${seen.table.has(c) ? '' : ` fly-${by}`}`, cardFace(c)));
    });
    table.append(pair);
  }
  if (old) table.append(make('em', x.prev.how, x.prev.how === 'bito' ? '✔ Bito' : x.prev.by === g.me ? 'Siz oldingiz' : 'Raqib oldi'));
  seen.table = new Set((old ? x.prev.table : x.table).flatMap((p) => [p.a, p.b]));

  const out = make('div', 'heap');
  if (x.out) out.append(...Array.from({ length: Math.min(3, Math.ceil(x.out / 8)) }, () => make('span', 'card back')));

  const hand = make('div', 'fan own');
  const order = (c) => (c[1] === x.trump ? 100 : 'shcd'.indexOf(c[1]) * 10) + RANKS.indexOf(c[0]);
  const cards = x.hand.slice().sort((a, b) => order(a) - order(b)).map((c) => {
    const move = canPlay(g, c);
    const el = button(`card${mine ? (move ? ' can' : ' cant') : ''}${seen.hand.has(c) ? '' : ' deal'}`, cardFace(c), move && (() => play(move)), cardName(c));
    el.dataset.card = c;
    return el;
  });
  hand.style.setProperty('--rows', spread(cards, width, 66, 9) - 1);
  hand.append(...cards);
  seen.hand = new Set(x.hand);

  const acts = make('div', 'acts');
  const pass = canPlay(g, 'bito');
  const take = canPlay(g, 'oldi');
  if (pass) acts.append(button('act', x.taking ? 'Boʻldi, olsin' : '✔ Bito', () => play(pass)));
  if (take) acts.append(button('act take', '✋ Olaman', () => play(take)));
  if (!pass && !take && g.status === 'active') acts.append(make('span', 'say', durakHint(g) || 'Raqib oʻylayapti...'));
  const mid = make('div', 'mid-row');
  mid.append(deck, table, out);
  rival.classList.add(`bk-${g.players[foe].back}`);
  mid.classList.add(`bk-${g.players[g.me].back}`);
  root.classList.add('cloth', `ft-${g.felt}`);
  root.replaceChildren(rival, mid, acts, hand);
}

// Himoyachiga: nima bilan yopish mumkin.
export function closeHint(card, trump, moves) {
  const name = (s) => ({ s: '♠', h: '♥', d: '♦', c: '♣' }[s]);
  if (moves.length === 1) return `${cardName(card)} ni yopadigan karta yoʻq, «Olaman» bosing`;
  return `${cardName(card)} ni yoping: kattaroq ${name(card[1])}${card[1] === trump ? '' : ` yoki kozir ${name(trump)}`}`;
}

function durakHint(g) {
  const x = g.extra;
  const mine = g.turn === g.me;
  if (x.taking) return mine ? 'Raqib olyapti. Yana tashlaysizmi? Boʻlmasa «Boʻldi, olsin»' : 'Olyapsiz. Raqib yana tashlashi mumkin';
  if (!mine) return null;
  if (x.attacker !== g.me) return closeHint(x.table.at(-1).a, x.trump, g.moves);
  return x.table.length ? (g.moves.length === 1 ? 'Qoʻshadigan karta yoʻq, «Bito» bosing' : 'Yorqin kartani qoʻshing yoki «Bito» bosing') : 'Istalgan kartani tashlang, kichigidan boshlagan yaxshi';
}

// ---------- Domino ----------

let chosen = null; // ikkala uchiga ham tushadigan tosh

function domino(g, root, play) {
  const x = g.extra;
  const mine = g.moves.length > 0;
  if (!mine || !g.moves.some((m) => m.id === `${chosen}L`)) chosen = null;
  const rival = make('div', 'fan');
  if (x.rival) rival.append(...x.rival.map((t) => make('span', 'tile', tileFace(t))));
  else rival.append(...Array.from({ length: Math.min(x.counts[other(g.me)], 14) }, () => make('span', 'tile back')), make('span', 'num', `${x.counts[other(g.me)]} ta`));

  const chain = make('div', 'chain');
  if (x.chain.length) chain.innerHTML = chainSvg(x.chain, x.start, x.lastTile[2] === 'L' ? 0 : x.chain.length - 1);
  if (!x.chain.length) chain.append(make('em', '', 'Eng katta juft tosh boshlaydi'));

  const acts = make('div', 'acts');
  if (chosen) {
    const ends = [['L', `⬅️ Boshiga (${x.chain[0][0]})`], ['R', `Oxiriga (${x.chain.at(-1)[1]}) ➡️`]];
    acts.append(...ends.map(([end, text]) => button('act', text, () => play(canPlay(g, chosen + end)))));
  }
  const hand = make('div', 'fan own');
  for (const t of x.hand) {
    const moves = g.moves.filter((m) => m.id.startsWith(t));
    const pick = () => {
      if (moves.length === 1) return play(moves[0]);
      chosen = chosen === t ? null : t;
      domino(g, root, play);
    };
    hand.append(button(`tile${mine ? (moves.length ? ' can' : ' cant') : ''}${chosen === t ? ' sel' : ''}`, tileFace(t), moves.length ? pick : null, `${t[0]}-${t[1]}`));
  }
  root.replaceChildren(rival, make('p', 'num', x.points ? `Qoʻldagi ochko: siz ${x.points[g.me]}, raqib ${x.points[other(g.me)]}` : `Bozorda ${x.stock} ta tosh`), chain, acts, hand);
}

function dominoHint(g) {
  const x = g.extra;
  const parts = [];
  if (x.passed) parts.push(x.passed === g.me ? 'Sizda yurish yoʻq edi.' : 'Raqib yurolmadi.');
  if (x.drew) parts.push(`${x.drew.color === g.me ? 'Siz' : 'Raqib'} bozordan ${x.drew.n} ta oldi${x.drew.color === g.me ? 'ngiz' : ''}.`);
  if (g.turn === g.me) parts.push(chosen ? 'Qaysi uchiga qoʻyasiz?' : x.chain.length ? `Uchlarida ${x.chain[0][0]} va ${x.chain.at(-1)[1]}. Yorqin toshni bosing` : 'Yorqin toshni bosing');
  return parts.join(' ') || null;
}

// ---------- Dengiz jangi ----------

const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
let layout = null; // [{ at, dir }] - hali yuborilmagan joylashuv
let ready = false;
let picked = null;
let seaGame = null;
let ships = null; // katta dengizdagi hajmli kemalar
function deepSea(box, boats, signs = []) {
  if (ships) ships.move(box);
  else ships = fleet(box);
  ships.show({ boats, signs });
}

const cellsOf = ({ at, dir }, len) => {
  const fits = dir === 'v' ? Math.floor(at / 10) + len <= 10 : (at % 10) + len <= 10;
  return fits ? Array.from({ length: len }, (_, i) => at + i * (dir === 'v' ? 10 : 1)) : null;
};
const near = (a, b) => Math.abs((a % 10) - (b % 10)) <= 1 && Math.abs(Math.floor(a / 10) - Math.floor(b / 10)) <= 1;
// i-kemani shu joyga qo'ysa bo'ladimi?
const free = (ships, i, place) => {
  const cells = cellsOf(place, FLEET[i]);
  return cells && !ships.some((s, k) => s && k !== i && cellsOf(s, FLEET[k]).some((x) => cells.some((c) => near(x, c))));
};

function randomFleet() {
  for (;;) {
    const ships = [];
    for (let i = 0; i < FLEET.length; i++) {
      const options = [];
      for (let at = 0; at < 100; at++) for (const dir of ['h', 'v']) if (free(ships, i, { at, dir })) options.push({ at, dir });
      if (!options.length) break;
      ships.push(options[Math.floor(Math.random() * options.length)]);
    }
    if (ships.length === FLEET.length) return ships;
  }
}

// Yonma-yon cho'kkan kataklardan raqib kemasini tiklaydi.
function wrecks(marks) {
  const res = [];
  marks.forEach((m, i) => {
    if (m !== 'X' || (i % 10 && marks[i - 1] === 'X') || marks[i - 10] === 'X') return;
    const step = marks[i + 10] === 'X' ? 10 : 1;
    const cells = [i];
    while (marks[cells.at(-1) + step] === 'X' && (step === 10 || (cells.at(-1) + 1) % 10)) cells.push(cells.at(-1) + step);
    res.push(cells);
  });
  return res;
}
const toBoats = (ships, marks) => ships.map((cells) => ({ cells, dir: cells[1] === cells[0] + 10 ? 'v' : 'h', sunk: cells.every((c) => marks[c] === 'X') }));

function grid(cls, cellClass, onTap, boats = []) {
  const box = make('div', `sea-grid ${cls}`);
  for (let i = 0; i < 100; i++) {
    const c = button(cellClass(i), '', onTap(i), `${'ABCDEFGHIJ'[i % 10]}${Math.floor(i / 10) + 1}`);
    c.dataset.at = i;
    box.append(c);
  }
  for (const { cells, dir, sunk, sel } of boats) {
    const el = make('span', `at${sel ? ' picked' : ''}`, shipSvg(cells.length, dir === 'v', sunk));
    const [w, h] = dir === 'v' ? [1, cells.length] : [cells.length, 1];
    el.style.cssText = `left:${(cells[0] % 10) * 10}%;top:${Math.floor(cells[0] / 10) * 10}%;width:${w * 10}%;height:${h * 10}%`;
    box.append(el);
  }
  return box;
}

function seaPlace(g, root, play) {
  layout ||= randomFleet();
  const mine = g.moves.length > 0;
  // "Tayyor" oldindan bosilgan bo'lsa, navbat kelishi bilan o'zi ketadi.
  if (ready && mine) {
    ready = false;
    play({ id: `p${layout.map((s) => String(s.at).padStart(2, '0') + s.dir).join('')}` });
  }
  const done = ready || g.extra.placed[g.me];
  const owner = new Map(layout.flatMap((s, i) => cellsOf(s, FLEET[i]).map((c) => [c, i])));
  const redraw = () => seaPlace(g, root, play);
  const tap = (at) => {
    const i = owner.get(at);
    if (picked !== null && i === picked) {
      // Tanlangan kema yana bosilsa - buriladi.
      const turned = { at: layout[i].at, dir: layout[i].dir === 'h' ? 'v' : 'h' };
      if (free(layout, i, turned)) layout[i] = turned;
    } else if (i !== undefined) {
      picked = i;
    } else if (picked !== null) {
      const moved = { at, dir: layout[picked].dir };
      if (free(layout, picked, moved)) layout[picked] = moved;
    }
    redraw();
  };
  const boats = layout.map((s, i) => ({ cells: cellsOf(s, FLEET[i]), dir: s.dir, sel: i === picked && !done }));
  const sea = grid('big', (i) => (owner.has(i) ? `ship${owner.get(i) === picked && !done ? ' sel' : ''}` : ''), (i) => (done ? null : () => tap(i)), boats);
  const acts = make('div', 'acts');
  if (!done) {
    acts.append(
      button('act', '🔀 Boshqacha', () => { layout = randomFleet(); picked = null; redraw(); }),
      button('act take', '✅ Tayyor', () => { ready = true; picked = null; redraw(); })
    );
  }
  root.replaceChildren(make('p', 'num', done ? 'Kemalaringiz joyida. Raqib kutilmoqda...' : 'Yoqsa, «Tayyor» ni bosing. Koʻchirish: kemani bosing, keyin yangi joyini. Yana bosilsa - buriladi.'), sea, acts);
  deepSea(sea, boats);
}

const fleetText = (left) => [4, 3, 2, 1].map((n) => `${'▪'.repeat(n)}×${left.filter((x) => x === n).length}`).join('  ');

function sea(g, root, play) {
  if (seaGame !== g.id) {
    seaGame = g.id;
    layout = picked = null;
    ready = false;
    ships?.end();
    ships = null;
  }
  const x = g.extra;
  if (x.stage === 'place') {
    if (g.status === 'cancelled') return root.replaceChildren();
    return seaPlace(g, root, play);
  }
  const cls = (sideName) => {
    const { ships, marks } = x[sideName];
    const own = new Set(ships?.flat());
    const target = sideName === 'rival' ? g.me : other(g.me);
    return (i) => [own.has(i) && 'ship', { o: 'miss', x: 'hit', X: 'sunk' }[marks[i]], x.shot?.by === target && x.shot.at === i && 'shot'].filter(Boolean).join(' ');
  };
  root.replaceChildren(
    // Pastdagi holat yozuvi ekranga sig'masligi mumkin - shu yerda ham turadi.
    make('p', `turn${g.moves.length ? ' me' : ''}`, g.status === 'active' ? seaHint(g) || 'Raqib otmoqda...' : 'Oʻyin tugadi'),
    make('p', 'num', `🎯 Raqib dengizi: shu yerga oting<br>Qoldi: ${fleetText(x.rival.left)}`),
    grid(`big${g.moves.length ? ' aim' : ''}`, cls('rival'), (i) => {
      const move = canPlay(g, String(i));
      return move && (() => play(move));
    }, toBoats(x.rival.ships || wrecks(x.rival.marks), x.rival.marks)),
    make('p', 'sea-key', '<span><i></i>boʻsh suv</span><span><i class="f"></i>tegdi</span><span><i class="s"></i>choʻkdi</span>'),
    make('p', 'num', `🛡 Sizning dengizingiz<br>Qoldi: ${fleetText(x.mine.left)}`),
    grid('small', cls('mine'), () => null, toBoats(x.mine.ships, x.mine.marks))
  );
  deepSea(root.querySelector('.sea-grid.big'), toBoats(x.rival.ships || wrecks(x.rival.marks), x.rival.marks), [...x.rival.marks].map((m) => (m === 'o' || m === 'x' || m === 'X' ? m : '')));
}

function seaHint(g) {
  const { stage, shot } = g.extra;
  const mine = g.turn === g.me;
  if (stage === 'place') return mine ? 'Kemalarni joylashtiring' : 'Raqib kemalarini joylashtiryapti';
  if (!shot) return mine ? 'Tepadagi dengizdan katak bosing' : null;
  const who = shot.by === g.me ? 'Siz' : 'Raqib';
  const how = { choktirdi: `${who} kemani choʻktirdi${who === 'Siz' ? 'ngiz' : ''}! 💥`, tegdi: `${who} tekkizdi${who === 'Siz' ? 'ngiz' : ''}! 🔥`, otmadi: `${who} tekkizolmadi${who === 'Siz' ? 'ngiz' : ''}. 🌊` }[shot.how];
  const next = shot.by !== g.me ? 'Endi siz oting' : shot.how === 'tegdi' ? 'Yana oting: yonidagi katakni sinang' : 'Yana oting';
  return `${how} ${mine ? next : 'Raqib otmoqda...'}`;
}

export const TABLES = {
  durak: { render: durak, hint: durakHint },
  domino: { render: domino, hint: dominoHint },
  sea: { render: sea, hint: seaHint },
};
