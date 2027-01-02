// Kim aybdor?: 12 gumondor, bitta aybdor. Har kim o'zicha savol beradi va javobni faqat o'zi ko'radi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const LIMIT = { ask: 120000, show: 10000 };
const ROUNDS = 3;
const CASES = 10; // voqealar matni: public/p-aybdor.js
const SUSPECTS = 12;
const COST = { ask: 10, wrong: 30, least: 20 };
const FAST = 40;
// Belgilar: soch uzunligi, soch rangi, ko'zoynak, shlyapa, kiyim rangi, sharf.
const TRAITS = [2, 3, 2, 2, 3, 2];
// Savol: [belgi, qiymat]. Matni: public/p-aybdor.js, tartibi bir xil.
const QUESTIONS = [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [3, 1], [4, 0], [4, 1], [4, 2], [5, 1]];

const ALL = TRAITS.reduce((list, n) => list.flatMap((x) => Array.from({ length: n }, (_, v) => x + v)), ['']);
const answer = (face, q) => face[QUESTIONS[q][0]] === String(QUESTIONS[q][1]);

function start(id, n) {
  const cases = shuffle(`${id}:voqea`, Array.from({ length: CASES }, (_, x) => x)).slice(0, ROUNDS).map((story, k) => ({
    story, faces: shuffle(`${id}:${k}:yuz`, ALL).slice(0, SUSPECTS),
    names: shuffle(`${id}:${k}:ism`, Array.from({ length: SUSPECTS }, (_, x) => x)),
    guilty: shuffle(`${id}:${k}:aybdor`, Array.from({ length: SUSPECTS }, (_, x) => x))[0],
  }));
  return turn({ id, n, cases, q: 0, score: Array(n).fill(0), solved: Array(n).fill(0), step: 0, over: null });
}
const turn = (s) => Object.assign(s, { phase: 'ask', notes: s.score.map(() => ({ asked: [], wrong: [], done: false, found: false })), gain: Array(s.n).fill(0) });
const waiting = (s) => (s.over || s.phase !== 'ask' ? [] : s.score.map((_, i) => i).filter((i) => !s.notes[i].done));
function legal(s, i) {
  if (!waiting(s).includes(i)) return [];
  const { asked, wrong } = s.notes[i];
  return [
    ...QUESTIONS.map((_, q) => q).filter((q) => !asked.includes(q)).map((q) => `q${q}`),
    ...s.cases[s.q].faces.map((_, k) => k).filter((k) => !wrong.includes(k)).map((k) => `a${k}`),
  ];
}
const ok = (s, i, id) => (id === '-' ? waiting(s).includes(i) : legal(s, i).includes(id.split('@')[0]));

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
  const note = s.notes[i];
  const [move, ms] = id.split('@');
  const k = Number(move.slice(1));
  if (move === '-') note.done = true;
  else if (move[0] === 'q') note.asked.push(k);
  else if (k !== s.cases[s.q].guilty) note.wrong.push(k);
  else {
    note.done = note.found = true;
    s.gain[i] = Math.max(COST.least, 100 - COST.ask * note.asked.length - COST.wrong * note.wrong.length) + Math.round(FAST * Math.max(0, 1 - (Number(ms) || 0) / LIMIT.ask));
    s.score[i] += s.gain[i];
    s.solved[i]++;
  }
  if (!waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}

// Shu odam bilgan javoblarga mos gumondorlar.
function left(s, i) {
  const { faces, guilty } = s.cases[s.q];
  const { asked, wrong } = s.notes[i];
  return faces.map((_, k) => k).filter((k) => !wrong.includes(k) && asked.every((q) => answer(faces[k], q) === answer(faces[guilty], q)));
}
function policy(s, i, easy) {
  const list = left(s, i);
  const any = (x) => x[Math.floor(Math.random() * x.length)];
  if (easy && (list.length > 1 || Math.random() < 0.6)) {
    if (list.length <= 4 && Math.random() < 0.4) return `a${any(list)}`;
    const rest = QUESTIONS.map((_, q) => q).filter((q) => !s.notes[i].asked.includes(q));
    if (rest.length) return `q${any(rest)}`;
  }
  if (list.length === 1 || (list.length <= 3 && Math.random() < 0.4)) return `a${any(list)}`;
  const { faces } = s.cases[s.q];
  const split = (q) => Math.abs(list.length / 2 - list.filter((k) => answer(faces[k], q)).length);
  const free = QUESTIONS.map((_, q) => q).filter((q) => !s.notes[i].asked.includes(q));
  const useful = free.filter((q) => split(q) < list.length / 2).sort((a, b) => split(a) - split(b));
  return Math.random() < 0.35 ? `q${useful[0]}` : `q${any(useful)}`;
}

module.exports = {
  name: 'Kim aybdor?', icon: '🕵️', sizes: [2, 3, 4], usual: 2, ms: LIMIT.ask, QUESTIONS, TRAITS, ROUNDS, answer, left,
  about: '12 gumondor, bitta aybdor. Guvohlarga savol bering, ortiqchalarni oʻchiring va aybdorni birinchi boʻlib toping.',
  start, step: (s) => s.step, waiting, legal, ok, apply, policy, result, order,
  clean: (s, id) => id.split('@')[0],
  limit: (s) => LIMIT[s.phase],
  stamp: (s, id, ms) => (id[0] === 'a' ? `${id}@${Math.round(ms)}` : id),
  late: () => '-',
  delay: () => 7000 + Math.random() * 9000,
  seat: (s, i, done) => ({
    score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, asked: s.notes[i].asked.length, wrong: s.notes[i].wrong.length,
    found: s.notes[i].found, right: s.solved[i], place: place(s, i, done),
  }),
  view: (s, me) => {
    const { story, faces, names, guilty } = s.cases[s.q];
    const { asked, wrong, found } = s.notes[me];
    return {
      phase: s.phase, q: s.q, total: ROUNDS, story, faces, names, step: s.step, found, wrong,
      asked: asked.map((q) => [q, answer(faces[guilty], q)]), guilty: s.phase === 'show' ? guilty : null, ...ending(s, me),
    };
  },
  say: (s, i) => `${final(s, i)}\nOchgan ishlaringiz: ${s.solved[i]} / ${ROUNDS}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
