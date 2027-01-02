// 3-4 kishilik durak: qoidasi src/ring.js da.
const ring = require('../ring');
const { ALL } = require('../durak');
const { shuffle } = require('../dice');

module.exports = {
  blunder: true,
  name: 'Durak', icon: '🃏', sizes: [3, 4], ms: 40000,
  about: 'Kartani yoping yoki oling. Oxirida qoʻlida karta qolgan odam - durak.',
  start: (id, n) => ring.start(shuffle(id, ALL), n),
  out: ring.out,
  step: (s) => s.plies,
  waiting: (s) => [s.turn],
  legal: (s, i) => (i === s.turn ? ring.legal(s) : []),
  apply: (s, i, id) => ring.apply(s, id),
  policy: (s) => ring.policy(s),
  seat: (s, i, done) => ({ count: s.hands[i].length, place: s.places.indexOf(i) + 1, hand: done ? s.hands[i] : null }),
  view: (s, me) => ({
    hand: s.hands[me], turn: s.turn, attacker: s.attacker, defender: s.defender, table: s.table, taking: s.taking, prev: s.prev,
    trump: s.trump, trumpCard: s.trumpCard, deck: s.deck.length, out: s.out, loser: s.over?.loser ?? null,
  }),
  result: (s) => s.hands.map((_, i) => (i === s.over.loser || s.gone?.includes(i) ? 'loser' : s.places[0] === i ? 'first' : 'safe')),
  order: (s) => [...new Set([...s.places, ...(s.over.loser === null ? [] : [s.over.loser]), ...(s.gone || [])])],
  say: (s, i, name) => (i === s.over.loser ? '😅 Bu safar siz durak boʻldingiz' : s.over.loser === null ? '🤝 Durang' : '🏆 Siz qutuldingiz!'),
  mark: (s, i) => (i === s.over.loser ? ' - durak! 🤡' : ''),
};
