// Ko'rik o'yinlari ekrani (Moda bellashuvi, Makiyaj saloni): bezash, ovoz berish, natija.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';

const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'vote') {
    const mine = g.show.find((x) => x.own);
    const best = Math.max(...g.seats.map((s) => s.gain)) === g.seats[g.me].gain;
    sound(best || mine.votes ? 'coin' : 'pop');
    buzz(best ? 'win' : 'move');
  } else if (was.phase !== g.phase) sound('pop');
}

// draw(look, opts, g) - rasm, tabs - [kalit, belgi, nomi, satrdagi o'rni, rang o'rni, kichik rasm oynasi],
// live - jonli 3D ko'zgu: mirror(look, bo'lim, g, tugadimi) va photo(look, g) (bo'lmasa oddiy rasm qoladi), art(kalit, k, rang) - tugma rasmi,
// colors(kalit, look) - rang tanlovi, first(oldingi) - boshlang'ich bezak, swatch - faqat rang tanlanadigan bo'limlar.
export function contest({ draw, tabs: TABS, NAMES, colors, first, swatch = [], tab = 0, cls = '', who = 'qizcha', own, pick, go, live, art }) {
  let my = { at: '' };
  function tick(g, left, part) {
    const bar = document.querySelector('.quiz-time i');
    if (bar) bar.style.width = part;
    // Vaqt tugayapti: kiyintirib qo'ygani o'zi yuboriladi.
    if (g.phase === 'dress' && g.mine && left > 0 && left < 900 && my.at === `${g.id}${g.q}`) my.send();
  }
  function render(root, g, ui) {
    const done = g.status === 'done';
    const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
    const top = make('div', `seats n${g.size > 4 ? 3 : g.size} quiz-seats${g.size > 4 ? ' tight' : ''}`);
    top.append(...list.map((i) => {
      const s = g.seats[i];
      const body = make('span', 'score');
      body.append(ui.text('b', '', String(s.score)));
      if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
      return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.ready ? '✅' : '', body, on: false });
    }));

    const head = make('div', 'theme');
    const title = make('span');
    title.append(ui.text('small', '', `${g.q + 1} / ${g.total}-mavzu`), ui.text('strong', '', g.title));
    head.append(ui.text('b', '', g.badge), title, make('span', 'quiz-time', '<i></i>'));

    if (g.wish && g.phase !== 'show') {
      const say = make('p', 'wish');
      say.append(ui.text('b', '', `${g.client}: `), ui.text('span', '', g.wish));
      head.append(say);
    }

    if (g.phase === 'dress' && g.mine) return root.replaceChildren(head, closet(g, ui));
    if (g.phase === 'dress') {
      const mirror = live ? live.mirror(g.look, null, g, true) : make('div', `mirror alone ${cls}`, draw(g.look, {}, g));
      return root.replaceChildren(top, head, mirror, ui.text('p', 'quiz-foot', '✅ Tayyor! Qolganlar hali bezayapti...'));
    }

    const most = g.phase === 'show' ? Math.max(...g.show.map((x) => x.fit + x.votes * 50)) : -1;
    const stage = make('div', `stage n${g.size} ${cls}`);
    stage.append(...g.show.map((x, k) => {
      const can = g.phase === 'vote' && g.mine && !x.own;
      const cls = `model${x.own ? ' own' : ''}${g.vote === k ? ' on' : ''}${g.phase === 'show' && x.fit + x.votes * 50 === most ? ' best' : ''}`;
      const el = button(cls, live ? '' : draw(x.look, {}, g), can && (() => {
        g.vote = k;
        sound('coin');
        ui.play(String(k));
      }), x.own ? own : `${k + 1}-${who}${can ? ', ovoz berish' : ''}`);
      if (live) el.append(live.photo(x.look, g));
      if (g.phase === 'vote') el.append(ui.text('span', 'tag', x.own ? 'Siz' : g.vote === k ? '❤️ Ovozim' : g.mine ? '🤍' : ''));
      else el.append(ui.text('span', 'tag', x.own ? 'Siz' : ui.short(x.who)), ui.text('span', 'marks', `${'❤️'.repeat(x.votes)} 🎯${x.fit}`));
      return el;
    }));
    const foot = done ? `${hint(g, ui)} Yigʻgan ovozlaringiz: ${g.seats[g.me].hearts}`
      : g.phase === 'show' ? `Sizga +${g.seats[g.me].gain}. 🎯 mavzuga mosligi, har ❤️ - 50`
        : g.mine ? pick : 'Ovozingiz qabul qilindi, kutyapmiz...';
    // 6 kishida hamma rasm ekranga sigʻishi uchun ovoz paytida joylar koʻrsatilmaydi.
    root.replaceChildren(...(g.size > 4 && g.phase === 'vote' ? [] : [top]), head, stage, ui.text('p', 'quiz-foot', foot));
  }

  // Shkaf: chapda oyna, o'ngda bo'limlar.
  function closet(g, ui) {
    if (my.at !== `${g.id}${g.q}`) my = { at: `${g.id}${g.q}`, tab, look: first(my.look) };
    my.send = () => {
      sound('check');
      g.look = my.look.join('.');
      ui.play(g.look);
    };
    const set = (at, value) => () => {
      my.look[at] = value;
      sound('move');
      ui.redraw();
    };
    const [key, , title, at, colorAt, view] = TABS[my.tab];
    const box = make('div', `closet ${cls}`);
    const left = live ? live.mirror(my.look.join('.'), key, g) : make('div', 'mirror', draw(my.look.join('.'), {}, g));
    const right = make('div', 'shelf');
    const tabs = make('div', 'shelf-tabs');
    tabs.append(...TABS.map(([, icon, name], k) => button(k === my.tab ? 'on' : '', icon, () => {
      my.tab = k;
      sound('card');
      ui.redraw();
    }, name)));
    const grid = make('div', `shelf-grid${swatch.includes(key) ? ' paints' : ''}`);
    grid.append(...NAMES[key].map((name, k) => {
      const look = my.look.map((x, j) => (j === at ? k : x)).join('.');
      const on = my.look[at] === k ? ' on' : '';
      if (!swatch.includes(key)) return button(`thing${on}`, art?.(key, k) || draw(look, { view, label: name }, g), set(at, k), name);
      const b = button(`paint${on}`, k ? art?.(key, k, colors(key)[k]) || '' : '🚫', set(at, k), name);
      b.style.setProperty('--c', colors(key)[k]);
      return b;
    }));
    right.append(tabs, ui.text('small', '', `${title}: ${NAMES[key][my.look[at]]}`), grid);
    if (colorAt !== null) {
      const dyes = make('div', 'colors-row');
      dyes.append(...colors(key, my.look).map((c, k) => {
        const b = button(my.look[colorAt] === k ? 'on' : '', '', set(colorAt, k), `${k + 1}-rang`);
        b.style.background = c;
        return b;
      }));
      right.append(dyes);
    }
    box.append(left, right, button('act serve', go, my.send));
    return box;
  }

  return { how, hint, effects, tick, render };
}
