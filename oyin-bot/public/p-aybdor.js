// "Kim aybdor?" ekrani: voqea, gumondorlar, guvohlarga savol, ayblash.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { face } from './yuz.js';

export const quiet = true;
export const clock = true;
const WOMEN = ['Nodira', 'Sevara', 'Kamola', 'Zilola', 'Feruza', 'Malika', 'Shahlo', 'Dildora', 'Lola', 'Umida', 'Nargiza', 'Barno'];
const MEN = ['Jasur', 'Bobur', 'Sardor', 'Rustam', 'Otabek', 'Akmal', 'Farhod', 'Temur', 'Sherzod', 'Anvar', 'Ulugʻbek', 'Doniyor'];
// [belgi, nima bo'ldi, oxirida ma'lum bo'lgan sabab]
const STORIES = [
  ['📿', 'Toʻyda kelinning marjoni yoʻqoldi', 'Zanjiri uzilgan ekan, yashirincha tuzattirib kelibdi.'],
  ['🎂', 'Tugʻilgan kun torti yarimta boʻlib qoldi', '«Faqat tatib koʻrmoqchi edim» deydi, lablarida krem.'],
  ['💌', 'Kimdir imzosiz sevgi xati qoldirdi', 'Uch oydan beri aytolmay yurgan ekan.'],
  ['🐈', 'Qoʻshnining mushugi gʻoyib boʻldi', 'Mushuk oʻzi ergashib borgan, endi ketgisi yoʻq.'],
  ['📖', 'Buvimning retsept daftari yoʻq', 'Somsa sirini bilmoqchi boʻlgan ekan.'],
  ['💐', 'Hovlidagi barcha atirgullar uzilgan', 'Onasiga guldasta yigʻibdi. Endi yangi koʻchat ekadi.'],
  ['🔑', 'Teatr sahnasining kaliti yoʻqoldi', 'Kechasi yolgʻiz oʻzi qoʻshiq mashq qilgan ekan.'],
  ['🖼️', 'Koʻrgazmadagi rasmga moʻylov chizilgan', '«Shunday chiroyliroq» deb turibdi.'],
  ['💍', 'Uzuk qahvaxonada yoʻqoldi', 'Topib olib, egasini qidirib yurgan ekan.'],
  ['🍯', 'Bozordagi eng zoʻr asal gʻoyib boʻldi', 'Tomogʻi ogʻrigan singlisiga olgan, puli keyin deb qoʻygan.'],
];
const ASK = ['Uzun soch?', 'Qora soch?', 'Sariq soch?', 'Malla soch?', 'Koʻzoynak?', 'Shlyapa?', 'Koʻk kiyim?', 'Yashil kiyim?', 'Sariq kiyim?', 'Sharf?'];
let my = { at: '' };

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.found && !was.found) {
    sound('coin');
    buzz('win');
  } else if (g.phase === 'show' && was.phase === 'ask') sound(g.found ? 'pop' : 'miss');
  else if (g.wrong.length > was.wrong.length) {
    sound('miss');
    buzz('loss');
  } else if (g.asked.length > was.asked.length) sound('check');
  else if (was.phase !== g.phase) sound('pop');
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
}

export function render(root, g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const show = g.phase === 'show';
  const top = make('div', `seats n${g.size} quiz-seats`);
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    if (!done) body.append(ui.text('small', '', s.found ? `+${s.gain || ''} topdi` : `❓${s.asked}${s.wrong ? ` ✖️${s.wrong}` : ''}`));
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.found ? '✅' : show ? '❌' : '🔎', body, on: false });
  }));
  if (my.at !== `${g.id}${g.q}`) my = { at: `${g.id}${g.q}`, out: new Set(), wrong: 0 };
  for (const k of g.wrong) if (!my.out.has(k) && g.wrong.length > my.wrong) my.out.add(k);
  my.wrong = g.wrong.length;

  const [icon, title, end] = STORIES[g.story];
  const nameOf = (k) => (g.faces[k][0] === '1' ? WOMEN : MEN)[g.names[k]];
  const head = make('div', 'theme case');
  const say = make('span');
  say.append(ui.text('small', '', `${g.q + 1} / ${g.total}-ish${show ? '' : ui.others().map((i) => ` · ${ui.short(i)} ${g.seats[i].found ? '✅' : `❓${g.seats[i].asked}`}`).join('')}`), ui.text('strong', '', title));
  head.append(ui.text('b', '', icon), say, make('span', 'quiz-time', '<i></i>'));

  if (show) {
    const card = make('div', 'quiz-card solved', face(g.faces[g.guilty], nameOf(g.guilty)));
    card.append(ui.text('h3', '', `Aybdor: ${nameOf(g.guilty)}`), ui.text('p', '', end));
    const foot = done ? `${hint(g, ui).replace(/[^!]$/, '$&.')} Ochgan ishlaringiz: ${g.seats[g.me].right} / ${g.total}` : g.found ? `Topdingiz! +${g.seats[g.me].gain}` : 'Bu safar aybdor qochib qoldi';
    return root.replaceChildren(top, head, card, ui.text('p', 'quiz-foot', foot));
  }

  const rest = g.faces.map((_, k) => k).filter((k) => !my.out.has(k));
  const grid = make('div', 'suspects');
  grid.append(...g.faces.map((code, k) => {
    const out = my.out.has(k);
    const b = button(`suspect${out ? ' ruled' : ''}${g.found && !out && rest.length === 1 ? ' got' : ''}`, face(code, nameOf(k)), g.mine && !g.wrong.includes(k) && (() => {
      if (out) my.out.delete(k);
      else if (rest.length > 1) my.out.add(k);
      sound('card');
      ui.redraw();
    }), `${nameOf(k)}${out ? ', oʻchirilgan' : ''}`);
    b.append(ui.text('span', '', nameOf(k)));
    return b;
  }));
  const asks = make('div', 'asks');
  const known = new Map(g.asked);
  asks.append(...ASK.map((q, k) => {
    const b = button(`ask${known.has(k) ? (known.get(k) ? ' yes' : ' no') : ''}`, '', g.mine && !known.has(k) && (() => ui.play(`q${k}`)), q);
    b.append(ui.text('span', '', q), ui.text('b', '', known.has(k) ? (known.get(k) ? '✅' : '❌') : ''));
    if (known.has(k)) b.ariaLabel = `${q} ${known.get(k) ? 'Ha' : 'Yoʻq'}`;
    return b;
  }));
  const last = rest.length === 1;
  const act = button('act serve accuse', g.found ? '✅ Topdingiz! Qolganlarni kutyapmiz...' : last ? `🚨 Aybdor - ${nameOf(rest[0])}!` : `${rest.length} ta gumondor. Mos emasini oʻchiring`, last && g.mine && (() => ui.play(`a${rest[0]}`)));
  root.replaceChildren(head, grid, act, asks, ui.text('p', 'quiz-foot', 'Har savol -10, xato ayblov -30 ochko'));
}
