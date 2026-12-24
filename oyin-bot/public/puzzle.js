// Kunlik jumboq ekrani (club.html ichida): bir yurishda mot.
import { svg } from './pieces.js';
import { sound, burst } from './fx.js';
import { openShare } from './share.js';

const tg = window.Telegram?.WebApp;
const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
let from = null;
let note = '';
let trial = null; // noto'g'ri yurish bir zum ko'rinib turadi

// ctx: { api, draw, coins(total) }
export function view(p, ctx) {
  const flip = p.turn === 'b';
  const board = el('div', 'pz');
  const cells = trial ? trial.board : p.board;
  const last = trial ? trial.path : p.last;
  const mates = p.moves.filter((m) => m.path[0] === from);
  const name = (i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));

  async function tap(i) {
    if (p.solved || trial) return;
    const id = mates.find((m) => m.path[1] === i && (!m.promo || m.promo === 'q'))?.id;
    if (!id) {
      from = p.moves.some((m) => m.path[0] === i) ? i : null;
      return ctx.draw();
    }
    const next = p.board.slice();
    next[i] = next[from];
    next[from] = '';
    trial = { board: next, path: [from, i] };
    from = null;
    sound('move');
    ctx.draw();
    try {
      const { got, puzzle, total } = await ctx.api('solve', { move: id });
      if (!got.ok) await new Promise((r) => setTimeout(r, 900));
      note = got.ok ? `+${got.coins + got.bonus} 🪙${got.bonus ? ` (${puzzle.streak} kun ketma-ket: +${got.bonus})` : ''}` : `❌ ${got.why} Qayta urinib koʻring.`;
      ctx.coins(total);
      Object.assign(p, puzzle);
      sound(got.ok ? 'win' : 'miss');
      tg?.HapticFeedback?.notificationOccurred(got.ok ? 'success' : 'error');
      if (got.ok) burst('🎉🏆✨🪙', 24);
    } finally {
      trial = null;
      ctx.draw();
    }
  }

  for (let k = 0; k < 64; k++) {
    const i = flip ? 63 - k : k;
    const b = el('button', `pz-sq${(Math.floor(i / 8) + i) % 2 ? ' dk' : ''}`);
    b.type = 'button';
    if (cells[i]) b.innerHTML = svg(cells[i]);
    if (last?.includes(i)) b.classList.add('last');
    if (i === from) b.classList.add('sel');
    if (i === p.hint) b.classList.add('hint-sq');
    if (mates.some((m) => m.path[1] === i)) b.classList.add('to');
    b.ariaLabel = `${name(i)}${cells[i] ? ` ${cells[i]}` : ''}`;
    b.onclick = () => tap(i).catch((e) => ctx.toast(e.message));
    board.append(b);
  }

  const share = el('button', 'main', '📤 Doʻstlarga ulashish');
  share.type = 'button';
  share.onclick = () => openShare({
    kind: 'jumboq', icon: '🧩', name: 'Kunlik jumboq', title: p.tries === 1 ? 'Bir urinishda!' : 'Yechdim!',
    line: p.streak > 1 ? `${p.streak} kun ketma-ket 🔥` : 'Bitta yurishda mot', dare: 'Sen topa olasanmi?',
  });
  return [
    el('h2', '', p.solved ? '✅ Yechdingiz!' : `${flip ? '⚫ Qoralar' : '⚪ Oqlar'} yuradi: bitta yurishda mot`),
    board,
    el('p', 'pz-note', note || (p.solved ? 'Ertaga yangi jumboq chiqadi.' : p.hint !== null ? '💡 Yonib turgan tosh bilan yuring.' : 'Toshni bosing, keyin nuqtani bosing.')),
    p.solved && share,
    el('div', 'panel pz-stat', `🔥 Ketma-ket: ${p.streak} kun   ·   👥 Bugun yechganlar: ${p.others}`),
    el('p', 'hint', `Birinchi urinishda +${p.prize[0]}, ikkinchida +${p.prize[1]}, keyin +${p.prize[2]} tanga. Har 7 kun ketma-ket yechsangiz, yana +${p.week}.`),
  ].filter(Boolean);
}
