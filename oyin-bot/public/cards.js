// O'zimiz chizgan kartalar, domino toshlari va kemalar (SVG). Tashqi rasm ishlatilmaydi.
const SHAPE = {
  h: '<path d="M12 21C5 15 2 11.5 2 7.5A5.3 5.3 0 0 1 12 5a5.3 5.3 0 0 1 10 2.5C22 11.5 19 15 12 21z"/>',
  d: '<path d="M12 1.5C14 5.5 17 9 20.5 12 17 15 14 18.5 12 22.5 10 18.5 7 15 3.5 12 7 9 10 5.5 12 1.5z"/>',
  s: '<path d="M12 2c4.5 5 10 8.2 10 12.8a4.7 4.7 0 0 1-8.6 2.7c.2 2 .9 3.5 2.6 4.5H8c1.7-1 2.4-2.5 2.6-4.5A4.7 4.7 0 0 1 2 14.8C2 10.2 7.5 7 12 2z"/>',
  c: '<path d="M12 1.8a5 5 0 0 1 4.3 7.5 4.9 4.9 0 1 1-2.9 8.3c.2 2 .9 3.4 2.6 4.4H8c1.7-1 2.4-2.4 2.6-4.4a4.9 4.9 0 1 1-2.9-8.3A5 5 0 0 1 12 1.8z"/>',
};
const suitAt = (s, x, y, size, extra = '') => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})" ${extra}>${SHAPE[s]}</g>`;
export const suitIcon = (s) => `<svg viewBox="0 0 24 24" class="suit ${isRed(s) ? 'red' : 'black'}" aria-hidden="true">${SHAPE[s]}</svg>`;
export const isRed = (s) => s === 'h' || s === 'd';

// Qirol, malika va valet: 100x142 kartaning markazida.
function court(rank, s) {
  const [robe, dark, trim] = isRed(s) ? ['#d1263b', '#8f1326', '#f6c445'] : ['#2f4fa8', '#1b2f6e', '#f6c445'];
  const hair = { K: '#8a5a2b', Q: '#c9822b', J: '#5b3a1e' }[rank];
  const body = `<path d="M14 142c1-27 14-38 41-38s40 11 41 38z" fill="${robe}"/><path d="M42 105l13 37 13-37z" fill="#fff"/><path d="M39 105l16 37h-9L31 108zM71 105l-16 37h9l15-34z" fill="${trim}"/>
    <path d="M22 142c0-9 2-17 6-24M88 142c0-9-2-17-6-24" stroke="${dark}" stroke-width="3" fill="none"/>${suitAt(s, 55, 128, 13, `fill="${dark}"`)}`;
  const face = '<path d="M39 68c0-15 32-15 32 0v14c0 12-8 20-16 20s-16-8-16-20z" fill="#ffdcb8"/><circle cx="48" cy="79" r="2.3" fill="#2a2a33"/><circle cx="62" cy="79" r="2.3" fill="#2a2a33"/><path d="M44 73.5q4-2.5 7 0M59 73.5q4-2.5 7 0" stroke="#5a3a20" stroke-width="1.8" fill="none"/><path d="M55 80v6h-2.5" stroke="#d79b6d" stroke-width="1.6" fill="none"/>';
  const lips = '<path d="M50.5 92q4.5 3 9 0" stroke="#c03946" stroke-width="2.2" fill="none"/>';
  if (rank === 'K') {
    return `${body}<path d="M34 66h42v24c-2 4-4 3-5 0V70H39v20c-1 3-3 4-5 0z" fill="${hair}"/>${face}
      <path d="M39 84c5 6 10 2 16 2s11 4 16-2c1 16-6 27-16 29-10-2-17-13-16-29z" fill="${hair}"/><path d="M50 93.5q5 2.5 10 0" stroke="#fff" stroke-width="2" fill="none"/>
      <path d="M33 66V42l11 11 11-17 11 17 11-11v24z" fill="${trim}" stroke="#b98412" stroke-width="1.5"/><path d="M33 60h44v7H33z" fill="${robe}"/><circle cx="55" cy="35" r="4" fill="${robe}"/><circle cx="33" cy="41" r="3.2" fill="${robe}"/><circle cx="77" cy="41" r="3.2" fill="${robe}"/>`;
  }
  if (rank === 'Q') {
    return `<path d="M33 74c0-28 44-28 44 0 0 18 9 26 5 42H28c-4-16 5-24 5-42z" fill="${hair}"/>${body}${face}${lips}
      <path d="M38 77c2-14 14-14 17-17 3 3 15 3 17 17 4-26-38-26-34 0z" fill="${hair}"/>
      <path d="M36 60l-1-15 9 8 11-14 11 14 9-8-1 15q-19-8-38 0z" fill="${trim}" stroke="#b98412" stroke-width="1.5"/><circle cx="55" cy="39" r="3.5" fill="#fff"/><circle cx="35" cy="45" r="2.6" fill="#fff"/><circle cx="75" cy="45" r="2.6" fill="#fff"/>
      <circle cx="40" cy="90" r="2.4" fill="${trim}"/><circle cx="70" cy="90" r="2.4" fill="${trim}"/><path d="M44 105q11 9 22 0" stroke="${trim}" stroke-width="3" fill="none" stroke-dasharray="3 2"/>`;
  }
  return `${body}<path d="M35 66h40v22c-2 9-5 8-6 1V72H41v17c-1 7-4 8-6-1z" fill="${hair}"/>${face}${lips}
    <path d="M31 65c-1-17 10-23 25-23s25 8 23 23q-24-9-48 0z" fill="${robe}"/><path d="M31 65q24-9 48 0v5q-24-8-48 0z" fill="${trim}"/>
    <path d="M72 50c4-14 14-20 21-17-1 10-8 18-19 21z" fill="#fff" stroke="${dark}" stroke-width="1.5"/><path d="M74 52q8-6 15-16" stroke="${dark}" stroke-width="1.3" fill="none"/>`;
}

const memo = new Map();
export function cardFace(card) {
  if (memo.has(card)) return memo.get(card);
  const [r, s] = card;
  const ink = isRed(s) ? '#cf1f36' : '#1d2230';
  const label = r === 'T' ? '10' : r;
  let art;
  if ('JQK'.includes(r)) art = court(r, s);
  else if (r === 'A') art = `<circle cx="58" cy="90" r="37" fill="none" stroke="${ink}" stroke-width="1.5" stroke-dasharray="2 4" opacity=".6"/>${suitAt(s, 58, 90, 56, `fill="${ink}"`)}`;
  else art = suitAt(s, 63, 98, 58, `fill="${ink}"`);
  const res = `<svg viewBox="0 0 100 142" aria-hidden="true">${art}
    <text x="${r === 'T' ? 23 : 19}" y="36" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${r === 'T' ? 34 : 38}" letter-spacing="${r === 'T' ? -3 : 0}" fill="${ink}">${label}</text>${suitAt(s, 19, 53, 23, `fill="${ink}"`)}</svg>`;
  memo.set(card, res);
  return res;
}

// ---------- Domino ----------

const DOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const dots = (n, x, y, turned) => DOTS[n].map((d) => {
  const [a, b] = [(d % 3) - 1, Math.floor(d / 3) - 1];
  const [dx, dy] = turned ? [b, a] : [a, b];
  return `<circle cx="${x + dx * 5.2}" cy="${y + dy * 5.2}" r="2.15"/>`;
}).join('');

// (x, y) - chap yuqori burchak, birligi 10; tik yoki yotiq tosh.
export function tileShape(t, x, y, flat, cls = '') {
  const [w, h] = flat ? [40, 20] : [20, 40];
  const [x2, y2] = flat ? [x + 30, y + 10] : [x + 10, y + 30];
  return `<g class="bone ${cls}"><rect x="${x + 0.6}" y="${y + 1.6}" width="${w - 1.2}" height="${h - 1.2}" rx="3.5" class="edge"/><rect x="${x + 0.6}" y="${y + 0.4}" width="${w - 1.2}" height="${h - 1.2}" rx="3.5" class="ivory"/>
    ${flat ? `<path d="M${x + 20} ${y + 3.5}v13" class="cut"/>` : `<path d="M${x + 3.5} ${y + 20}h13" class="cut"/>`}<circle cx="${x + w / 2}" cy="${y + h / 2}" r="1.5" class="pin"/>${dots(t[0], x + 10, y + 10, flat)}${dots(t[1], x2, y2, flat)}</g>`;
}
export const tileFace = (t) => `<svg viewBox="0 0 20 40.5" aria-hidden="true">${tileShape(t, 0, 0, false)}</svg>`;

// Zanjir: birinchi tosh o'rtada, o'ng uchi pastga, chap uchi tepaga ilon bo'lib buriladi.
const LIMIT = 140;
function walk(tiles, startX) {
  const res = [];
  let [px, py] = [startX, 0];
  let [dx, dy] = [1, 0];
  let side = 1; // qaysi tomonga ketyapti: o'ng yoki chap
  let fallen = 0;
  for (const t of tiles) {
    const double = t[0] === t[1];
    if (!double && dy === 0 && px * side + 40 > LIMIT) {
      [px, py, dx, dy, fallen] = [px + side * 10, py - 10, 0, 1, 0];
    } else if (!double && dy === 1 && fallen >= 50) {
      side = -side;
      [px, py, dx, dy] = [px - side * 10, py + 10, side, 0];
    }
    const [len, wide] = double ? [20, 40] : [40, 20];
    const [ex, ey] = [px + dx * len, py + dy * len];
    const flat = double ? dy === 1 : dy === 0;
    res.push({
      // Teskari yo'nalishda tosh yarmlari almashadi.
      t: dx < 0 ? t[1] + t[0] : t, flat,
      x: dy ? px - wide / 2 : Math.min(px, ex), y: dy ? py : py - wide / 2,
    });
    [px, py] = [ex, ey];
    fallen += len;
  }
  return res;
}

export function chainSvg(chain, start, lastIndex) {
  const first = chain[start];
  const double = first[0] === first[1];
  const w = double ? 20 : 40;
  const right = walk(chain.slice(start + 1), w / 2);
  // Chap tomon - o'ng tomonning 180 gradusga burilgani.
  const left = walk(chain.slice(0, start).reverse().map((t) => t[1] + t[0]), w / 2)
    .map((p) => ({ t: p.t[1] + p.t[0], flat: p.flat, x: -p.x - (p.flat ? 40 : 20), y: -p.y - (p.flat ? 20 : 40) }));
  const all = [...left.reverse(), { t: first, flat: !double, x: -w / 2, y: double ? -20 : -10 }, ...right];
  const xs = all.flatMap((p) => [p.x, p.x + (p.flat ? 40 : 20)]);
  const ys = all.flatMap((p) => [p.y, p.y + (p.flat ? 20 : 40)]);
  // Kam tosh bo'lganda haddan tashqari kattalashmasin.
  const [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const [vw, vh] = [Math.max(250, Math.max(...xs) - Math.min(...xs) + 8), Math.max(130, Math.max(...ys) - Math.min(...ys) + 8)];
  return `<svg viewBox="${cx - vw / 2} ${cy - vh / 2} ${vw} ${vh}" role="img" aria-label="Stolda ${chain.length} ta tosh">${all.map((p, i) => tileShape(p.t, p.x, p.y, p.flat, i === lastIndex ? 'new' : '')).join('')}</svg>`;
}

// ---------- Kemalar ----------

export function shipSvg(len, vertical, sunk) {
  const L = len * 30;
  const guns = Array.from({ length: len }, (_, i) => {
    const x = i * 30 + 15;
    if (len > 2 && i === Math.floor(len / 2)) return `<rect x="${x - 9}" y="9" width="18" height="12" rx="3" class="deck2"/><circle cx="${x}" cy="15" r="3.5" class="top"/>`;
    return `<circle cx="${x}" cy="15" r="4.8" class="deck2"/><path d="M${x} 15h${len === 1 ? 7 : 10}" class="gun"/>`;
  }).join('');
  const hull = len === 1 ? 'M4 15C4 7 12 6 16 6s10 5 11 9c-1 4-7 9-11 9S4 23 4 15z' : `M3 9q0-4 5-4h${L - 26}q12 2 17 10-5 8-17 10H8q-5 0-5-4z`;
  const inner = `<path d="${hull}" class="hull"/>${guns}`;
  return `<svg viewBox="0 0 ${vertical ? `30 ${L}` : `${L} 30`}" class="boat${sunk ? ' down' : ''}" aria-hidden="true">${vertical ? `<g transform="translate(30 0) rotate(90)">${inner}</g>` : inner}</svg>`;
}
