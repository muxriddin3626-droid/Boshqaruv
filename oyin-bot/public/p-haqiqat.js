// "Haqiqat yoki jasorat" ekrani.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';

export const quiet = true;
export const clock = true;
let picked = [];
let at = '';

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'guess') {
    const good = g.seats[g.me].gain > 0;
    sound(good ? 'coin' : 'miss');
    buzz(good ? 'win' : 'loss');
  } else if (was.phase !== g.phase) sound('pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
}

export function render(root, g, ui) {
  const list = g.status === 'done' ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size} quiz-seats`);
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    if (s.gain) body.append(ui.text('em', 'gain', `+${s.gain}`));
    const role = g.status === 'done' ? ['', '🥇', '🥈', '🥉'][s.place] || '' : i === g.actor ? '🎤' : g.phase === 'show' ? (s.guess === g.secret ? '✅' : '❌') : s.answered ? '💬' : '';
    return ui.seat(i, { role, body, on: g.phase !== 'show' && i === g.actor });
  }));
  if (g.status === 'done') {
    const end = make('div', 'quiz-end');
    end.append(ui.text('h2', '', hint(g, ui)), ui.text('p', '', `Topganlaringiz: ${g.seats[g.me].right}`));
    return root.replaceChildren(top, end);
  }
  const mine = g.actor === g.me;
  const who = ui.short(g.actor);
  if (at !== `${g.q}${g.phase}`) picked = [];
  at = `${g.q}${g.phase}`;

  const head = {
    pick: mine ? 'Nimani tanlaysiz?' : `${who} tanlayapti...`,
    act: g.what === 'h' ? (mine ? g.text : `${who} javob beryapti: ${g.text}`) : mine ? `Shuni 3 ta emoji bilan koʻrsating: «${g.options?.[g.secret]}»` : `${who} emoji tanlayapti...`,
    guess: g.what === 'h' ? g.text : mine ? 'Topishyapti...' : 'Bu nima degani?',
    show: g.what === 'h' ? g.text : 'Javob:',
  }[g.phase];
  const card = make('div', 'quiz-card');
  card.append(ui.text('small', '', `${g.what ? (g.what === 'h' ? '😇 Haqiqat' : '😈 Jasorat') : '💞'} · ${g.q + 1} / ${g.total}`), ui.text('h2', '', head));
  if (g.emoji) card.append(ui.text('div', 'big-emoji', g.emoji.join(' ')));
  card.append(make('span', 'quiz-time', '<i></i>'));

  const box = make('div', 'quiz-options');
  let foot = '';
  if (g.phase === 'pick') {
    if (mine) {
      box.append(button('option truth', '😇 Haqiqat - savolga rostini aytaman', g.mine && (() => ui.play('h'))), button('option dare', '😈 Jasorat - emoji bilan koʻrsataman', g.mine && (() => ui.play('j'))));
    }
  } else if (g.pool) {
    const grid = make('div', 'emojis');
    grid.append(...g.pool.map((e, k) => {
      const n = picked.indexOf(k);
      return button(`emoji${n >= 0 ? ' on' : ''}`, e, g.mine && (() => {
        if (n >= 0) picked.splice(n, 1);
        else if (picked.length < 3) picked.push(k);
        sound('move');
        ui.redraw();
      }));
    }));
    box.append(grid, button('option send', picked.length === 3 ? `Yuborish: ${picked.map((k) => g.pool[k]).join(' ')}` : `Yana ${3 - picked.length} ta tanlang`, g.mine && picked.length === 3 && (() => ui.play(picked.join('.')))));
    foot = 'Topgan har odam uchun +50 ochko olasiz';
  } else if (g.options) {
    const can = g.mine && (g.phase === 'guess' || g.what === 'h');
    box.append(...g.options.map((o, k) => {
      const chosen = mine ? g.secret : g.guess;
      const state = g.phase === 'show' ? (k === g.secret ? ' good' : k === g.guess ? ' bad' : ' off') : chosen === k ? ' mine' : can ? '' : ' off';
      const el = button(`option${state}`, '', can && (() => {
        if (mine) g.secret = k;
        else g.guess = k;
        sound('move');
        ui.play(String(k));
      }));
      el.append(ui.text('b', '', 'ABCD'[k]), ui.text('span', '', o));
      return el;
    }));
    if (g.phase === 'act') foot = mine ? 'Rostini tanlang, qolganlar topishga urinadi' : 'Hozir siz topasiz, oʻylab turing';
    if (g.phase === 'guess') foot = mine ? 'Doʻstlaringiz sizni qanchalik biladi?' : g.guess !== null ? 'Qabul qilindi, qolganlarni kutyapmiz...' : g.what === 'h' ? `Sizningcha, ${who} nimani tanladi?` : 'Emojilarga qarab toping: +100 ochko';
    if (g.phase === 'show') foot = mine ? `${g.seats.filter((s, i) => i !== g.me && s.guess === g.secret).length} kishi topdi` : g.guess === g.secret ? 'Topdingiz! +100' : g.guess === null ? 'Vaqt tugadi' : 'Bu safar topolmadingiz';
  }
  root.replaceChildren(top, card, box, ui.text('p', 'quiz-foot', foot));
}
