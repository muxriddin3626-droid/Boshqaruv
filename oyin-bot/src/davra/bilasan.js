// Meni bilasanmi?: ikkalasi o'zi haqida javob beradi va sherigining javobini topadi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');
const { QUESTIONS } = require('./tanlovlar');

const LIMIT = { pick: 35000, show: 6500 };
const ROUNDS = 8;

const start = (id, n) => turn({ id, n, list: shuffle(`${id}:savol`, QUESTIONS.map((_, k) => k)).slice(0, ROUNDS), q: 0, score: Array(n).fill(0), same: 0, both: 0, step: 0, over: null });
const turn = (s) => Object.assign(s, { phase: 'pick', picks: {}, gain: Array(s.n).fill(0) });
const waiting = (s) => (s.over || s.phase === 'show' ? [] : [0, 1].filter((i) => !(i in s.picks)));
// Yurish: "o'zimniki-sherigimniki", masalan "2-0".
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || /^[0-3]-[0-3]$/.test(id));

function apply(s, i, id) {
  if (s.phase === 'show') {
    s.step++;
    if (s.q + 1 >= ROUNDS) s.over = {};
    else {
      s.q++;
      turn(s);
    }
    return;
  }
  s.picks[i] = id === '-' ? null : id.split('-').map(Number);
  if (waiting(s).length) return;
  const [a, b] = [s.picks[0], s.picks[1]];
  if (a && b) {
    s.gain = [a[1] === b[0] ? 1 : 0, b[1] === a[0] ? 1 : 0];
    s.score = s.score.map((x, k) => x + s.gain[k]);
    s.both++;
    if (a[0] === b[0]) s.same++;
  }
  s.phase = 'show';
  s.step++;
}
const match = (s) => (s.both ? Math.round((100 * s.same) / s.both) : null);
const any = () => Math.floor(Math.random() * 4);
const policy = () => {
  const own = any();
  return `${own}-${Math.random() < 0.35 ? own : any()}`;
};

module.exports = {
  name: 'Meni bilasanmi?', icon: '💞', sizes: [2], ms: LIMIT.pick, ROUNDS, match,
  about: 'Oʻzingiz haqingizda javob bering va sherigingiz nimani tanlashini toping. Oxirida moslik foizi chiqadi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  late: () => '-',
  delay: () => 5000 + Math.random() * 7000,
  seat: (s, i, done) => ({ score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, ready: s.phase === 'pick' && i in s.picks, place: place(s, i, done) }),
  view: (s, me) => {
    const [text, ...options] = QUESTIONS[s.list[s.q]];
    return {
      phase: s.phase, q: s.q, total: ROUNDS, text, options, step: s.step, mineIs: s.picks[me] ?? null,
      // Sherigining javobi ikkalasi tanlab bo'lgandan keyin yuboriladi.
      theirs: s.phase === 'show' ? s.picks[1 - me] : null, same: s.same, match: s.over ? match(s) : null, ...ending(s, me),
    };
  },
  say: (s, i) => `${final(s, i)}\nTopgan javoblaringiz: ${s.score[i]} / ${ROUNDS}${match(s) === null ? '' : `\n💞 Moslik: ${match(s)}%`}`,
  mark: (s, i) => ` - ${s.score[i]} ta topdi`,
};
