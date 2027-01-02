// Haqiqat yoki jasorat: navbatdagi odam savolga javob beradi yoki vaziyatni 3 emoji bilan ko'rsatadi, qolganlar topadi.
const { shuffle } = require('../dice');
const { HAQIQAT, JASORAT } = require('./kartalar');

const LIMIT = { pick: 15000, act: 30000, guess: 25000, show: 7000 };

function start(id, n) {
  const total = n === 2 ? 6 : n === 3 ? 6 : 8;
  return turn({ id, n, total, q: 0, truths: shuffle(`${id}:h`, HAQIQAT.map((_, i) => i)), dares: shuffle(`${id}:j`, JASORAT.map((_, i) => i)), score: Array(n).fill(0), right: Array(n).fill(0), step: 0, over: null });
}
const turn = (s) => Object.assign(s, { phase: 'pick', actor: s.q % s.n, what: null, text: null, options: null, pool: null, secret: null, emoji: null, guess: {}, gain: Array(s.n).fill(0) });
const others = (s) => s.score.map((_, i) => i).filter((i) => i !== s.actor);
const waiting = (s) => (s.over || s.phase === 'show' ? [] : s.phase === 'guess' ? others(s).filter((i) => !(i in s.guess)) : [s.actor]);

function legal(s, i) {
  if (!waiting(s).includes(i)) return [];
  if (s.phase === 'pick') return ['h', 'j'];
  return s.phase === 'act' && s.what === 'j' ? [] : ['0', '1', '2', '3'];
}
function ok(s, i, id) {
  if (!waiting(s).includes(i)) return false;
  if (s.phase === 'act' && s.what === 'j') {
    const list = String(id).split('.');
    return /^\d+\.\d+\.\d+$/.test(id) && new Set(list).size === 3 && list.every((x) => s.pool[x]);
  }
  return legal(s, i).includes(id) || (s.phase === 'guess' && id === '-');
}
const next = (s, phase) => Object.assign(s, { phase, step: s.step + 1 });

// Navbati kelgan odam chiqib ketgan boʻlsa, uning navbati oʻtkazib yuboriladi.
function forward(s) {
  s.step++;
  let q = s.q + 1;
  while (q < s.total && s.gone?.includes(q % s.n)) q++;
  if (q >= s.total) s.over = {};
  else {
    s.q = q;
    turn(s);
  }
}
const out = (s, i) => {
  if (i === s.actor && s.phase !== 'show' && s.phase !== 'guess') forward(s);
};

function apply(s, i, id) {
  if (s.phase === 'show') {
    forward(s);
  } else if (s.phase === 'pick') {
    s.what = id;
    if (id === 'h') [s.text, ...s.options] = HAQIQAT[s.truths[s.q]];
    else {
      const set = shuffle(`${s.id}:${s.q}`, JASORAT[s.dares[s.q]]);
      s.options = set.map(([text]) => text);
      s.secret = shuffle(`${s.id}:${s.q}:sir`, [0, 1, 2, 3])[0];
      s.key = set[s.secret][1];
      s.pool = shuffle(`${s.id}:${s.q}:emoji`, set.flatMap(([, e]) => e));
    }
    next(s, 'act');
  } else if (s.phase === 'act') {
    if (s.what === 'h') s.secret = Number(id);
    else s.emoji = id.split('.').map((k) => s.pool[k]);
    next(s, 'guess');
  } else {
    s.guess[i] = id === '-' ? null : Number(id);
    if (waiting(s).length) return;
    for (const j of others(s)) {
      if (s.guess[j] !== s.secret) continue;
      s.gain[j] = 100;
      s.right[j]++;
      s.gain[s.actor] += 50;
    }
    s.score = s.score.map((x, j) => x + s.gain[j]);
    next(s, 'show');
  }
}

function policy(s) {
  const any = (n) => Math.floor(Math.random() * n);
  if (s.phase === 'pick') return Math.random() < 0.5 ? 'h' : 'j';
  if (s.phase === 'act' && s.what === 'j') return shuffle(`${Math.random()}`, s.key.map((e) => s.pool.indexOf(e))).join('.');
  if (s.phase === 'act') return String(any(4));
  return String(Math.random() < (s.what === 'j' ? 0.55 : 0.2) ? s.secret : any(4));
}

const order = (s) => s.score.map((_, i) => i).sort((a, b) => s.score[b] - s.score[a]);
function result(s) {
  const [max, min] = [Math.max(...s.score), Math.min(...s.score)];
  return s.score.map((x) => (max === min ? 'safe' : x === max ? 'first' : x === min ? 'loser' : 'safe'));
}

module.exports = {
  name: 'Haqiqat yoki jasorat', icon: '💞', sizes: [2, 3, 4], ms: LIMIT.act,
  about: 'Navbat bilan: savolga rostini ayting yoki vaziyatni 3 ta emoji bilan koʻrsating. Qolganlar topadi.',
  start, out, step: (s) => s.step, waiting, legal, ok, apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  late: (s, i) => (s.phase === 'guess' ? '-' : policy(s, i)),
  delay: () => 3000 + Math.random() * 6000,
  seat: (s, i, done) => ({ score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, answered: i in s.guess, guess: s.phase === 'show' ? s.guess[i] ?? null : null, right: s.right[i], place: done ? order(s).indexOf(i) + 1 : 0 }),
  view: (s, me) => ({
    phase: s.phase, q: s.q, total: s.total, actor: s.actor, what: s.what, text: s.text, step: s.step,
    // Vaziyatlar ro'yxati topuvchilarga faqat emojilar bilan birga ochiladi.
    options: s.what === 'j' && s.phase === 'act' && me !== s.actor ? null : s.options,
    pool: s.phase === 'act' && me === s.actor ? s.pool : null, emoji: s.emoji, guess: s.guess[me] ?? null,
    secret: s.phase === 'show' || me === s.actor ? s.secret : null, best: s.over ? order(s)[0] : null, how: s.over ? result(s)[me] : null,
  }),
  say: (s, i) => ({ first: '🏆 Siz yutdingiz!', loser: '😔 Bu safar boʻlmadi', safe: result(s).includes('first') ? '👍 Yaxshi oʻyin!' : '🤝 Durang' })[result(s)[i]] + `\nTopganlaringiz: ${s.right[i]}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
