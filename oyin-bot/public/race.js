// Har kim o'z ekranida o'ynaydigan o'yinlar uchun umumiy: yakun yozuvi va joylar.
import { make } from './table.js';

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
// more(seat, i) - hisob ostidagi qo'shimcha: matn yoki element.
export function seats(top, g, ui, more, score = (s) => s.score) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  top.className = `seats n${g.size} quiz-seats`;
  top.replaceChildren(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(score(s, i))));
    const extra = more?.(s, i);
    if (extra) body.append(typeof extra === 'string' ? ui.text('small', '', extra) : extra);
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : '', body, on: false });
  }));
}
export function shout(ctx, w, text, size, y, color = '#fff') {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px Nunito, sans-serif`;
  ctx.lineWidth = size * 0.17;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1d1547';
  ctx.strokeText(text, w / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, y);
}
