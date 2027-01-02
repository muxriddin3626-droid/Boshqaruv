// Ochko yig'iladigan davra o'yinlari uchun umumiy yakun.
const order = (s) => s.score.map((_, i) => i).sort((a, b) => s.score[b] - s.score[a]);
function result(s) {
  const [max, min] = [Math.max(...s.score), Math.min(...s.score)];
  return s.score.map((x) => (max === min ? 'safe' : x === max ? 'first' : x === min ? 'loser' : 'safe'));
}
const final = (s, i) => ({ first: '🏆 Siz yutdingiz!', loser: '😔 Bu safar boʻlmadi', safe: result(s).includes('first') ? '👍 Yaxshi oʻyin!' : '🤝 Durang' })[result(s)[i]];
const place = (s, i, done) => (done ? order(s).indexOf(i) + 1 : 0);
const ending = (s, me) => ({ best: s.over ? order(s)[0] : null, how: s.over ? result(s)[me] : null });

module.exports = { order, result, final, place, ending };
