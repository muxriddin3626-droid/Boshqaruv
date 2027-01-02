// Shaxmat va shashka toshlari (45x45). Hajm beradigan ranglar (gradient) sahifaga bir marta qoʻyiladi.
const BASE = '<path d="M10 39h25v-4c-3-2-4-4-5-6H15c-1 2-2 4-5 6z"/>';
const SHAPES = {
  p: '<path d="M12 39h21c0-6-4-8-7-13h2v-3h-2a7 7 0 1 0-7 0h-2v3h2c-3 5-7 7-7 13z"/>',
  r: '<path d="M11 8h5v4h4V8h5v4h4V8h5v9l-4 3v9H15v-9l-4-3z"/><path d="M15 20h15"/>' + BASE,
  n: '<path d="M14 30c0-7 7-9 8-14-4 3-8 3-10 7l-4-3c1-6 5-11 11-12l1-4 4 4c9 1 13 11 11 22z"/><circle cx="19" cy="13" r="1.3" class="dot"/>' + BASE,
  b: '<circle cx="22.5" cy="7.5" r="2.5"/><path d="M16 30c1-3 1-4-1-7-2-6 4-10 7.5-13 3.5 3 9.5 7 7.5 13-2 3-2 4-1 7z"/><path d="M22.5 15v8M19 19h7"/>' + BASE,
  q: '<path d="M14 30 8 13l8 7 1-12 5.5 11L28 8l1 12 8-7-6 17z"/><circle cx="8" cy="12" r="2.2"/><circle cx="17" cy="7.5" r="2.2"/><circle cx="28" cy="7.5" r="2.2"/><circle cx="37" cy="12" r="2.2"/>' + BASE,
  k: '<path d="M22.5 4v9M18.5 7.5h8"/><path d="M15 30C8 26 7 17 14 15c4-1 7 1 8.5 4 1.5-3 4.5-5 8.5-4 7 2 6 11-1 15z"/><path d="M22.5 19v-3c-3-4 3-4 0 0"/>' + BASE,
};

// Rasm qo'ymaganlar uchun: odamcha (m) va qizcha (f).
const FIGURES = {
  m: '<rect width="48" height="48" fill="#bcdcf5"/><path d="M6 50c0-12 8-17 18-17s18 5 18 17z" fill="#2f6fb3"/><path d="M20 28h8v7a4 4 0 0 1-8 0z" fill="#e8b48c"/><circle cx="24" cy="20" r="10" fill="#f3c9a5"/><path d="M13.5 19C12 8 19 6 25 6c7 0 11 5 9.5 13-1-4-3-6-5-7-4 2-10 2-13 1-1.5 1-2.5 3-3 6z" fill="#4a3021"/>',
  f: '<rect width="48" height="48" fill="#fbd3e0"/><path d="M24 5c-10 0-14 8-13 17 .5 6-1 11-3 14h32c-2-3-3.5-8-3-14 1-9-3-17-13-17z" fill="#5b3420"/><path d="M6 50c0-11 8-15 18-15s18 4 18 15z" fill="#d9487d"/><path d="M20 28h8v8a4 4 0 0 1-8 0z" fill="#e8b48c"/><circle cx="24" cy="20" r="9.5" fill="#f8d2b3"/><path d="M14 20c0-8 5-11 10-11s10 3 10 11c-3-1-6-3-8-6-3 3-7 5-12 6z" fill="#5b3420"/><path d="m31 7 6-3v7zM31 7l-6-3v7z" fill="#e53970"/><circle cx="31" cy="7.5" r="1.8" fill="#fff"/>',
};
const FACE = '<circle cx="20.5" cy="21" r="1.3" fill="#333"/><circle cx="27.5" cy="21" r="1.3" fill="#333"/><path d="M21 25c2 2 4 2 6 0" fill="none" stroke="#a5483a" stroke-width="1.3" stroke-linecap="round"/>';
export const figure = (kind) => `<svg viewBox="0 0 48 48" aria-hidden="true">${FIGURES[kind]}${FACE}</svg>`;

const stops = (id, ...colors) => `id="${id}">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}`;
const PAINT = [['pcw', '#fffef9', '#f4e8cd', '#c9ad7c'], ['pcb', '#6d6678', '#35303d', '#121016'], ['pcg', '#fff0a8', '#f7bd2f', '#b87408']]
  .map((x) => `<linearGradient x1=".2" y1="0" x2=".75" y2="1" ${stops(...x)}</linearGradient>`).join('')
  // Tosh ichidagi chuqurcha: yorugʻlik teskari tomondan tushadi.
  + [['pcwi', '#cfb588', '#f7eedb'], ['pcbi', '#0d0b11', '#4f4959']].map((x) => `<linearGradient x1=".2" y1="0" x2=".7" y2="1" ${stops(...x)}</linearGradient>`).join('');
globalThis.document?.body?.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${PAINT}</defs></svg>`);

// Shashka toshi: chetida tishlari, oʻrtasida chuqurchasi bor.
const disc = (c, king) => {
  const [rim, line] = c === 'w' ? ['#8f7443', '#a88d5b'] : ['#08070a', '#8b8496'];
  return `<circle cx="22.5" cy="24" r="18.4" fill="${rim}"/><circle cx="22.5" cy="22" r="18.2" fill="url(#pc${c})" stroke="${rim}" stroke-width=".9"/>`
    + `<circle cx="22.5" cy="22" r="16" fill="none" stroke="${line}" stroke-width="1.7" stroke-dasharray="1.6 2.6" opacity=".75"/>`
    + `<circle cx="22.5" cy="22" r="12.6" fill="url(#pc${c}i)" stroke="${line}" stroke-width=".7"/>`
    + (king ? '<path d="m12.8 28.6-1.7-12.2 6 4.7 5.4-8.3 5.4 8.3 6-4.7-1.7 12.2q-9.7 2.6-19.4 0z" fill="url(#pcg)" stroke="#6b4204" stroke-width="1.1" stroke-linejoin="round"/><circle cx="22.5" cy="24.3" r="1.7" fill="#e5344a"/>'
      : `<circle cx="22.5" cy="22" r="7.4" fill="url(#pc${c})" stroke="${line}" stroke-width=".5"/>`);
};

export const svg = ([c, kind]) =>
  `<svg viewBox="0 0 45 45" class="pc ${c === 'w' ? 'pw' : 'pb'}" aria-hidden="true">${kind === 'm' || kind === 'd' ? disc(c, kind === 'd') : `<g class="rim">${SHAPES[kind]}</g>${SHAPES[kind]}`}</svg>`;
