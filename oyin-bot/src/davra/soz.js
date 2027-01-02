// So'z topish: 5 harfli yashirin so'z, 6 urinish. Hammaga bir xil so'z, kim tez topsa ko'p ochko.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');
const { TOPICS, code } = require('./besh');

const LIMIT = { guess: 180000, show: 7000 };
const ROUNDS = 3;
const TRIES = 6;
const FAST = 30;
const LETTERS = 'abdefghijklmnopqrstuvxyzOGSC'; // O - oʻ, G - gʻ, S - sh, C - ch: har biri bitta harf
const WORDS = TOPICS.flatMap(([, list], topic) => list.map((w) => [code(w), topic]));

// 2 - harf joyida, 1 - bor, lekin boshqa joyda, 0 - yo'q.
function check(word, guess) {
  const marks = Array(5).fill(0);
  const rest = [...word];
  for (let k = 0; k < 5; k++) if (guess[k] === word[k]) [marks[k], rest[k]] = [2, null];
  for (let k = 0; k < 5; k++) {
    if (marks[k]) continue;
    const at = rest.indexOf(guess[k]);
    if (at >= 0) [marks[k], rest[at]] = [1, null];
  }
  return marks.join('');
}

function start(id, n) {
  const words = [];
  for (const [word, topic] of shuffle(`${id}:soz`, WORDS)) if (words.length < ROUNDS && !words.some((x) => x.topic === topic)) words.push({ word, topic });
  return turn({ id, n, words, q: 0, score: Array(n).fill(0), solved: Array(n).fill(0), step: 0, over: null });
}
const turn = (s) => Object.assign(s, { phase: 'guess', rows: s.score.map(() => []), done: Array(s.n).fill(false), gain: Array(s.n).fill(0) });
const waiting = (s) => (s.over || s.phase !== 'guess' ? [] : s.score.map((_, i) => i).filter((i) => !s.done[i]));
const good = (w) => w.length === 5 && [...w].every((c) => LETTERS.includes(c));
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || good(id.split('@')[0]));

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
  const [guess, ms] = id.split('@');
  if (guess === '-') s.done[i] = true;
  else {
    const { word } = s.words[s.q];
    s.rows[i].push(guess);
    if (guess === word) {
      s.gain[i] = 120 - 20 * (s.rows[i].length - 1) + Math.round(FAST * Math.max(0, 1 - (Number(ms) || 0) / LIMIT.guess));
      s.score[i] += s.gain[i];
      s.solved[i]++;
    }
    s.done[i] = guess === word || s.rows[i].length === TRIES;
  }
  if (!waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}

function policy(s, i, easy) {
  const { word, topic } = s.words[s.q];
  const rows = s.rows[i];
  const fits = ([w]) => rows.every((g) => check(w, g) === check(word, g));
  // Birinchi ikki urinishda mavzuga qaramaydi, keyin ro'yxatdan mosini qidiradi.
  const list = WORDS.filter((x) => (rows.length < 2 || x[1] === topic) && !rows.includes(x[0]) && fits(x));
  const loose = WORDS.filter((x) => !rows.includes(x[0]));
  const from = list.length && Math.random() < (easy ? 0.08 : 0.55) ? list : loose;
  return from[Math.floor(Math.random() * from.length)][0];
}

module.exports = {
  name: 'Soʻz topish', icon: '🔤', sizes: [2, 3, 4], usual: 2, ms: LIMIT.guess, WORDS, LETTERS, check,
  about: '5 harfli yashirin soʻzni 6 urinishda toping. Ranglar yoʻl koʻrsatadi, hammaga bir xil soʻz.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  clean: (s, id) => id.split('@')[0],
  limit: (s) => LIMIT[s.phase],
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  delay: () => 11000 + Math.random() * 14000,
  // Boshqalarning faqat ranglari ko'rinadi, harflari emas.
  seat: (s, i, done) => ({
    score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, marks: s.rows[i].map((g) => check(s.words[s.q].word, g)), done: s.done[i],
    right: s.solved[i], place: place(s, i, done),
  }),
  view: (s, me) => {
    const { word, topic } = s.words[s.q];
    return {
      phase: s.phase, q: s.q, total: ROUNDS, tries: TRIES, topic: TOPICS[topic][0], rows: s.rows[me].map((g) => [g, check(word, g)]), step: s.step,
      word: s.phase === 'show' ? word : null, ...ending(s, me),
    };
  },
  say: (s, i) => `${final(s, i)}\nTopgan soʻzlaringiz: ${s.solved[i]} / ${ROUNDS}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
