// Penalti: biri burchak tanlab tepadi, ikkinchisi darvozabon. Tanlovlar bir vaqtda, sherigiga ko'rsatilmaydi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const LIMIT = { pick: 14000, show: 4400 };
const EACH = 5;
const MOST = 20; // cho'zilsa ham shuncha zarbadan keyin durang
// Joylar: 0 1 2 - tepada, 3 4 5 - pastda. Darvozabon shulardan birini tanlaydi.
// Tepuvchi toʻpni surib tepadi: "t<yon>,<baland>,<burilish>,<kuch>". Yon va baland foizda: 100 - ustun va toʻsin.
const SHOT = /^t(-?\d{1,3}),(\d{1,3}),(-?\d{1,3}),(\d{1,3})$/;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function aim(id) {
  const m = SHOT.exec(id);
  if (!m) return { x: ((id % 3) - 1) * 70, y: id < 3 ? 88 : 20, curve: 0, power: 60 }; // tekis koʻrinishda joy tanlanadi
  const [x, y, curve, power] = m.slice(1).map(Number);
  return { x: clamp(x, -140, 140), y: clamp(y, 0, 150), curve: clamp(curve, -100, 100), power: clamp(power, 0, 100) };
}
// Kuchli tepilgan toʻp moʻljaldan koʻproq ogʻadi, lekin uni ushlash qiyin.
function fly(s, id) {
  const shot = aim(id);
  const off = (name, most) => ((luck(s, name, 41) - 20) / 20) * most;
  shot.x = Math.round(shot.x + off('yon', 3 + shot.power * 0.08));
  shot.y = Math.max(3, Math.round(shot.y + off('balandlik', 3 + shot.power * 0.11)));
  shot.post = (Math.abs(shot.x) >= 98 && Math.abs(shot.x) <= 101 && shot.y <= 102) || (shot.y >= 97 && shot.y <= 102 && Math.abs(shot.x) <= 101);
  return shot;
}
// Darvozabon qoʻli yetadigan joy: yon tomonga sakrasa choʻzilib, oʻrtada tursa oyogʻi bilan ham qaytaradi.
function reaches({ x, y, power }, dive) {
  const side = (dive % 3) - 1;
  const [a, b] = [(x - side * 68) / 34, (y - (dive < 3 ? 72 : 22)) / 47];
  return Math.hypot(a, b) < 1.12 - power * 0.0032;
}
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
  s.picks[i] = SHOT.test(id) ? id : Number(id);
  if (waiting(s).length) return;
  const who = kicker(s);
  const dive = s.picks[1 - who];
  const shot = fly(s, s.picks[who]);
  const how = shot.post || Math.abs(shot.x) > 97 || shot.y > 97 ? 'miss' : reaches(shot, dive) ? 'save' : 'goal';
  if (how === 'goal') s.score[who]++;
  s.log[who].push(how);
  const to = clamp(Math.round(shot.x / 68), -1, 1) + 1 + (shot.y > 50 ? 0 : 3);
  s.shot = { who, to, dive, how, ...shot };
  s.k++;
  s.phase = 'show';
  s.step++;
}

// Kuchsiz robot darvozada koʻpincha pastga sakraydi: tepaga tepilgan toʻpga yetolmaydi.
function policy(s, i, easy) {
  const any = (a, b) => Math.round(a + Math.random() * (b - a));
  if (i === kicker(s)) {
    // Kuchsiz robot sekin, pastroqqa tepadi va baʼzan oshirib yuboradi.
    if (easy) return `t${any(-78, 78)},${Math.random() < 0.14 ? any(108, 135) : any(8, 62)},${any(-40, 40)},${any(15, 50)}`;
    return `t${any(-88, 88)},${any(6, 88)},${any(-70, 70)},${any(30, 85)}`;
  }
  const low = easy && Math.random() < 0.7;
  return String((low ? 3 : 0) + Math.floor(Math.random() * (low ? 3 : 6)));
}

module.exports = {
  name: 'Penalti', icon: '⚽️', sizes: [2], ms: LIMIT.pick, decided,
  about: 'Toʻpni surib tepasiz, keyin darvozada turasiz. 5 tadan zarba, kim koʻp gol ursa yutadi.',
  start, step: (s) => s.step, waiting, legal, ok: (s, i, id) => legal(s, i).includes(id) || (waiting(s).includes(i) && i === kicker(s) && SHOT.test(id)), apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  delay: () => 1500 + Math.random() * 2500,
  seat: (s, i, done) => ({ score: s.score[i], log: s.log[i], ready: s.phase === 'pick' && i in s.picks, place: place(s, i, done) }),
  view: (s, me) => ({
    phase: s.phase, kicker: s.shot ? s.shot.who : kicker(s), k: s.k, each: EACH, shot: s.shot, pick: s.phase === 'pick' ? s.picks[me] ?? null : null, step: s.step, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nHisob: ${s.score[i]} : ${s.score[1 - i]}`,
  mark: (s, i) => ` - ${s.score[i]} gol`,
};
