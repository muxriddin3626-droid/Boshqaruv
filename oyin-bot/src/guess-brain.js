// Yashirin qo'lli o'yinlar (durak, domino) uchun robot. Raqibning qo'lini ko'rmaydi:
// ko'rinmagan kartalarni ko'p marta tasodifiy taqsimlab, o'yinni oxirigacha o'ynab ko'radi.
const THINK_MS = 500;
const MAX_ROUNDS = 400;

function mix(list) {
  const res = list.slice();
  for (let i = res.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [res[i], res[j]] = [res[j], res[i]];
  }
  return res;
}

function think(core, k, level) {
  const first = core.sample(k, mix);
  const roots = core.legal(first);
  if (roots.length === 1) return roots[0];
  if ((level === 'easy' && Math.random() < 0.6) || (level === 'gentle' && Math.random() < 0.85)) return roots[Math.floor(Math.random() * roots.length)];
  if (level !== 'hard') return core.policy(first);

  const score = new Map(roots.map((id) => [id, id === core.policy(first) ? 0.5 : 0]));
  const deadline = Date.now() + THINK_MS;
  for (let i = 0; i < MAX_ROUNDS && Date.now() < deadline; i++) {
    const world = core.sample(k, mix);
    for (const id of roots) {
      const s = core.clone(world);
      core.apply(s, id);
      while (!s.over) core.apply(s, core.policy(s));
      if (s.over.winner) score.set(id, score.get(id) + (s.over.winner === k.turn ? 1 : -1));
    }
  }
  return roots.reduce((a, b) => (score.get(b) > score.get(a) ? b : a));
}

module.exports = { think };
