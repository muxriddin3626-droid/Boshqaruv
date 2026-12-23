// Durak, domino va dengiz jangi ko'rinishi. Bu yerga faqat server ma'lumoti (karta kodlari, raqamlar) keladi.
const SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
const other = (c) => (c === 'w' ? 'b' : 'w');
const make = (tag, cls = '', html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const button = (cls, html, onclick, label) => {
  const b = make('button', cls, html);
  b.type = 'button';
  if (onclick) b.onclick = onclick;
  else b.disabled = true;
  if (label) b.ariaLabel = label;
  return b;
};
const canPlay = (g, id) => g.moves.find((m) => m.id === id);

// ---------- Durak ----------

const cardFace = (c) => `<b>${c[0] === 'T' ? 10 : c[0]}</b><i>${SUIT[c[1]]}\uFE0E</i>`;
const cardClass = (c) => `card ${c[1] === 'h' || c[1] === 'd' ? 'red' : 'black'}`;
const cardName = (c) => `${c[0] === 'T' ? 10 : c[0]} ${SUIT[c[1]]}`;
const RANKS = '6789TJQKA';

function durak(g, root, play) {
  const x = g.extra;
  const mine = g.moves.length > 0;
  const rival = make('div', 'fan');
  if (x.rival) rival.append(...x.rival.map((c) => make('span', cardClass(c), cardFace(c))));
  else rival.append(...Array.from({ length: Math.min(x.counts[other(g.me)], 12) }, () => make('span', 'card back')), make('span', 'num', `${x.counts[other(g.me)]} ta`));

  const deck = make('div', 'deck');
  deck.append(x.deck ? make('span', cardClass(x.trumpCard), cardFace(x.trumpCard)) : make('span', `card none ${cardClass(x.trumpCard).split(' ')[1]}`, `<i>${SUIT[x.trump]}\uFE0E</i>`),
    make('small', '', x.deck ? `Kozir<br>${x.deck} ta qoldi` : 'Kozir<br>koloda tugadi'));
  // Raund tugagach, oxirgi stol keyingi yurishgacha ko'rinib turadi.
  const old = !x.table.length && x.prev;
  const table = make('div', `felt${old ? ' old' : ''}`);
  for (const p of old ? x.prev.table : x.table) {
    const pair = make('div', 'pair');
    pair.append(make('span', cardClass(p.a), cardFace(p.a)));
    if (p.b) pair.append(make('span', `${cardClass(p.b)} over`, cardFace(p.b)));
    table.append(pair);
  }
  if (old) table.append(make('em', '', x.prev.how === 'bito' ? 'Bito' : x.prev.by === g.me ? 'Siz oldingiz' : 'Raqib oldi'));

  const hand = make('div', 'fan own');
  const order = (c) => (c[1] === x.trump ? 100 : 'shcd'.indexOf(c[1]) * 10) + RANKS.indexOf(c[0]);
  for (const c of x.hand.slice().sort((a, b) => order(a) - order(b))) {
    const move = canPlay(g, c);
    hand.append(button(`${cardClass(c)}${mine ? (move ? ' can' : ' cant') : ''}`, cardFace(c), move && (() => play(move)), cardName(c)));
  }
  const acts = make('div', 'acts');
  const pass = canPlay(g, 'bito');
  const take = canPlay(g, 'oldi');
  if (pass) acts.append(button('act', x.taking ? '✅ Boʻldi, olsin' : '✅ Bito', () => play(pass)));
  if (take) acts.append(button('act take', '✋ Olaman', () => play(take)));
  const mid = make('div', 'mid-row');
  mid.append(deck, table);
  root.replaceChildren(rival, mid, acts, hand);
}

function durakHint(g) {
  const x = g.extra;
  const mine = g.turn === g.me;
  if (x.taking) return mine ? 'Raqib olyapti. Yana tashlaysizmi?' : 'Olyapsiz. Raqib yana tashlashi mumkin';
  if (!mine) return null;
  if (x.attacker !== g.me) return 'Yoping yoki oling';
  return x.table.length ? 'Yana tashlang yoki «Bito» bosing' : 'Karta tashlang';
}

// ---------- Domino ----------

const DOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const half = (n) => `<svg viewBox="0 0 30 30" aria-hidden="true">${DOTS[n].map((d) => `<circle cx="${6.5 + (d % 3) * 8.5}" cy="${6.5 + Math.floor(d / 3) * 8.5}" r="2.9"/>`).join('')}</svg>`;
const tileFace = (t) => half(t[0]) + half(t[1]);
let chosen = null; // ikkala uchiga ham tushadigan tosh

function domino(g, root, play) {
  const x = g.extra;
  const mine = g.moves.length > 0;
  if (!mine || !g.moves.some((m) => m.id === `${chosen}L`)) chosen = null;
  const rival = make('div', 'fan');
  if (x.rival) rival.append(...x.rival.map((t) => make('span', 'tile', tileFace(t))));
  else rival.append(...Array.from({ length: Math.min(x.counts[other(g.me)], 14) }, () => make('span', 'tile back')), make('span', 'num', `${x.counts[other(g.me)]} ta`));

  const chain = make('div', 'chain');
  x.chain.forEach((t, i) => {
    const fresh = x.lastTile && i === (x.lastTile[2] === 'L' ? 0 : x.chain.length - 1);
    chain.append(make('span', `tile flat${fresh ? ' new' : ''}`, tileFace(t)));
  });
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
  if (g.turn === g.me) parts.push(chosen ? 'Qaysi uchiga qoʻyasiz?' : 'Sizning navbatingiz');
  return parts.join(' ') || null;
}

// ---------- Dengiz jangi ----------

const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
let layout = null; // [{ at, dir }] - hali yuborilmagan joylashuv
let ready = false;
let picked = null;
let seaGame = null;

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

function grid(cls, cellClass, onTap) {
  const box = make('div', `sea-grid ${cls}`);
  for (let i = 0; i < 100; i++) {
    const c = button(cellClass(i), '', onTap(i), `${'ABCDEFGHIJ'[i % 10]}${Math.floor(i / 10) + 1}`);
    c.dataset.at = i;
    box.append(c);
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
  const sea = grid('big', (i) => (owner.has(i) ? `ship${owner.get(i) === picked && !done ? ' sel' : ''}` : ''), (i) => (done ? null : () => tap(i)));
  const acts = make('div', 'acts');
  if (!done) {
    acts.append(
      button('act', '🔀 Boshqacha', () => { layout = randomFleet(); picked = null; redraw(); }),
      button('act take', '✅ Tayyor', () => { ready = true; picked = null; redraw(); })
    );
  }
  root.replaceChildren(make('p', 'num', done ? 'Kemalaringiz joyida. Raqib kutilmoqda...' : 'Kemani bosing, keyin yangi joyini bosing. Yana bosilsa - buriladi.'), sea, acts);
}

const fleetText = (left) => [4, 3, 2, 1].map((n) => `${'▪'.repeat(n)}×${left.filter((x) => x === n).length}`).join('  ');

function sea(g, root, play) {
  if (seaGame !== g.id) {
    seaGame = g.id;
    layout = picked = null;
    ready = false;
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
    make('p', 'num', `Raqib dengizi. Qoldi: ${fleetText(x.rival.left)}`),
    grid(`big${g.moves.length ? ' aim' : ''}`, cls('rival'), (i) => {
      const move = canPlay(g, String(i));
      return move && (() => play(move));
    }),
    make('p', 'num', `Sizning dengizingiz. Qoldi: ${fleetText(x.mine.left)}`),
    grid('small', cls('mine'), () => null)
  );
}

function seaHint(g) {
  const { stage, shot } = g.extra;
  const mine = g.turn === g.me;
  if (stage === 'place') return mine ? 'Kemalarni joylashtiring' : 'Raqib kemalarini joylashtiryapti';
  if (!shot) return mine ? 'Raqib dengiziga oʻq uzing' : null;
  const who = shot.by === g.me ? 'Siz' : 'Raqib';
  const how = { choktirdi: `${who} kemani choʻktirdi${who === 'Siz' ? 'ngiz' : ''}! 💥`, tegdi: `${who} tekkizdi${who === 'Siz' ? 'ngiz' : ''}! 🔥`, otmadi: `${who} tekkizolmadi${who === 'Siz' ? 'ngiz' : ''}. 🌊` }[shot.how];
  return `${how} ${mine ? 'Oʻq uzing' : 'Raqib otmoqda...'}`;
}

export const TABLES = {
  durak: { render: durak, hint: durakHint },
  domino: { render: domino, hint: dominoHint },
  sea: { render: sea, hint: seaHint },
};
