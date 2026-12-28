// Savdogar: zar tashlab shaharlarni sotib olish, uy qurish va ijara yig'ish. Qisqa tur: navbatlar soni cheklangan,
// oxirida boyligi (naqd pul + mulki) ko'pi yutadi. O'yin puli faqat shu stolda, tangaga aylanmaydi.
const { makeDice, shuffle } = require('../dice');

const [CASH, PAY, BAIL] = [800, 120, 50];
const city = (name, price, group) => ({ kind: 'city', name, price, group });
const CARD = { kind: 'card', name: 'Omad' };
const CELLS = [
  { kind: 'start', name: 'Start' }, city('Nukus', 60, 0), city('Xiva', 60, 0), CARD, city('Termiz', 100, 1), city('Qarshi', 110, 1),
  { kind: 'jail', name: 'Qamoq' }, city('Navoiy', 140, 2), city('Jizzax', 140, 2), CARD, { kind: 'road', name: 'Poyezd', price: 150 }, city('Guliston', 170, 3),
  { kind: 'rest', name: 'Choyxona' }, city('Buxoro', 190, 3), city('Namangan', 220, 4), CARD, city('Andijon', 220, 4), city('Fargʻona', 250, 5),
  { kind: 'police', name: 'Politsiya' }, city('Qoʻqon', 260, 5), { kind: 'road', name: 'Samolyot', price: 150 }, CARD, city('Samarqand', 320, 6), city('Toshkent', 380, 6),
];
const JAIL = 6;
const ROADS = CELLS.flatMap((c, k) => (c.kind === 'road' ? [k] : []));
const TOP = 3; // eng ko'p uy
const RENT = [0.25, 0.7, 1.3, 2.1]; // narxga nisbatan: uysiz, 1, 2, 3 uy
const roundsOf = (n) => (n === 2 ? 25 : n === 3 ? 20 : 16);
const upCost = (k) => Math.round(CELLS[k].price / 20) * 10;
const five = (v) => Math.max(5, Math.round(v / 5) * 5);

const start = (id, n) => ({
  id, n, step: 0, turn: 0, round: 1, rolls: 0, cards: 0, twice: 0, phase: 'zar', dice: null, last: [],
  men: Array.from({ length: n }, () => ({ cash: CASH, at: 0, jail: 0, out: 0 })), own: {}, up: {}, over: null,
});
const mine = (s, i) => Object.keys(s.own).map(Number).filter((k) => s.own[k] === i);
const set = (s, i, k) => CELLS[k].kind === 'city' && CELLS.every((c, j) => c.group !== CELLS[k].group || s.own[j] === i);
function rent(s, k) {
  const i = s.own[k];
  if (CELLS[k].kind === 'road') return ROADS.every((r) => s.own[r] === i) ? 100 : 40;
  const up = s.up[k] || 0;
  return five(CELLS[k].price * RENT[up] * (set(s, i, k) ? (up ? 1.3 : 2) : 1));
}
const wealth = (s, i) => (s.men[i].out ? 0 : s.men[i].cash + mine(s, i).reduce((a, k) => a + CELLS[k].price + (s.up[k] || 0) * upCost(k), 0));
const waiting = (s) => (s.over ? [] : [s.turn]);
function legal(s, i) {
  if (!waiting(s).includes(i)) return [];
  if (s.phase === 'ol') return ['ol', 'yoq'];
  if (s.phase === 'qur') return ['qur', 'yoq'];
  return s.men[i].jail && s.men[i].cash >= BAIL ? ['zar', 'tola'] : ['zar'];
}

// Pul yetmasa eng arzon mulki yarim narxiga sotiladi, u ham tugasa o'yindan chiqadi.
function lose(s, i, sum, to = -1) {
  const m = s.men[i];
  let pay = sum;
  for (const k of mine(s, i).sort((a, b) => CELLS[a].price + (s.up[a] || 0) * upCost(a) - CELLS[b].price - (s.up[b] || 0) * upCost(b))) {
    if (m.cash >= sum) break;
    const back = Math.round((CELLS[k].price + (s.up[k] || 0) * upCost(k)) / 2);
    m.cash += back;
    delete s.own[k];
    delete s.up[k];
    s.last.push({ k: 'sot', i, c: k, sum: back });
  }
  if (m.cash < sum) {
    pay = m.cash;
    m.out = s.men.filter((x) => x.out).length + 1;
    s.last.push({ k: 'sindi', i });
  }
  m.cash -= pay;
  if (to >= 0) s.men[to].cash += pay;
}
function gain(s, i, sum) {
  s.men[i].cash += sum;
}
function jail(s, i) {
  s.last.push({ k: 'qamoq', i });
  Object.assign(s.men[i], { at: JAIL, jail: 1 });
  s.twice = 0;
  s.dice = null; // bir xil zar chiqqan bo'lsa ham navbat o'tadi
}
function go(s, i, steps) {
  const m = s.men[i];
  const from = m.at;
  m.at = (from + steps + CELLS.length) % CELLS.length;
  s.last.push({ k: 'yur', i, from, n: steps });
  if (steps > 0 && from + steps >= CELLS.length) {
    gain(s, i, PAY);
    s.last.push({ k: 'maosh', i, sum: PAY });
  }
  land(s, i);
}

const CARDS = [
  { t: 'Toʻydan sovgʻa oldingiz', sum: 100 }, { t: 'Paxta hosili zoʻr boʻldi', sum: 150 }, { t: 'Bozorda savdo yurishdi', sum: 80 }, { t: 'Eski qarz qaytdi', sum: 50 },
  { t: 'Telefon ekrani sindi', sum: -60 }, { t: 'Mashina taʼmiri', sum: -90 }, { t: 'Mehmon keldi, osh qildingiz', sum: -40 }, { t: 'Tugʻilgan kun! Har bir oʻyinchi sizga pul beradi', each: 30 },
  { t: 'Yutqazdingiz, hammaga choy olib berasiz', each: -20 }, { t: 'Startga oʻting', to: 0 }, { t: 'Qizil chiroqda oʻtdingiz', jail: true }, { t: 'Uch katak oldinga', go: 3 },
];
function draw(s, i) {
  const pack = Math.floor(s.cards / CARDS.length);
  const c = CARDS[shuffle(`${s.id}:omad:${pack}`, CARDS.map((_, k) => k))[s.cards++ % CARDS.length]];
  s.last.push({ k: 'omad', i, t: c.t, sum: c.sum || c.each || 0 });
  if (c.sum > 0) gain(s, i, c.sum);
  if (c.sum < 0) lose(s, i, -c.sum);
  if (c.each) {
    s.men.forEach((m, j) => {
      if (j === i || m.out || s.men[i].out) return;
      if (c.each > 0) lose(s, j, c.each, i);
      else lose(s, i, -c.each, j);
    });
  }
  if (c.jail) jail(s, i);
  if (c.to === 0) go(s, i, CELLS.length - s.men[i].at);
  if (c.go) go(s, i, c.go);
}
function land(s, i) {
  const { at, cash } = s.men[i];
  const cell = CELLS[at];
  if (cell.kind === 'card') return draw(s, i);
  if (cell.kind === 'police') return jail(s, i);
  if (!cell.price) return undefined;
  const who = s.own[at];
  if (who === undefined) {
    if (cash >= cell.price) s.phase = 'ol';
  } else if (who !== i) {
    const sum = rent(s, at);
    s.last.push({ k: 'ijara', i, to: who, c: at, sum });
    lose(s, i, sum, who);
  } else if (cell.kind === 'city' && (s.up[at] || 0) < TOP && cash >= upCost(at)) s.phase = 'qur';
  return undefined;
}

function next(s) {
  const live = s.men.flatMap((m, i) => (m.out ? [] : [i]));
  if (live.length < 2) {
    s.over = {};
    return;
  }
  const m = s.men[s.turn];
  if (!m.out && s.dice && s.dice[0] === s.dice[1] && !m.jail && !s.free) {
    s.last.push({ k: 'yana', i: s.turn });
    return;
  }
  s.twice = 0;
  do {
    s.turn = (s.turn + 1) % s.n;
    if (!s.turn) s.round++;
  } while (s.men[s.turn].out);
  if (s.round > roundsOf(s.n)) s.over = {};
}
function out(s, i) {
  s.step++;
  s.last = [];
  lose(s, i, 1e9);
  if (s.turn === i || s.men.filter((m) => !m.out).length < 2) {
    s.phase = 'zar';
    next(s);
  }
}
function apply(s, i, id) {
  const m = s.men[i];
  s.step++;
  s.last = [];
  if (id === 'ol') {
    m.cash -= CELLS[m.at].price;
    s.own[m.at] = i;
    s.last.push({ k: 'ol', i, c: m.at, sum: CELLS[m.at].price });
  } else if (id === 'qur') {
    m.cash -= upCost(m.at);
    s.up[m.at] = (s.up[m.at] || 0) + 1;
    s.last.push({ k: 'qur', i, c: m.at, sum: upCost(m.at), n: s.up[m.at] });
  } else if (id === 'yoq') s.last.push({ k: 'yoq', i, c: m.at });
  else {
    s.free = false;
    if (id === 'tola') {
      m.jail = 0;
      m.cash -= BAIL;
      s.last.push({ k: 'garov', i, sum: BAIL });
    }
    // Kalitdan yasalgan zar: restartdan keyin ham o'sha sonlar chiqadi.
    s.dice = makeDice(s.id)(s.rolls++);
    const same = s.dice[0] === s.dice[1];
    s.last.push({ k: 'zar', i, d: s.dice });
    if (m.jail) {
      if (!same && m.jail < 3) {
        m.jail++;
        s.last.push({ k: 'otir', i });
        next(s);
        return;
      }
      m.jail = 0;
      s.free = true; // qamoqdan chiqqanda qo'shimcha navbat yo'q
      s.last.push({ k: 'chiq', i });
    } else if (same && ++s.twice === 3) {
      jail(s, i);
      next(s);
      return;
    }
    go(s, i, s.dice[0] + s.dice[1]);
    if (s.phase !== 'zar') return;
  }
  s.phase = 'zar';
  next(s);
}

const worth = (s, i) => (s.men[i].out ? s.men[i].out - 100 : wealth(s, i));
const order = (s) => s.men.map((_, i) => i).sort((a, b) => worth(s, b) - worth(s, a));
function result(s) {
  const list = s.men.map((_, i) => worth(s, i));
  const [max, min] = [Math.max(...list), Math.min(...list)];
  return list.map((v) => (max === min ? 'safe' : v === max ? 'first' : v === min ? 'loser' : 'safe'));
}
function policy(s, i) {
  const m = s.men[i];
  if (s.phase === 'ol') {
    const { group, price } = CELLS[m.at];
    const pal = CELLS.some((c, k) => k !== m.at && c.group === group && s.own[k] !== undefined);
    return m.cash - price >= (pal ? 40 : 120) || Math.random() < 0.15 ? 'ol' : 'yoq';
  }
  if (s.phase === 'qur') return m.cash - upCost(m.at) >= 150 ? 'qur' : 'yoq';
  return m.jail && m.cash > 400 && s.round < roundsOf(s.n) / 2 ? 'tola' : 'zar';
}

module.exports = {
  blunder: true,
  name: 'Savdogar', icon: '🏰', sizes: [2, 3, 4], usual: 2, ms: 20000, CELLS, wealth, rent,
  about: 'Zar tashlang, Oʻzbekiston shaharlarini sotib oling, uy quring va ijara yigʻing. Oxirida eng boyi yutadi.',
  start, out, step: (s) => s.step, waiting, legal, ok: (s, i, id) => legal(s, i).includes(id), apply, policy, result, order,
  // Oldingi yurish ekranda ko'rsatib bo'linsin.
  delay: (s) => 900 + show(s), limit: (s) => 20000 + show(s),
  seat: (s, i, done) => ({ cash: s.men[i].cash, rich: wealth(s, i), out: Boolean(s.men[i].out), jail: s.men[i].jail > 0, place: done ? order(s).indexOf(i) + 1 : 0 }),
  view: (s, me) => ({
    phase: s.phase, turn: s.turn, step: s.step, round: s.round, total: roundsOf(s.n), at: s.men.map((m) => m.at), own: s.own, up: s.up, dice: s.dice, last: s.last, show: show(s),
    cells: CELLS.map((c, k) => ({ ...c, ...(c.price && { rent: s.own[k] === undefined ? null : rent(s, k), upCost: c.kind === 'city' ? upCost(k) : 0, table: c.kind === 'city' ? RENT.map((r) => five(c.price * r)) : [40, 100] }) })),
    bail: BAIL, pay: PAY, best: s.over ? order(s)[0] : null, how: s.over ? result(s)[me] : null,
  }),
  say: (s, i) => `${{ first: '🏆 Siz yutdingiz!', loser: '😔 Bu safar boʻlmadi', safe: result(s).includes('first') ? '👍 Yaxshi oʻyin!' : '🤝 Durang' }[result(s)[i]]}\n${s.men[i].out ? 'Pulingiz tugab qoldi' : `Boyligingiz: ${wealth(s, i)}`}`,
  mark: (s, i) => (s.men[i].out ? ' - sindi' : ` - ${wealth(s, i)}`),
};
// Yurishni ko'rsatishga ketadigan vaqt (telefon ham shu hisob bilan chizadi).
function show(s) {
  return s.last.reduce((a, x) => a + ({ zar: 700, yur: Math.min(12, Math.abs(x.n || 0)) * 130, omad: 1500, ijara: 900, qamoq: 700, sindi: 900 }[x.k] || 0), 0);
}
