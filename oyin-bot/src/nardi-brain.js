// Nardi roboti. Zarlarni oldindan bilmaydi - faqat hozirgi holatni ko'radi.
const nardi = require('./nardi');

function side(me, opp, off) {
  let s = off * 32;
  let run = 0;
  let oppBack = opp.findIndex(Boolean); // raqibning eng orqadagi toshi
  if (oppBack < 0) oppBack = 24;
  for (let p = 0; p < 24; p++) {
    if (!me[p]) continue;
    s += me[p] * p;
    if (p < 18) s += 5; // ko'proq xona egallash - harakat erkinligi
    if (p > 0 && me[p] > 3) s -= (me[p] - 3) * 1.5;
  }
  s -= me[0] * 4;
  // Raqib hali o'tmagan joydagi ketma-ket xonalar uni to'sadi.
  for (let o = 0; o < 24; o++) {
    run = me[nardi.across(o)] && o > oppBack ? run + 1 : 0;
    s += run * 1.5;
  }
  return s;
}

function value(s, c) {
  const o = nardi.other(c);
  if (s.off[c] === 15) return 1e6;
  return side(s[c], s[o], s.off[c]) - side(s[o], s[c], s.off[o]);
}

// Shu zar bilan yetib boriladigan barcha yakuniy holatlar.
function endings(s) {
  const res = [];
  const seen = new Set();
  const walk = (x, first) => {
    const moves = x.left.length ? nardi.legal(x) : [];
    if (!moves.length) {
      res.push({ first, end: x });
      return;
    }
    for (const m of moves) {
      const next = nardi.apply(x, m);
      const key = `${next[s.turn].join()}|${next.left.join()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      walk(next, first || m);
    }
  };
  walk(s, null);
  return res;
}

function best(list, score) {
  let top = null;
  for (const x of list) {
    const v = score(x);
    if (!top || v > top.v) top = { ...x, v };
  }
  return top;
}

const LEVELS = { gentle: { random: 0.92, ms: 0 }, easy: { random: 0.7, ms: 0 }, medium: { random: 0, ms: 0 }, hard: { random: 0, ms: 1000 } };

function think(s, level) {
  const cfg = LEVELS[level];
  const id = (m) => `${m.p}/${m.d}`;
  const moves = nardi.legal(s);
  if (moves.length === 1) return id(moves[0]);
  if (Math.random() < cfg.random) return id(moves[Math.floor(Math.random() * moves.length)]);

  const me = s.turn;
  const opp = nardi.other(me);
  const list = endings(s)
    .map((x) => ({ ...x, v: value(x.end, me) }))
    .sort((a, b) => b.v - a.v);
  if (!cfg.ms || list[0].v >= 1e6) return id(list[0].first);

  // Kuchli: eng yaxshi nomzodlar uchun raqibning 21 xil zardagi javobini o'rtacha hisoblaydi.
  const deadline = Date.now() + cfg.ms;
  const checked = [];
  for (const x of list.slice(0, 6)) {
    let sum = 0;
    let done = true;
    for (let a = 1; a <= 6 && done; a++) {
      for (let b = a; b <= 6; b++) {
        if (Date.now() > deadline) {
          done = false;
          break;
        }
        const reply = best(endings(nardi.withRoll(x.end, opp, [a, b])), (y) => value(y.end, opp));
        sum -= reply.v * (a === b ? 1 : 2);
      }
    }
    if (!done) break;
    checked.push({ ...x, sum });
  }
  return id((best(checked, (x) => x.sum) || list[0]).first);
}

module.exports = { think };
