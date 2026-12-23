// Shaxmat donalari (45x45). Rang CSS orqali beriladi: --fill va --line.
const BASE = '<path d="M10 39h25v-4c-3-2-4-4-5-6H15c-1 2-2 4-5 6z"/>';
const SHAPES = {
  p: '<path d="M12 39h21c0-6-4-8-7-13h2v-3h-2a7 7 0 1 0-7 0h-2v3h2c-3 5-7 7-7 13z"/>',
  r: '<path d="M11 8h5v4h4V8h5v4h4V8h5v9l-4 3v9H15v-9l-4-3z"/><path d="M15 20h15"/>' + BASE,
  n: '<path d="M14 30c0-7 7-9 8-14-4 3-8 3-10 7l-4-3c1-6 5-11 11-12l1-4 4 4c9 1 13 11 11 22z"/><circle cx="19" cy="13" r="1.3" class="dot"/>' + BASE,
  b: '<circle cx="22.5" cy="7.5" r="2.5"/><path d="M16 30c1-3 1-4-1-7-2-6 4-10 7.5-13 3.5 3 9.5 7 7.5 13-2 3-2 4-1 7z"/><path d="M22.5 15v8M19 19h7"/>' + BASE,
  q: '<path d="M14 30 8 13l8 7 1-12 5.5 11L28 8l1 12 8-7-6 17z"/><circle cx="8" cy="12" r="2.2"/><circle cx="17" cy="7.5" r="2.2"/><circle cx="28" cy="7.5" r="2.2"/><circle cx="37" cy="12" r="2.2"/>' + BASE,
  k: '<path d="M22.5 4v9M18.5 7.5h8"/><path d="M15 30C8 26 7 17 14 15c4-1 7 1 8.5 4 1.5-3 4.5-5 8.5-4 7 2 6 11-1 15z"/><path d="M22.5 19v-3c-3-4 3-4 0 0"/>' + BASE,
  m: '<circle cx="22.5" cy="22.5" r="17"/><circle cx="22.5" cy="22.5" r="11" class="ring"/>',
  d: '<circle cx="22.5" cy="22.5" r="17"/><path d="m13 29-2-13 6 5 5.5-8 5.5 8 6-5-2 13z" class="crown"/>',
};

export const svg = (piece) =>
  `<svg viewBox="0 0 45 45" class="pc ${piece[0] === 'w' ? 'pw' : 'pb'}" aria-hidden="true">${SHAPES[piece[1]]}</svg>`;
