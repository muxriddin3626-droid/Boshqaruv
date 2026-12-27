// Boks: 1 ga 1, uch raund, ikki raund olgan yutadi. Jonli o'yin: bazaga yozilmaydi, restartdan keyin boshidan boshlanadi.
// Tugmalar: j - tez zarba, h - kuchli zarba, d - chap berish, b1/b0 - himoyani ko'tarish va tushirish.
// Tez zarba kuchlisini buzadi, himoya tez zarbani ushlaydi, kuchli zarba himoyani yoradi, chap berilgan raqib ochilib qoladi.
const { order, result, final, place, ending } = require('./hisob');

const TICK = 50;
const [READY, SHOW, ROUND] = [2600, 3200, 40000].map((ms) => ms / TICK);
const ROUNDS = 3;
const FULL = 100;
// hit - nechanchi qadamda tegadi, all - harakat qancha davom etadi, cost - kuch sarfi.
const ACT = {
  j: { hit: 6, all: 10, cost: 11, harm: 5, block: 1 },
  h: { hit: 13, all: 20, cost: 24, harm: 15, block: 6 },
  d: { all: 11, from: 1, to: 9, cost: 16 },
  open: { all: 14 }, // zarbasi havoga ketdi
  hurt: { all: 6 },
};
const LATE = 9; // kuchli zarba shu qadamga yetsa, tez zarba uni to'xtatolmaydi
const EARLY = 5; // harakat tugashiga shuncha qolganda bosilgan tugma navbatga olinadi

const man = () => ({ hp: FULL, st: FULL, act: '', t: 0, block: false, next: '', mind: { wait: 10, seen: '' } });
const start = (id, n) => round({ id, n, q: 0, score: [0, 0], harm: [0, 0], bots: [], step: 0, fx: [], count: 0, over: null });
function round(s) {
  const held = s.men?.map((m) => m.block) || [];
  return Object.assign(s, { phase: 'ready', wait: READY, t: 0, won: -1, men: [man(), man()].map((m, i) => ({ ...m, block: Boolean(held[i]) })) });
}
const note = (s, who, what, harm = 0) => {
  s.fx = [...s.fx.slice(-4), [++s.count, who, what, harm]];
};
function go(m, act) {
  if (m.st < ACT[act].cost) return;
  Object.assign(m, { act, t: 0, next: '', st: m.st - ACT[act].cost });
}
function press(m, id) {
  if (!m.act) go(m, id);
  else if (ACT[m.act].all - m.t <= EARLY) m.next = id;
}
function steer(s, i, id) {
  const m = s.men[i];
  if (id[0] === 'b') m.block = id === 'b1';
  else if (s.phase === 'run') press(m, id);
}

// Zarba tegadigan payt keldi: raqibning holatiga qarab natija.
function strike(s, i, was) {
  const [foe, a] = [s.men[1 - i], ACT[was[i].act]];
  const f = was[1 - i];
  if (f.act === 'd' && f.t >= ACT.d.from && f.t <= ACT.d.to) {
    note(s, i, 'miss');
    return () => Object.assign(s.men[i], { act: 'open', t: 0, next: '' });
  }
  const guard = f.block && !f.act && f.st > 0;
  const harm = guard ? a.block : Math.round(a.harm * (f.act === 'open' ? 1.6 : 1));
  note(s, i, guard ? 'block' : was[i].act === 'h' || f.act === 'open' ? 'hook' : 'jab', harm);
  s.harm[i] += harm;
  return () => {
    foe.hp = Math.max(0, foe.hp - harm);
    if (guard) {
      foe.st = Math.max(0, foe.st - (was[i].act === 'h' ? 26 : 5));
      // Himoyaga urgan ham charchaydi: bitta tugmani tinmay bosish foyda bermaydi.
      s.men[i].st = Math.max(0, s.men[i].st - 6);
    }
    else if (was[i].act === 'h' || (f.act === 'h' && f.t < LATE)) Object.assign(foe, { act: 'hurt', t: 0, next: '' });
  };
}

// Robot odamdek kechikib ko'radi va har safar to'g'ri javob bermaydi.
function think(s, i) {
  const [m, foe] = [s.men[i], s.men[1 - i]];
  const mind = m.mind;
  if (--mind.wait > 0) return;
  mind.wait = (3 + Math.floor(Math.random() * 10)) * (s.easy ? 2.5 : 1);
  m.block = false;
  if (m.act) return;
  const luck = Math.random();
  if (foe.act === 'open') press(m, luck < 0.55 ? 'h' : 'j');
  else if (foe.act === 'h' && foe.t < ACT.h.hit) {
    if (luck < 0.3) press(m, 'd');
    else if (luck < 0.5) press(m, 'j');
    else if (luck < 0.65) m.block = true;
  } else if (foe.act === 'j' && luck < 0.55) {
    m.block = true;
    mind.wait = 5;
  } else if (m.st > 35) {
    if (luck < 0.4) press(m, 'j');
    else if (luck < 0.7) press(m, 'h');
    else if (luck < 0.76) press(m, 'd');
    else if (luck < 0.86) m.block = true;
    if (luck > 0.7) mind.wait += 5;
  } else mind.wait += 8;
}

function finish(s) {
  const [a, b] = s.men.map((m) => m.hp);
  s.won = a === b ? -1 : a > b ? 0 : 1;
  if (s.won >= 0) s.score[s.won]++;
  Object.assign(s, { phase: 'show', wait: SHOW, ko: Math.min(a, b) === 0 });
}
function apply(s) {
  s.step++;
  if (s.phase !== 'run') {
    if (--s.wait > 0) return;
    if (s.phase === 'ready') s.phase = 'run';
    else if (Math.max(...s.score) >= 2 || s.q === ROUNDS - 1) s.over = {};
    else {
      s.q++;
      round(s);
    }
    return;
  }
  s.t++;
  for (const i of s.bots) think(s, i);
  for (const m of s.men) {
    if (m.act) {
      m.t++;
      if (m.t >= ACT[m.act].all) {
        const { next } = m;
        Object.assign(m, { act: '', t: 0, next: '' });
        if (next) go(m, next);
      }
    }
    if (!m.act || m.act === 'open') m.st = Math.min(FULL, m.st + (m.block ? 0.35 : 1.15));
  }
  // Ikkalasi bir paytda ursa, ikkalasiga ham tegadi.
  const was = s.men.map((m) => ({ ...m }));
  const after = [0, 1].filter((i) => was[i].act && was[i].t === ACT[was[i].act].hit).map((i) => strike(s, i, was));
  for (const fn of after) fn();
  if (s.t >= ROUND || s.men.some((m) => !m.hp)) finish(s);
}

module.exports = {
  name: 'Boks', icon: '🥊', sizes: [2], ms: TICK, live: true, ACT, steer, think,
  about: 'Uring, himoyalaning va chap bering. Zarbasi havoga ketgan raqib ochilib qoladi. Ikki raund olgan yutadi.',
  start, step: (s) => s.step, waiting: () => [], legal: () => [], ok: (s, i, id) => !s.over && /^([jhd]|b[01])$/.test(id), apply, policy: () => 'j', result, order, limit: () => TICK,
  seat: (s, i, done) => ({ score: s.score[i], place: place(s, i, done) }),
  view: (s, me) => ({
    phase: s.phase, wait: s.wait * TICK, clock: Math.max(0, (ROUND - s.t) * TICK), q: s.q, total: ROUNDS, won: s.won, ko: Boolean(s.ko), step: s.step, fx: s.fx,
    men: s.men.map((m) => [m.hp, Math.floor(m.st), m.act, m.t, m.block && !m.act ? 1 : 0]), ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nRaundlar: ${s.score[i]} : ${s.score[1 - i]}`,
  mark: (s, i) => ` - ${s.score[i]} raund`,
};
