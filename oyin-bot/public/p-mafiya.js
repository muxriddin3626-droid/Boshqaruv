// Mafiya ekrani: rol, kecha/kunduz, muhokama va ovoz berish.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { gathering } from './davra3.js';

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
let hall = null; // jonli stol: { id, el, order, ui }
const place = (i) => (hall.order.includes(i) ? hall.order.indexOf(i) : null); // null - men
export const mood = (i, name) => hall && place(i) !== null && hall.el.mood(place(i), name);

export const how = (g) => (g.won ? 'win' : 'loss');
export const hint = (g) => (g.status === 'done' ? `${g.side === 'm' ? '🕶 Mafiya yutdi' : '🏙 Shahar yutdi'}. ${g.won ? 'Siz gʻolibsiz! 🏆' : 'Bu safar boʻlmadi'}` : '');
export function effects(was, g, ui) {
  if (hall?.el.on) {
    if (was.phase === g.phase && was.day === g.day) for (const x of g.talk.slice(was.talk.length)) if (x.by !== g.me) {
      hall.el.mood(place(x.by), 'korsat', place(x.who));
      hall.el.say(place(x.by), `${x.what === 'ayb' ? '🔴' : '🟢'} ${x.who === g.me ? 'Siz' : ui.short(x.who)}`);
    }
    if (g.phase === 'show' && was.phase !== 'show' && g.news?.dead !== null) hall.order.forEach((i, k) => typeof g.seats[i].vote !== 'number' && hall.el.mood(k, 'dod'));
  }
  if (was.phase !== g.phase) {
    sound({ night: 'miss', day: 'check', vote: 'pop', show: g.news?.dead === null ? 'draw' : 'hit' }[g.phase]);
    buzz(g.phase === 'show' ? 'hit' : 'turn');
  } else if (g.talk.length > was.talk.length) sound('pop');
}
export function said(msg, g, ui) {
  chat.push({ seat: msg.seat, text: msg.text, day: g.day });
  chat = chat.slice(-60);
  if (hall?.el.on && msg.seat !== g.me) {
    hall.el.mood(place(msg.seat), 'gap');
    hall.el.say(place(msg.seat), msg.text);
  }
  sound('pop');
  ui.redraw();
}

// Shahar manzarasi: kechasi oy va shlyapali soya, kunduzi quyosh.
let scene = null;
let told = '';
function city(night, man = night) {
  const [top, mid, low, far, near] = night ? ['#070a26', '#2a1a63', '#7a2456', '#1c1450', '#0a0722'] : ['#ff9d6b', '#ffc98a', '#ffe9b8', '#b0688a', '#4a2456'];
  let out = '';
  for (const [tone, base, wild, y] of [[far, 58, 46, 0], [near, 30, 42, 1]]) {
    let x = -6;
    for (let k = 0; x < 400; k++) {
      const a = 24 + ((k * 17) % 4) * 8;
      const h = base + ((k * 29 + y * 13) % 9) / 8 * wild;
      out += `<path fill="${tone}" d="M${x} 172v-${h}${k % 3 === 1 ? `l${a / 2}-14 ${a / 2} 14` : `h${a}`}v${h}z"/>`;
      if (night || y) for (let q = 172 - h + 8; q < 166; q += 12) for (let p = x + 5; p < x + a - 6; p += 9) if ((k * 5 + Math.round(q) + Math.round(p) * 3) % 5 < 2) out += `<path class="win ${'abc'[(k + Math.round(p)) % 3]}" fill="${night ? (y ? '#ffcf5c' : '#c98a5a') : '#ffe6a6'}" d="M${p} ${q}h4.5v6h-4.5z"/>`;
      x += a + 2;
    }
  }
  const stars = night ? Array.from({ length: 34 }, (_, k) => `<circle cx="${(k * 73) % 390}" cy="${(k * 41) % 88}" r="${0.6 + (k % 3) * 0.4}" fill="#fff" opacity="${0.4 + (k % 4) * 0.15}"/>`).join('') : '';
  // Shlyapali odam: yelkasi, yoqasi, ko'zlari soyada
  const boss = `<g class="boss"><path fill="#05030f" d="M134 172c2-30 20-40 44-46h44c24 6 42 16 44 46z"/><path fill="#1a1030" d="M178 126l22 30 22-30-8-6h-28z"/><path fill="#c51f3f" d="M196 138h8l5 34h-18z"/><path fill="#d9a27c" d="M180 92h40v22c0 14-10 22-20 22s-20-8-20-22z"/><path fill="#05030f" opacity=".72" d="M178 88h44v18h-44z"/><path fill="#ffd54f" d="M188 101h6v2.6h-6zM206 101h6v2.6h-6z"/><path fill="#05030f" d="M150 92c18-8 82-8 100 0-14 9-86 9-100 0z"/><path fill="#0d0820" d="M170 90c0-24 8-34 18-34 5 0 8 4 12 4s7-4 12-4c10 0 18 10 18 34-14 5-46 5-60 0z"/><path fill="#c51f3f" d="M170 82c16 5 44 5 60 0v7c-16 5-44 5-60 0z"/></g>`;
  return `<svg viewBox="0 0 390 172" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="mafs" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient><radialGradient id="mafo"><stop stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <path fill="url(#mafs)" d="M0 0h390v172H0z"/>${stars}<g class="orb"><circle cx="292" cy="66" r="66" fill="url(#mafo)" opacity=".55"/><circle cx="292" cy="66" r="30" fill="${night ? '#fff3cf' : '#fff6d0'}"/>${night ? '<g fill="#e3d2a4"><circle cx="282" cy="58" r="6"/><circle cx="300" cy="74" r="8"/><circle cx="301" cy="54" r="3.5"/></g>' : ''}</g>${out}${man ? boss : ''}
    <g class="fog" fill="#fff" opacity="${night ? 0.1 : 0.22}"><ellipse cx="90" cy="158" rx="130" ry="13"/><ellipse cx="310" cy="150" rx="120" ry="11"/></g></svg>`;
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
  root.classList.toggle('maf3', Boolean(hall?.el.on));
  root.classList.add(g.phase === 'night' ? 'is-night' : 'is-day');
  const can = (id) => g.moves.some((m) => m.id === id);
  const [icon, title, sub] = headline(g, ui);
  const head = make('div', 'maf-head');
  const text = make('div', '');
  text.append(ui.text('b', '', title), ui.text('span', '', sub));
  head.append(ui.text('i', '', icon), text);

  const now = g.phase === 'show' ? null : g.phase;
  const night = g.phase === 'night';
  if (scene?.night !== night) scene = Object.assign(make('div', 'maf-city', city(night)), { night });
  const steps = make('div', 'maf-steps');
  for (const [key, name] of [['night', '🌙 Kecha'], ['day', '☀️ Suhbat'], ['vote', '🗳 Ovoz']]) steps.append(make('span', key === now ? 'on' : '', name));
  steps.append(make('span', '', `🕶 ${g.mafia} mafiya`));

  const votes = {};
  if (g.status !== 'done') g.seats.forEach((s) => typeof s.vote === 'number' && (votes[s.vote] = (votes[s.vote] || 0) + 1));
  const grid = make('div', 'seats n5 maf-seats');
  const boxes = g.seats.map((s, i) => {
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
  });
  const people = table(g, ui, boxes, night);
  if (!people) grid.append(...boxes);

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
  const mine = make('div', `maf-role r-${g.role}${told === g.id ? ' old' : ''}`);
  told = g.id;
  const about = make('div', '');
  about.append(ui.text('b', '', `Siz: ${r2}`), ui.text('span', '', r3));
  mine.append(ui.text('i', '', r1), about);

  // Yozayotganda oyna qayta chizilsa ham matn va kursor joyida qoladi.
  const old = root.querySelector('.maf-chat');
  const talking = g.chat && g.alive && g.status === 'active' && ['day', 'vote'].includes(g.phase);
  const view = people || scene; // qayta qoʻyilmaydigan manzara
  const parts = [...(g.status === 'done' ? [] : [steps]), ...(people ? [head, view, acts, mine, log] : [view, head, grid, mine, log, acts])];
  if (talking && old) {
    for (const el of [...root.children]) if (el !== old && el !== view) el.remove();
    if (view.parentNode !== root) old.before(view);
    view.before(...parts.slice(0, parts.indexOf(view)));
    old.before(...parts.slice(parts.indexOf(view) + 1));
  } else {
    // Shahar joyidan qimirlamaydi: qayta qo'yilsa, harakati boshidan ketardi.
    for (const el of [...root.children]) if (el !== view) el.remove();
    if (view.parentNode !== root) root.append(view);
    view.before(...parts.slice(0, parts.indexOf(view)));
    root.append(...parts.slice(parts.indexOf(view) + 1), ...(talking ? [form(ui)] : []));
  }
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

// Hamma bitta stolda: kechasi uxlaydi, kunduzi gaplashadi, ovoz berganda qoʻli bilan koʻrsatadi.
// Kim kechasi nima qilgani koʻrsatilmaydi. null - 3D yoʻq, avvalgi rasmli joylar chiqadi.
function table(g, ui, boxes, night) {
  if (hall?.id !== g.id) hall = { id: g.id, el: gathering('mafiya', g.size - 1, () => hall.ui.redraw(), [city(true, false), city(false)]) };
  const order = ui.others();
  Object.assign(hall, { order, ui });
  hall.el.show(order.map((i) => {
    const s = g.seats[i];
    const data = { girl: s.figure === 'f', seat: i, tag: boxes[i], gone: !s.alive, hat: s.role === 'm', pose: '' };
    if (g.status === 'done') return { ...data, gone: false, at: null, pose: (s.role === 'm') === (g.side === 'm') ? 'shod' : 'xafa' };
    if (night) return { ...data, pose: 'uxla' };
    if (typeof s.vote === 'number') return { ...data, pose: 'ovoz', at: place(s.vote) };
    if (g.phase === 'vote') return { ...data, pose: 'oyla' };
    return data;
  }), night);
  if (!hall.el.on) return null;
  boxes[g.me].classList.add('dv-me');
  hall.el.querySelector('.dv-me')?.remove();
  hall.el.append(boxes[g.me]);
  return hall.el;
}
