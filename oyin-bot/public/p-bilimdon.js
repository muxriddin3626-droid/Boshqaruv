// Bilimdon (viktorina) ekrani.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { onStage, feel } from './davra3.js';

export const mood = feel;

export const quiet = true;
export const clock = true;
export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'ask') {
    const ok = g.answer === g.correct;
    sound(ok ? 'coin' : 'miss');
    buzz(ok ? 'win' : 'loss');
    if (ok) feel(g.me, 'shod', true);
  } else if (was.q !== g.q) sound('pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = g.phase === 'ask' ? part : '0%';
}

export function render(root, g, ui) {
  const all = g.status === 'done' ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const max = Math.max(1, ...g.seats.map((s) => s.score));
  const top = make('div', `seats n${g.size} quiz-seats`);
  top.append(...all.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)), make('i', 'bar', `<u style="width:${Math.round((s.score / max) * 100)}%"></u>`));
    if (g.phase === 'show' && s.gain) body.append(ui.text('em', 'gain', `+${s.gain}`));
    const role = g.status === 'done' ? ['', '🥇', '🥈', '🥉'][s.place] || '' : g.phase === 'show' ? (s.answer === g.correct ? '✅' : '❌') : s.answered ? '💬' : '';
    return ui.seat(i, { role, body });
  }));
  onStage(top, 'bilimdon', g, ui, (s) => {
    if (g.status === 'done') return { pose: s.place === 1 ? 'shod' : 'chapak', lamp: s.place === 1 ? 'good' : '' };
    if (g.phase === 'show') return s.answer === g.correct ? { pose: 'shod', lamp: 'good' } : { pose: 'xafa', lamp: 'bad' };
    return s.answered ? { pose: 'bosdi', lamp: 'on' } : { pose: 'oyla', lamp: '' };
  }, () => ui.redraw());
  if (g.status === 'done') {
    const end = make('div', 'quiz-end');
    end.append(ui.text('h2', '', hint(g, ui)), ui.text('p', '', `Toʻgʻri javoblaringiz: ${g.seats[g.me].right} / ${g.total}`));
    return root.replaceChildren(top, end);
  }
  const card = make('div', 'quiz-card');
  card.append(ui.text('small', '', `${g.cat} · ${g.q + 1} / ${g.total}`), ui.text('h2', '', g.text), make('span', 'quiz-time', '<i></i>'));
  const list = make('div', 'quiz-options');
  list.append(...g.options.map((o, k) => {
    const state = g.phase === 'show' ? (k === g.correct ? ' good' : k === g.answer ? ' bad' : ' off') : g.answer === k ? ' mine' : g.answer !== null ? ' off' : '';
    const el = button(`option${state}`, '', g.mine && (() => {
      g.answer = k;
      sound('move');
      ui.play(String(k));
    }));
    el.append(ui.text('b', '', 'ABCD'[k]), ui.text('span', '', o));
    return el;
  }));
  const foot = ui.text('p', 'quiz-foot', g.phase === 'show' ? (g.answer === null ? 'Vaqt tugadi' : g.answer === g.correct ? `Toʻgʻri! +${g.seats[g.me].gain}` : 'Xato') : g.answer !== null ? 'Qabul qilindi, qolganlarni kutyapmiz...' : 'Tez javobga koʻproq ochko');
  root.replaceChildren(top, card, list, foot);
}
