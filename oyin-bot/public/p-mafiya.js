// Mafiya ekrani: rol, kecha/kunduz, muhokama va ovoz berish.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';

const ROLE = {
  m: ['🕶', 'Mafiya', 'Kechasi sheriklaringiz bilan bitta odamni tanlang. Kunduzi oʻzingizni sezdirmang.'],
  d: ['🩺', 'Doktor', 'Har kecha bir odamni davolaysiz. Mafiya oʻshani tanlasa, u omon qoladi.'],
  k: ['🔎', 'Komissar', 'Har kecha bir odamni tekshirasiz: mafiyami yoki yoʻq.'],
  t: ['🏠', 'Tinch aholi', 'Kunduzi gaplarni solishtirib, mafiyani ovoz bilan toping.'],
};
const NIGHT = { m: 'Kimni oʻyindan chiqaramiz? Bosing', d: 'Kimni saqlaysiz? Bosing', k: 'Kimni tekshirasiz? Bosing', t: 'Kimdan shubhalanasiz? Bosing, buni faqat siz bilasiz' };
export const quiet = true;
export const clock = true;
let chosen = null;
let chat = []; // { seat, text, day }
let draft = '';
let current = null;
let phaseKey = '';

export const how = (g) => (g.won ? 'win' : 'loss');
export const hint = (g) => (g.status === 'done' ? `${g.side === 'm' ? '🕶 Mafiya yutdi' : '🏙 Shahar yutdi'}. ${g.won ? 'Siz gʻolibsiz! 🏆' : 'Bu safar boʻlmadi'}` : '');
export function effects(was, g) {
  if (was.phase !== g.phase) {
    sound({ night: 'miss', day: 'check', vote: 'pop', show: g.news?.dead === null ? 'draw' : 'hit' }[g.phase]);
    buzz(g.phase === 'show' ? 'hit' : 'turn');
  } else if (g.talk.length > was.talk.length) sound('pop');
}
export function said(msg, g, ui) {
  chat.push({ seat: msg.seat, text: msg.text, day: g.day });
  chat = chat.slice(-60);
  sound('pop');
  ui.redraw();
}

function headline(g, ui) {
  if (g.status === 'done') return [g.side === 'm' ? '🕶' : '🏙', g.side === 'm' ? 'Mafiya yutdi' : 'Shahar yutdi', g.won ? 'Siz gʻolib tomondasiz! 🏆' : 'Bu safar boʻlmadi'];
  const me = (i) => (i === g.me ? 'Siz' : ui.short(i));
  if (g.phase === 'show') {
    const n = g.news;
    const role = n.dead === null ? '' : ROLE[g.seats[n.dead].role][1].toLowerCase();
    if (n.kind === 'dawn') {
      if (n.first) return ['🌅', 'Tong otdi', 'Birinchi kecha tinch oʻtdi. Endi tanishib oling!'];
      if (n.dead !== null) return ['🥀', `${me(n.dead)} oʻyindan chiqdi${n.dead === g.me ? 'ngiz' : ''}`, `Roli: ${role}`];
      return ['🩺', 'Hech kim chiqmadi', n.saved ? 'Doktor vaqtida yetib bordi!' : ''];
    }
    return n.dead === null ? ['⚖️', 'Ovozlar teng yoki kam', 'Hech kim chiqarilmadi'] : ['⚖️', `${me(n.dead)} chiqarildi${n.dead === g.me ? 'ngiz' : ''}`, `Roli: ${role}`];
  }
  if (!g.alive) return [{ night: '🌙', day: '☀️', vote: '🗳' }[g.phase], 'Siz oʻyindan chiqqansiz', 'Oxirigacha kuzatib turing'];
  if (g.phase === 'night') return ['🌙', `${g.day + 1}-kecha`, g.act !== null ? 'Tanladingiz. Qolganlarni kutyapmiz...' : g.role === 'm' && g.day === 0 ? 'Birinchi kecha hech kim chiqmaydi. Sherigingiz 🕶 bilan belgilangan. Birortasini tanlang' : NIGHT[g.role]];
  if (g.phase === 'day') return ['☀️', `${g.day}-kun: muhokama`, 'Kim shubhali? Odamni bosib, ayblang yoki ishonch bildiring'];
  return ['🗳', 'Ovoz berish', g.act !== null ? 'Ovozingiz qabul qilindi' : 'Kim mafiya? Bosing, eng koʻp ovoz olgan chiqadi'];
}

export function render(root, g, ui) {
  current = g;
  if (phaseKey !== g.phase + g.day) {
    phaseKey = g.phase + g.day;
    chosen = null;
  }
  root.classList.add(g.phase === 'night' ? 'is-night' : 'is-day');
  const can = (id) => g.moves.some((m) => m.id === id);
  const [icon, title, sub] = headline(g, ui);
  const head = make('div', 'maf-head');
  const text = make('div', '');
  text.append(ui.text('b', '', title), ui.text('span', '', sub));
  head.append(ui.text('i', '', icon), text);

  const now = g.phase === 'show' ? null : g.phase;
  const steps = make('div', 'maf-steps');
  for (const [key, name] of [['night', '🌙 Kecha'], ['day', '☀️ Suhbat'], ['vote', '🗳 Ovoz']]) steps.append(make('span', key === now ? 'on' : '', name));
  steps.append(make('span', '', `🕶 ${g.mafia} mafiya`));

  const votes = {};
  if (g.status !== 'done') g.seats.forEach((s) => typeof s.vote === 'number' && (votes[s.vote] = (votes[s.vote] || 0) + 1));
  const grid = make('div', 'seats n5 maf-seats');
  grid.append(...g.seats.map((s, i) => {
    const el = ui.seat(i, {
      gone: !s.alive, on: false,
      role: s.role ? ROLE[s.role][0] : s.checked === null ? '' : s.checked ? '🚨' : '✅',
      num: votes[i] ? `🗳 ${votes[i]}` : 0,
    });
    if (i === g.me) el.querySelector('.who').textContent = 'Siz';
    if (s.ready && g.phase !== 'show' && s.alive) el.classList.add('ready');
    if (g.act === i || chosen === i) el.classList.add('chosen');
    const target = g.phase === 'day' ? can('tayyor') && s.alive && i !== g.me : can(String(i));
    if (target) {
      el.classList.add('can');
      el.setAttribute('role', 'button');
      el.tabIndex = 0;
      el.onclick = () => {
        if (g.phase !== 'day') return ui.play(String(i));
        chosen = chosen === i ? null : i;
        ui.redraw();
      };
    }
    return el;
  }));

  const log = make('div', 'maf-log');
  const lines = [
    ...g.talk.map((x) => [x.by, x.what === 'ayb' ? `🔴 ${ui.short(x.who)} - mafiya deb oʻylayman` : `🟢 ${ui.short(x.who)}ga ishonaman`]),
    ...chat.filter((x) => x.day === g.day).map((x) => [x.seat, x.text]),
  ];
  log.append(...lines.map(([by, value]) => {
    const p = make('p', '');
    p.append(ui.text('b', '', `${by === g.me ? 'Siz' : ui.short(by)}: `), value);
    return p;
  }));
  if (!lines.length && g.status !== 'done') log.append(ui.text('p', 'dim', g.phase === 'night' ? 'Shahar uxlayapti...' : 'Hali hech kim gapirmadi'));

  const acts = make('div', 'acts');
  if (g.phase === 'day' && chosen !== null && can(`ayb${chosen}`)) {
    const talk = (what) => () => {
      const id = `${what}${chosen}`;
      chosen = null;
      ui.play(id);
    };
    acts.append(button('act take', `🔴 ${ui.short(chosen)} mafiya`, talk('ayb')), button('act good', '🟢 Ishonaman', talk('ishon')));
  } else if (g.phase === 'day' && can('tayyor')) acts.append(button('act', '🗳 Ovoz berishga oʻtamiz', () => ui.play('tayyor')));
  else if (g.phase === 'vote' && can('yoq')) acts.append(button('act take', '🤐 Hech kimga', () => ui.play('yoq')));

  const [r1, r2, r3] = ROLE[g.role];
  const mine = make('div', 'maf-role');
  const about = make('div', '');
  about.append(ui.text('b', '', `Siz: ${r2}`), ui.text('span', '', r3));
  mine.append(ui.text('i', '', r1), about);

  // Yozayotganda oyna qayta chizilsa ham matn va kursor joyida qoladi.
  const old = root.querySelector('.maf-chat');
  const talking = g.chat && g.alive && g.status === 'active' && ['day', 'vote'].includes(g.phase);
  const parts = [...(g.status === 'done' ? [] : [steps]), head, grid, mine, log, acts];
  if (talking && old) {
    for (const el of [...root.children]) if (el !== old) el.remove();
    old.before(...parts);
  } else root.replaceChildren(...parts, ...(talking ? [form(ui)] : []));
  log.scrollTop = log.scrollHeight;
}

function form(ui) {
  const el = make('form', 'maf-chat', '<input maxlength="200" placeholder="Yozing..." autocomplete="off" aria-label="Xabar"><button aria-label="Yuborish">➤</button>');
  const input = el.querySelector('input');
  input.value = draft;
  input.oninput = () => (draft = input.value);
  el.onsubmit = (e) => {
    e.preventDefault();
    if (!input.value.trim() || !current) return;
    ui.say(input.value);
    draft = input.value = '';
  };
  return el;
}
