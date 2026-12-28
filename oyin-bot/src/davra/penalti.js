// Penalti: biri burchak tanlab tepadi, ikkinchisi darvozabon. Tanlovlar bir vaqtda, sherigiga ko'rsatilmaydi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const LIMIT = { pick: 14000, show: 3800 };
const EACH = 5;
const MOST = 20; // cho'zilsa ham shuncha zarbadan keyin durang
// Joylar: 0 1 2 - tepada, 3 4 5 - pastda.
const start = (id, n) => ({ id, n, k: 0, phase: 'pick', picks: {}, shot: null, log: [[], []], score: [0, 0], step: 0, over: null });
const kicker = (s) => s.k % 2;
const waiting = (s) => (s.over || s.phase === 'show' ? [] : [0, 1].filter((i) => !(i in s.picks)));
const legal = (s, i) => (waiting(s).includes(i) ? ['0', '1', '2', '3', '4', '5'] : []);
const luck = (s, name, n) => shuffle(`${s.id}:${s.k}:${name}`, Array.from({ length: n }, (_, x) => x))[0];

function decided(s) {
  const kicks = s.log.map((x) => x.length);
  if (Math.min(...kicks) >= EACH) return kicks[0] === kicks[1] && (s.score[0] !== s.score[1] || s.k >= MOST);
  const most = [0, 1].map((i) => s.score[i] + Math.max(0, EACH - kicks[i]));
  return s.score[0] > most[1] || s.score[1] > most[0];
}
function apply(s, i, id) {
  if (s.phase === 'show') {
    s.step++;
    if (decided(s)) s.over = {};
    else Object.assign(s, { phase: 'pick', picks: {}, shot: null });
    return;
  }
  s.picks[i] = Number(id);
  if (waiting(s).length) return;
  const who = kicker(s);
  const [to, dive] = [s.picks[who], s.picks[1 - who]];
  // Tepaga tepish xavfliroq (oshib ketishi mumkin), lekin darvozabon pastga sakrasa yetolmaydi.
  const how = to < 3 && luck(s, 'balandlik', 8) === 0 ? 'miss' : to === dive || (to % 3 === dive % 3 && dive < 3 && luck(s, 'qoʻl', 2)) ? 'save' : 'goal';
  if (how === 'goal') s.score[who]++;
  s.log[who].push(how);
  s.shot = { who, to, dive, how };
  s.k++;
  s.phase = 'show';
  s.step++;
}

// Kuchsiz robot darvozada koʻpincha pastga sakraydi: tepaga tepilgan toʻpga yetolmaydi.
function policy(s, i, easy) {
  const low = easy && s.phase === 'pick' && i !== kicker(s) && Math.random() < 0.7;
  return String((low ? 3 : 0) + Math.floor(Math.random() * (low ? 3 : 6)));
}

module.exports = {
  name: 'Penalti', icon: '⚽️', sizes: [2], ms: LIMIT.pick, decided,
  about: 'Navbat bilan tepasiz va darvozada turasiz. Joyni tanlang. 5 tadan zarba, kim koʻp gol ursa yutadi.',
  start, step: (s) => s.step, waiting, legal, ok: (s, i, id) => legal(s, i).includes(id), apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  delay: () => 1500 + Math.random() * 2500,
  seat: (s, i, done) => ({ score: s.score[i], log: s.log[i], ready: s.phase === 'pick' && i in s.picks, place: place(s, i, done) }),
  view: (s, me) => ({
    phase: s.phase, kicker: s.shot ? s.shot.who : kicker(s), k: s.k, each: EACH, shot: s.shot, pick: s.phase === 'pick' ? s.picks[me] ?? null : null, step: s.step, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nHisob: ${s.score[i]} : ${s.score[1 - i]}`,
  mark: (s, i) => ` - ${s.score[i]} gol`,
};
