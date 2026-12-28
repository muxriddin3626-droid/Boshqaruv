// Ko'rik o'yinlari (Moda bellashuvi, Makiyaj saloni) uchun umumiy: hamma bir xil mavzuga bezaydi,
// keyin kimniki ekanini bilmay ovoz beradi, so'ng natija ko'rinadi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const VOTE = 50;

// themes - nechta mavzu bor, SIZES - bezak satridagi har raqam nechtagacha, fit(mavzu, bezak) - 0-100,
// guess(mavzu) - robot bezagi, about(mavzu) - ekranga chiqadigan { title, badge, ... }.
module.exports = ({ salt, themes, ROUNDS, LIMIT, SIZES, fit, guess, about, wait }) => {
  const parse = (look) => look.split('.').map(Number);
  const valid = (look) => new RegExp(`^\\d(\\.\\d){${SIZES.length - 1}}$`).test(look) && parse(look).every((x, k) => x < SIZES[k]);
  const start = (id, n) => turn({ id, n, themes: shuffle(`${id}:${salt}`, Array.from({ length: themes }, (_, i) => i)).slice(0, ROUNDS), q: 0, score: Array(n).fill(0), hearts: Array(n).fill(0), step: 0, over: null });
  const turn = (s) => Object.assign(s, { phase: 'dress', looks: {}, votes: {}, stage: null, fits: null, got: null, gain: Array(s.n).fill(0) });
  const waiting = (s) => (s.over || s.phase === 'show' ? [] : s.score.map((_, i) => i).filter((i) => !(i in (s.phase === 'dress' ? s.looks : s.votes)) && !s.gone?.includes(i)));
  const legal = (s, i) => (s.phase === 'vote' && waiting(s).includes(i) ? s.stage.map((who, k) => (who === i ? null : String(k))).filter(Boolean) : []);
  const ok = (s, i, id) => waiting(s).includes(i) && (s.phase === 'dress' ? valid(id) : id === '-' || legal(s, i).includes(id));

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
    if (s.phase === 'dress') {
      s.looks[i] = id;
      settle(s);
      return;
    }
    s.votes[i] = id === '-' ? null : s.stage[Number(id)];
    settle(s);
  }
  const out = (s) => s.phase !== 'show' && settle(s);

  // Hamma ulgurdi: ovoz berish yoki natija.
  function settle(s) {
    if (waiting(s).length) return;
    if (s.phase === 'dress') {
      s.stage = shuffle(`${s.id}:${s.q}:sahna`, s.score.map((_, k) => k).filter((k) => k in s.looks));
      s.phase = 'vote';
      s.step++;
      return;
    }
    s.fits = s.score.map((_, k) => (k in s.looks ? fit(s.themes[s.q], s.looks[k]) : 0));
    s.got = s.score.map((_, k) => Object.values(s.votes).filter((v) => v === k).length);
    s.gain = s.fits.map((x, k) => x + s.got[k] * VOTE);
    s.score = s.score.map((x, k) => x + s.gain[k]);
    s.hearts = s.hearts.map((x, k) => x + s.got[k]);
    s.phase = 'show';
    s.step++;
  }

  const any = (list) => list[Math.floor(Math.random() * list.length)];
  function policy(s, i, easy) {
    if (s.phase === 'dress') {
      const look = parse(guess(s.themes[s.q]));
      return look.map((x, k) => (easy && Math.random() < 0.6 ? Math.floor(Math.random() * SIZES[k]) : x)).join('.');
    }
    const list = legal(s, i);
    const best = [...list].sort((a, b) => fit(s.themes[s.q], s.looks[s.stage[b]]) - fit(s.themes[s.q], s.looks[s.stage[a]]))[0];
    return Math.random() < 0.6 ? best : any(list);
  }

  return {
    ms: LIMIT.dress, SIZES, fit, valid, start, out, step: (s) => s.step, waiting, legal, ok, apply, policy, result, order,
    limit: (s) => LIMIT[s.phase],
    late: (s, i) => (s.phase === 'vote' ? '-' : policy(s, i)),
    delay: (s) => (s.phase === 'dress' ? wait + Math.random() * wait * 1.5 : 3000 + Math.random() * 6000),
    // Ovoz berilayotganda qaysi rasm kimniki ekani aytilmaydi.
    seat: (s, i, done) => ({
      score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, hearts: s.hearts[i], place: place(s, i, done),
      ready: s.phase !== 'show' && !waiting(s).includes(i),
    }),
    view: (s, me) => ({
      phase: s.phase, q: s.q, total: ROUNDS, theme: s.themes[s.q], ...about(s.themes[s.q]), step: s.step, look: s.looks[me] ?? null,
      show: s.phase === 'dress' ? null : s.stage.map((who) => ({ look: s.looks[who], own: who === me, ...(s.phase === 'show' && { who, fit: s.fits[who], votes: s.got[who] }) })),
      vote: s.votes[me] === undefined || s.votes[me] === null ? null : s.stage.indexOf(s.votes[me]), ...ending(s, me),
    }),
    say: (s, i) => `${final(s, i)}\nYigʻgan ovozlaringiz: ${s.hearts[i]}`,
    mark: (s, i) => ` - ${s.score[i]} ochko`,
  };
};
