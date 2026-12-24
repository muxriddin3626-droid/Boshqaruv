// Durak: 36 karta, 2 kishi, tashlab beriladigan (podkidnoy).
// Karta: daraja + tur, masalan 'Th' - 10 ♥. Turlar: s ♠, h ♥, d ♦, c ♣.
const RANKS = '6789TJQKA';
const SUITS = 'shdc';
const ALL = [...SUITS].flatMap((s) => [...RANKS].map((r) => r + s));
const HAND = 6;
const MAX_PLIES = 500;

const other = (c) => (c === 'w' ? 'b' : 'w');
const rank = (card) => RANKS.indexOf(card[0]);
const beats = (card, target, trump) => (card[1] === target[1] ? rank(card) > rank(target) : card[1] === trump);
const without = (hand, card) => hand.filter((x) => x !== card);

function start(deck) {
  const s = {
    hands: { w: deck.slice(0, HAND), b: deck.slice(HAND, HAND * 2) },
    deck: deck.slice(HAND * 2), // oxirgisi - ochiq turgan kozir
    trump: deck.at(-1)[1], trumpCard: deck.at(-1),
    table: [], out: [], known: { w: [], b: [] }, // known - ochiq olingan, hamma biladigan kartalar
    taking: false, plies: 0, prev: null, over: null,
  };
  // Eng kichik koziri bor boshlaydi.
  const low = (c) => Math.min(99, ...s.hands[c].filter((x) => x[1] === s.trump).map(rank));
  round(s, low('b') < low('w') ? 'b' : 'w');
  return s;
}

function round(s, attacker) {
  Object.assign(s, { attacker, turn: attacker, table: [], taking: false, limit: Math.min(HAND, s.hands[other(attacker)].length) });
}

const addable = (s) => {
  if (s.table.length >= s.limit) return [];
  const ranks = new Set(s.table.flatMap((p) => [p.a[0], p.b?.[0]]));
  return s.hands[s.attacker].filter((x) => ranks.has(x[0]));
};

function legal(s) {
  if (s.over) return [];
  if (s.turn !== s.attacker) {
    const target = s.table.at(-1).a;
    return [...s.hands[s.turn].filter((x) => beats(x, target, s.trump)), 'oldi'];
  }
  return s.table.length ? [...addable(s), 'bito'] : s.hands[s.turn].slice();
}

function endRound(s) {
  const defender = other(s.attacker);
  const cards = s.table.flatMap((p) => [p.a, p.b]).filter(Boolean);
  s.prev = { how: s.taking ? 'oldi' : 'bito', by: defender, table: s.table };
  if (s.taking) {
    s.hands[defender] = [...s.hands[defender], ...cards];
    s.known[defender] = [...s.known[defender], ...cards];
  } else {
    s.out = [...s.out, ...cards];
  }
  for (const c of [s.attacker, defender]) {
    const need = Math.max(0, HAND - s.hands[c].length);
    s.hands[c] = [...s.hands[c], ...s.deck.slice(0, need)];
    s.deck = s.deck.slice(need);
  }
  const empty = ['w', 'b'].filter((c) => !s.hands[c].length);
  if (empty.length) s.over = { winner: empty.length === 2 ? null : empty[0], reason: empty.length === 2 ? 'durang' : 'durak' };
  round(s, s.taking ? s.attacker : defender);
}

// Holatni o'zgartiradi. Yurish oldindan legal() bilan tekshirilgan bo'lishi kerak.
function apply(s, id) {
  s.plies++;
  if (!s.table.length) s.prev = null;
  if (id === 'bito') endRound(s);
  else if (id === 'oldi') {
    s.taking = true;
    s.turn = s.attacker;
    if (!addable(s).length) endRound(s);
  } else {
    const c = s.turn;
    s.hands[c] = without(s.hands[c], id);
    s.known[c] = without(s.known[c], id);
    if (c === s.attacker) {
      s.table = [...s.table, { a: id, b: null }];
      if (!s.taking) s.turn = other(c);
      else if (!addable(s).length) endRound(s);
    } else {
      s.table = [...s.table.slice(0, -1), { a: s.table.at(-1).a, b: id }];
      s.turn = s.attacker;
      // Tashlaydigan karta qolmasa, bito o'zi bo'ladi.
      if (!addable(s).length) endRound(s);
    }
  }
  if (!s.over && s.plies >= MAX_PLIES) s.over = { winner: null, reason: 'durang' };
}

const clone = (s) => ({ ...s, hands: { ...s.hands }, known: { ...s.known } });

// Navbatdagi o'yinchi biladigan narsalar - robot faqat shuni ko'radi.
function known(s) {
  const { hands, deck, ...open } = s;
  const rival = other(s.turn);
  return { ...open, known: s.known[rival], hand: hands[s.turn], rivalCount: hands[rival].length, deckCount: deck.length };
}

// Ko'rinmagan kartalarni tasodifiy taqsimlab, to'liq holat yasaydi.
function sample(k, mix) {
  const rival = other(k.turn);
  const seen = new Set([...k.hand, ...k.known, ...k.out, ...k.table.flatMap((p) => [p.a, p.b]), k.deckCount ? k.trumpCard : null]);
  const rest = mix(ALL.filter((x) => !seen.has(x)));
  const n = k.rivalCount - k.known.length;
  const { hand, rivalCount, deckCount, ...open } = k;
  return {
    ...open,
    hands: { [k.turn]: hand, [rival]: [...k.known, ...rest.slice(0, n)] },
    known: { [k.turn]: [], [rival]: k.known },
    deck: deckCount ? [...rest.slice(n), k.trumpCard] : [],
  };
}

// Oddiy, lekin aqlli o'yinchi: arzon kartadan boshlaydi, kozirni asraydi.
function policy(s) {
  const cost = (x) => rank(x) + (x[1] === s.trump ? 10 : 0);
  const cards = legal(s).filter((x) => x.length === 2).sort((x, y) => cost(x) - cost(y));
  const [best] = cards;
  if (s.turn !== s.attacker) return best && !(cost(best) >= 16 && s.deck.length > 4 && s.table.length === 1) ? best : 'oldi';
  if (!s.table.length) return best;
  return best && cost(best) < (s.taking ? 5 : s.deck.length ? 8 : 99) ? best : 'bito';
}

module.exports = { ALL, RANKS, SUITS, HAND, beats, start, legal, apply, clone, known, sample, policy, rank };
