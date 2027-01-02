// Mafiya: kechasi yashirin yurish, kunduzi muhokama va ovoz berish.
// Kechasi hamma bittani tanlaydi (tinch aholi - gumonini), shuning uchun kim nima qilayotgani bilinmaydi.
const { shuffle } = require('../dice');

const COUNT = { 5: 1, 6: 1, 7: 2, 8: 2, 9: 2, 10: 2 };
const LIMIT = { night: 30000, day: 60000, vote: 30000, show: 6000 };
const TALK = 4; // bir kunda ko'pi bilan shuncha ishora
const MAX_DAYS = 15;
const ROLES = { m: 'mafiya', d: 'doktor', k: 'komissar', t: 'tinch aholi' };

function start(id, n) {
  const m = COUNT[n];
  const roles = shuffle(`${id}:rol`, [...Array(m).fill('m'), 'd', 'k', ...Array(n - m - 2).fill('t')]);
  return { n, roles, alive: Array(n).fill(true), day: 0, phase: 'night', acts: {}, talk: [], healed: null, checks: {}, news: null, step: 0, after: null, over: null };
}
const living = (s) => s.alive.flatMap((x, i) => (x ? [i] : []));
const others = (s, i) => living(s).filter((j) => j !== i);
const waiting = (s) => (s.phase === 'show' || s.over ? [] : living(s).filter((i) => !(i in s.acts)));

function legal(s, i) {
  if (!waiting(s).includes(i)) return [];
  if (s.phase === 'night') {
    if (s.roles[i] === 'm') return others(s, i).filter((j) => s.roles[j] !== 'm').map(String);
    if (s.roles[i] === 'd') return living(s).filter((j) => j !== s.healed).map(String);
    return others(s, i).map(String);
  }
  if (s.phase === 'vote') return [...others(s, i).map(String), 'yoq'];
  const said = s.talk.filter((x) => x.by === i).length;
  return [...(said < TALK ? others(s, i).flatMap((j) => [`ayb${j}`, `ishon${j}`]) : []), 'tayyor'];
}

// Eng ko'p ovoz olgan; teng bo'lsa null.
function top(list) {
  const n = {};
  for (const x of list) n[x] = (n[x] || 0) + 1;
  const best = Object.entries(n).sort((a, b) => b[1] - a[1]);
  return best.length && best[0][1] !== best[1]?.[1] ? best[0][0] : null;
}

function phase(s, name, after = null) {
  if (name === 'day' || name === 'night') s.talk = [];
  if (name !== 'show') s.votes = null;
  Object.assign(s, { phase: name, after, acts: {}, step: s.step + 1 });
}

function winner(s) {
  const bad = living(s).filter((i) => s.roles[i] === 'm').length;
  if (!bad) return 't';
  return bad >= living(s).length - bad ? 'm' : s.day >= MAX_DAYS ? 't' : null;
}

function dawn(s) {
  const by = (r) => living(s).find((i) => s.roles[i] === r);
  const [d, k] = [by('d'), by('k')];
  if (k !== undefined) s.checks[s.acts[k]] = s.roles[s.acts[k]] === 'm';
  s.healed = d === undefined ? null : Number(s.acts[d]);
  // Birinchi kecha tanishuv: hech kim o'ynamasdan chiqib ketmasin.
  let dead = null;
  let saved = false;
  if (s.day > 0) {
    const picks = living(s).filter((i) => s.roles[i] === 'm').map((i) => s.acts[i]);
    const target = picks.length ? Number(top(picks) ?? picks[0]) : null;
    saved = target !== null && target === s.healed;
    if (!saved && s.alive[target]) dead = target;
  }
  s.day++;
  if (dead !== null) s.alive[dead] = false;
  s.news = { kind: 'dawn', dead, saved, first: s.day === 1 };
  phase(s, 'show', 'day');
}

function verdict(s) {
  const pick = top(Object.values(s.acts));
  const dead = pick === null || pick === 'yoq' ? null : Number(pick);
  if (dead !== null) s.alive[dead] = false;
  s.news = { kind: 'vote', dead };
  s.votes = { ...s.acts };
  phase(s, 'show', 'night');
}

function apply(s, i, id) {
  if (s.phase === 'show') {
    const side = winner(s);
    if (side) {
      s.over = { side };
      s.step++;
    } else phase(s, s.after);
    return;
  }
  const said = /^(ayb|ishon)(\d)$/.exec(id);
  if (said) {
    s.talk.push({ by: i, what: said[1], who: Number(said[2]) });
    return;
  }
  s.acts[i] = s.phase === 'day' || id === 'yoq' ? id : Number(id);
  settle(s);
}
function out(s, i) {
  s.alive[i] = false;
  delete s.acts[i];
  if (s.phase !== 'show') settle(s);
}
function settle(s) {
  if (waiting(s).length) return;
  if (s.phase === 'night') dawn(s);
  else if (s.phase === 'day') phase(s, 'vote');
  else verdict(s);
}

// Kompyuter faqat o'z roli bilganiga va ochiq gaplarga qaraydi.
function policy(s, i) {
  const role = s.roles[i];
  const ids = legal(s, i);
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const found = role === 'k' ? others(s, i).filter((j) => s.checks[j]) : [];
  if (s.phase === 'night') {
    if (role === 'k') return any(ids.filter((j) => !(j in s.checks))) ?? any(ids);
    return any(ids);
  }
  if (s.phase === 'day') {
    const mine = s.talk.filter((x) => x.by === i);
    if (found.length && !mine.length) return `ayb${found[0]}`;
    if (role === 'k' && mine.length < 2) {
      const clean = others(s, i).filter((j) => s.checks[j] === false && !s.talk.some((x) => x.by === i && x.who === j));
      if (clean.length && Math.random() < 0.5) return `ishon${any(clean)}`;
    }
    if (!mine.length && Math.random() < 0.12) {
      const pick = any(others(s, i).filter((j) => role !== 'm' || s.roles[j] !== 'm'));
      if (pick !== undefined) return Math.random() < 0.65 ? `ayb${pick}` : `ishon${pick}`;
    }
    return 'tayyor';
  }
  if (found.length) return String(found[0]);
  const weight = (j) => {
    if (role === 'm' && s.roles[j] === 'm') return 0;
    if (role === 'k' && s.checks[j] === false) return 0;
    const said = s.talk.reduce((a, x) => (x.who !== j || x.by === i ? a : a + (x.what === 'ayb' ? 2 : -1)), 0);
    return Math.max(0.2, 1 + said + 1.5 * Object.values(s.acts).filter((x) => x === j).length);
  };
  const list = others(s, i).map((j) => [j, weight(j)]);
  let r = Math.random() * (list.reduce((a, x) => a + x[1], 0) + 1);
  for (const [j, w] of list) if ((r -= w) < 0) return String(j);
  return 'yoq';
}

const won = (s, i) => (s.roles[i] === 'm') === (s.over.side === 'm');
const TEAM = (s) => (s.over.side === 'm' ? '🕶 Mafiya yutdi' : '🏙 Shahar yutdi');

module.exports = {
  name: 'Mafiya', icon: '🕶', sizes: [6, 8, 10], usual: 6, ms: 30000, ROLES, COUNT,
  about: 'Kechasi mafiya yashirin yuradi, kunduzi hamma gaplashib, kim mafiyaligini ovoz bilan topadi.',
  start, out, step: (s) => s.step, waiting, legal, apply, policy,
  limit: (s) => LIMIT[s.phase],
  soft: (s) => s.phase === 'day', // muhokamada jim turish - kechikish emas
  late: (s, i) => (s.phase === 'day' ? 'tayyor' : s.phase === 'vote' ? 'yoq' : policy(s, i)),
  delay: (s) => (s.phase === 'day' ? 2500 + Math.random() * 9000 : 2500 + Math.random() * 6000),
  // Erkin gap: faqat tiriklar, faqat kunduzi.
  chat: (s, i) => s.alive[i] && ['day', 'vote'].includes(s.phase),
  seat: (s, i, done, me) => ({
    alive: s.alive[i], ready: s.phase !== 'show' && i in s.acts,
    role: done || i === me || !s.alive[i] || (s.roles[me] === 'm' && s.roles[i] === 'm') ? s.roles[i] : null,
    vote: s.phase === 'vote' ? s.acts[i] ?? null : s.votes?.[i] ?? null,
    checked: s.roles[me] === 'k' ? s.checks[i] ?? null : null, place: 0,
  }),
  view: (s, me) => ({
    phase: s.phase, day: s.day, role: s.roles[me], alive: s.alive[me], talk: s.talk, news: s.news, mafia: COUNT[s.n],
    act: s.acts[me] ?? null, side: s.over?.side ?? null, won: s.over ? won(s, me) : null,
  }),
  result: (s) => s.roles.map((_, i) => (won(s, i) ? 'first' : 'loser')),
  order: (s) => s.roles.map((_, i) => i).sort((a, b) => won(s, b) - won(s, a) || 'mkdt'.indexOf(s.roles[a]) - 'mkdt'.indexOf(s.roles[b])),
  say: (s, i) => `${TEAM(s)}\n${won(s, i) ? '🏆 Siz gʻolib tomondasiz!' : '😔 Bu safar boʻlmadi'}`,
  mark: (s, i) => ` - ${ROLES[s.roles[i]]}`,
  medals: false,
};
