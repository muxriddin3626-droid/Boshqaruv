// Shirinliklar va tort rasmlari (Shirinliklar jangi, Tort ustasi).
export const HUE = [['#ff8fb4', '#e11d5a'], ['#fff07a', '#f0a800'], ['#a6f08a', '#1fa038'], ['#8fdcff', '#1674e0'], ['#d9a8ff', '#8130d8'], ['#ffc08a', '#f0650e']];
export const SHAPE = [
  'M50 87C8 58 10 20 34 18c9 0 14 6 16 11 2-5 7-11 16-11 24 2 26 40-16 69z',
  'M50 9l12 25 28 4-20 20 5 28-25-13-25 13 5-28L10 38l28-4z',
  'M50 12a38 38 0 1 0 .1 0z',
  'M50 8l36 42-36 42-36-42z',
  'M50 10c13 0 17 11 14 19 8-5 21-1 22 11s-9 17-17 16c5 7 3 20-8 23s-17-6-17-12c0 6-7 14-17 11s-12-16-6-22c-8 2-18-4-17-16s14-16 22-11c-2-8 11-19 24-19z',
  'M27 30h46q9 0 9 9v22q0 9-9 9H27q-9 0-9-9V39q0-9 9-9z',
];
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${HUE.map(([a, b], k) => `<radialGradient id="cn${k}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('')}</defs></svg>`;
const NAMES = ['yurakcha', 'yulduz', 'yalpiz', 'olmos', 'gul', 'konfet'];
export const candyName = (c) => (c === '*' ? 'kamalak shar' : NAMES[c[0]]);

export function candy(c) {
  if (c === '*') {
    const dots = Array.from({ length: 14 }, (_, k) => [50 + Math.cos(k * 2.4) * (8 + k * 1.9), 50 + Math.sin(k * 2.4) * (8 + k * 1.9), HUE[k % 6][k % 2]]);
    return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="41" fill="#4a2413"/><circle cx="50" cy="48" r="38" fill="#6d3a20"/>${dots.map(([x, y, f]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${f}"/>`).join('')}<ellipse cx="38" cy="28" rx="13" ry="6" fill="#fff" opacity=".45" transform="rotate(-25 38 28)"/></svg>`;
  }
  const k = Number(c[0]);
  const p = c[1];
  const wings = k === 5 ? `<path d="M20 50L3 30q-3 20 0 40zM80 50l17-20q3 20 0 40z" fill="url(#cn5)" stroke="${HUE[5][1]}" stroke-width="3" stroke-linejoin="round"/>` : '';
  const inner = k === 2 ? '<path d="M50 50c0-16 18-22 26-10M50 50c14 8 12 26-2 32M50 50c-14 8-30-2-28-18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>'
    : k === 3 ? '<path d="M50 8L36 50l14 42 14-42zM14 50h72" fill="none" stroke="#fff" stroke-width="2.5" opacity=".5"/>'
      : k === 4 ? '<circle cx="50" cy="48" r="11" fill="#ffe26b"/>' : k === 5 ? '<path d="M34 30v40M50 30v40M66 30v40" stroke="#fff" stroke-width="6" opacity=".6"/>' : '';
  const stripes = p === 'h' ? '<path d="M25 37h50M20 50h60M25 63h50" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".95"/><path d="M9 50H3m94 0h-6" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'
    : p === 'v' ? '<path d="M37 25v50M50 20v60M63 25v50" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".95"/>' : '';
  const bomb = p === 'b' ? `<rect x="7" y="7" width="86" height="86" rx="22" fill="${HUE[k][0]}" stroke="#fff" stroke-width="6" stroke-dasharray="12 8"/>` : '';
  const body = `<g${p === 'b' ? ' transform="translate(13 13) scale(.74)"' : ''}>${wings}<path d="${SHAPE[k]}" fill="url(#cn${k})" stroke="${HUE[k][1]}" stroke-width="3" stroke-linejoin="round"/>${inner}<ellipse cx="36" cy="33" rx="10" ry="5.5" fill="#fff" opacity=".65" transform="rotate(-32 36 33)"/></g>`;
  return `<svg viewBox="0 0 100 100">${bomb}${body}${stripes}</svg>`;
}

// ---------- Tort ----------
export const FLAVORS = [['Shokolad', '#6f4027'], ['Qulupnay', '#ff8fb1'], ['Vanil', '#fff0bf'], ['Pista', '#a5d46a'], ['Chernika', '#8a78ea'], ['Karamel', '#e79a45']];
export const CREAMS = [['Kremsiz', ''], ['Oq krem', '#ffffff'], ['Shokoladli krem', '#4a2616'], ['Pushti krem', '#ff5d95'], ['Zangori krem', '#5fc8f0']];
export const TOPS = [['Olcha', '🍒'], ['Qulupnay', '🍓'], ['Gul', '🌸'], ['Yurakcha', '💖'], ['Shokolad', '🍫'], ['Yulduz', '⭐️']];
const FLAME = ['#ff6fa5', '#3d8bfd', '#16b5a3', '#9b5de5', '#ff8a3c'];
const dark = { '#6f4027': '#4d2a18', '#ff8fb1': '#e2688e', '#fff0bf': '#e9d08a', '#a5d46a': '#7fb343', '#8a78ea': '#6552c6', '#e79a45': '#c1742a' };

// Tugallanmagan tort: qavatlari bo'sh yoki bezagi tanlanmagan ('-') bo'lishi mumkin.
export function cake(text, label = 'Tort') {
  const [layers, cream, top, candles] = text.split('.');
  const H = 26;
  const width = (k) => 138 - k * 11;
  const base = 184;
  let out = '<ellipse cx="100" cy="188" rx="86" ry="11" fill="#fff"/><ellipse cx="100" cy="186" rx="86" ry="10" fill="#e9e2f5"/><path d="M86 192h28l8 18H78z" fill="#fff"/><ellipse cx="100" cy="211" rx="34" ry="5" fill="#fff"/>';
  [...layers].forEach((c, k) => {
    const [w, y, fill] = [width(k), base - (k + 1) * H, FLAVORS[c][1]];
    const x = 100 - w / 2;
    out += `<g class="lay"><path d="M${x} ${y + 5}v${H - 5}q0 7 ${w / 2} 7t${w / 2}-7v-${H - 5}z" fill="${fill}"/><path d="M${x} ${y + H - 5}q0 7 ${w / 2} 7t${w / 2}-7v5q0 7-${w / 2} 7t-${w / 2}-7z" fill="${dark[fill]}"/><ellipse cx="100" cy="${y + 5}" rx="${w / 2}" ry="7" fill="${fill}"/><ellipse cx="100" cy="${y + 5}" rx="${w / 2}" ry="7" fill="#fff" opacity=".28"/></g>`;
  });
  const n = layers.length;
  if (!n) return `<svg viewBox="0 0 200 218" role="img" aria-label="${label}">${out}</svg>`;
  const w = width(n - 1);
  const y = base - n * H + 5;
  const x = 100 - w / 2;
  if (Number(cream)) {
    const drops = 7;
    const s = w / drops;
    let d = `M${x} ${y}`;
    for (let k = 0; k < drops; k++) d += `v${[12, 7, 15, 9, 14, 8, 12][k]}q0 6 ${s / 2} 6t${s / 2}-6v-${[12, 7, 15, 9, 14, 8, 12][k] - 2}`;
    out += `<path d="${d}V${y}z" fill="${CREAMS[cream][1]}"/><ellipse cx="100" cy="${y}" rx="${w / 2}" ry="8" fill="${CREAMS[cream][1]}"/><ellipse cx="88" cy="${y - 2}" rx="${w / 4}" ry="3" fill="#fff" opacity=".45"/>`;
  }
  const c = Number(candles) || 0;
  for (let k = 0; k < c; k++) {
    // Shamlar bezakning ikki yonida turadi.
    const cx = 100 + (k % 2 ? 1 : -1) * (19 + Math.floor(k / 2) * 11);
    out += `<g><rect x="${cx - 2.5}" y="${y - 24}" width="5" height="24" rx="1.5" fill="${FLAME[k]}"/><path d="M${cx} ${y - 38}q6 8 0 13-6-5 0-13z" fill="#ffb020"/><circle cx="${cx}" cy="${y - 28}" r="1.7" fill="#fff3b0"/></g>`;
  }
  if (TOPS[top]) out += `<text x="100" y="${y + 2}" text-anchor="middle" font-size="25">${TOPS[top][1]}</text>`;
  return `<svg viewBox="0 0 200 218" role="img" aria-label="${label}">${out}</svg>`;
}
