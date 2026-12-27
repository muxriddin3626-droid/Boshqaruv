// "Bizning uyimiz" rasmlari: uyning har bir narsasi va sevgi daraxti (SVG).
const C = {
  devor: ['#ffe3c2', '#ffd0dc', '#cfe6ff', '#d9f0cf'], yolak: ['#d9c2a3', '#c9ced8', '#e8b9a0', '#f2dfb8'], panjara: ['#ffffff', '#c98f5a', '#ffc2d6', '#a9c8f0'],
  tom: ['#d9534a', '#4f74c9', '#8a5bc4', '#3f9a72'], eshik: ['#9a5a2e', '#d6457e', '#2f7fb8', '#3f8f5b'], deraza: ['#ffffff', '#a8683a', '#ff9dbd', '#5f86d6'],
  mori: ['#b5654a', '#8d94a5', '#e0a07c', '#c9709a'], deraza2: ['#ffffff', '#a8683a', '#ff9dbd', '#5f86d6'], ayvon: ['#ffffff', '#b9793e', '#ffb3cb', '#9fc0ee'],
  chiroq: ['#3d4460', '#8a5a2c', '#c04b7c', '#2f7f6a'], olma: ['#e8394a', '#ffc53d', '#8fce3f', '#ff8fb1'], gulzor: ['#ff5c93', '#ffb52e', '#a76bf0', '#ff7a4d'],
  mushuk: ['#f39a3d', '#8a8f9c', '#ffffff', '#4a4250'], skameyka: ['#b9793e', '#d6457e', '#4f86d6', '#58a86d'], pochta: ['#e0394f', '#3d7fe0', '#ffb52e', '#8a5bc4'],
  archa: ['#2f8a57', '#3f9f8b', '#6aa53a', '#237a6a'], hamak: ['#ff7fa8', '#ffc857', '#69b6ff', '#8fd18a'], hovuz: ['#62c3f0', '#58d6c4', '#7fa4ff', '#8ad8ff'],
  it: ['#c98a4b', '#f4e3cc', '#5b4a44', '#e8b04f'], velosiped: ['#e8394a', '#2f8fe0', '#ffb52e', '#34b98a'], savat: ['#ff6fa5', '#ffd23f', '#b98cff', '#ff8a5c'],
  stol: ['#ffffff', '#ffd0dc', '#cfe6ff', '#fff0b8'], atirgul: ['#e8284f', '#ff8fb8', '#ffffff', '#ffc83d'], qush: ['#ff9d4d', '#6fc3ff', '#ff86b0', '#a7d65a'],
  buta: ['#3fa35a', '#63b84a', '#2f8f77', '#e0608f'], ordak: ['#ffd23f', '#ffffff', '#ffb0c8', '#b9e3ff'], belanchak: ['#d6457e', '#4f86d6', '#ffb52e', '#58a86d'],
  chiroqlar: ['#ffd54f', '#ff8fb8', '#8ad8ff', '#c9a2ff'], sharlar: ['#ff4d7a', '#6f8cff', '#ffc53d', '#3fcf8e'], mashina: ['#ff5c6e', '#4da0ff', '#ffd23f', '#ffa3c4'],
};
export const colorsOf = (key) => C[key];

const rect = (x, y, w, h, fill, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const circle = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, stroke, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const heart = (x, y, s, fill) => path(`M${x} ${y + s}C${x - s * 1.6} ${y} ${x - s} ${y - s * 1.1} ${x} ${y - s * 0.35}C${x + s} ${y - s * 1.1} ${x + s * 1.6} ${y} ${x} ${y + s}z`, fill);
const flower = (x, y, r, c, mid = '#fff3a8') => [0, 1, 2, 3, 4].map((k) => circle((x + Math.cos(k * 1.257) * r).toFixed(1), (y + Math.sin(k * 1.257) * r).toFixed(1), r * 0.78, c)).join('') + circle(x, y, r * 0.62, mid);
const shade = (d) => path(d, '#00000018');
const pane = (x, y, w, h, c, night) => rect(x - 3, y - 3, w + 6, h + 6, c, 4) + rect(x, y, w, h, night ? '#ffe07a' : '#bfe6ff', 2) + line(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, c, 2.6)
  + rect(x - 5, y + h + 3, w + 10, 4, c, 2);

// Har narsa: [orqadan oldinga tartibi, ko'rinish qutisi (do'kondagi rasm uchun), chizuvchi]
const DRAW = {
  hovuz: [6, '236 262 112 50', (c) => `<ellipse cx="292" cy="287" rx="54" ry="20" fill="#7fae6b"/><ellipse cx="292" cy="286" rx="48" ry="16" fill="${c}"/>${line('M262 284q8-4 16 0M298 291q9-4 18 0', '#ffffffaa', 2)}`],
  archa: [1, '4 108 66 118', (c) => rect(33, 198, 9, 24, '#7a4f2e', 2) + [[112, 20], [138, 26], [166, 32]].map(([y, w]) => path(`M37.500 ${y}L${37.5 + w} ${y + 40}H${37.5 - w}z`, c)).join('') + path('M37.500 112L57 152H37.500z', '#ffffff22')],
  olma: [1, '276 116 84 108', (c) => path('M313 220q5-26 0-48h10q-3 24 2 48z', '#80532f') + [[318, 156, 31], [296, 170, 20], [340, 170, 20], [318, 138, 21]].map((a) => circle(...a, '#5bb255')).join('') + circle(308, 142, 13, '#7dcb6c') + [[300, 158], [318, 170], [334, 152], [342, 174], [312, 146], [294, 176]].map(([x, y]) => circle(x, y, 4.6, c)).join('')],
  mori: [2, '204 62 34 52', (c, t) => rect(211, 72, 18, 42, c) + rect(207, 67, 26, 8, c, 2) + rect(207, 67, 26, 8, '#0000001c', 2) + (t.smoke ? '<g class="smoke"><circle cx="221" cy="56" r="6"/><circle cx="228" cy="44" r="8"/><circle cx="224" cy="28" r="10"/></g>' : '')],
  devor: [3, '100 126 164 100', (c) => rect(112, 132, 140, 90, c, 3) + rect(112, 208, 140, 14, '#0000001a') + line('M122 150h14M228 190h14M124 182h12M226 148h12', '#00000014', 3)],
  tom: [4, '92 80 180 60', (c) => path('M98 137L182 84L266 137z', c, `stroke="${c}" stroke-width="8" stroke-linejoin="round"`) + line('M130 128h104M152 112h60M168 100h28', '#ffffff3d', 3) + heart(182, 112, 7, '#ffffffd0')],
  deraza: [5, '116 146 46 48', (c, t) => pane(124, 152, 30, 30, c, t.night)],
  deraza2: [5, '202 146 46 48', (c, t) => pane(210, 152, 30, 30, c, t.night)],
  eshik: [5, '158 158 48 68', (c) => path('M166 222v-42a16 16 0 0 1 32 0v42z', '#ffffff90') + path('M169 222v-41a13 13 0 0 1 26 0v41z', c) + heart(182, 184, 5, '#ffffffc0') + circle(190, 204, 2.2, '#ffe27a')],
  ayvon: [6, '150 144 64 84', (c) => path('M154 164l28-15 28 15z', c, `stroke="${c}" stroke-width="4" stroke-linejoin="round"`) + rect(156, 164, 4, 58, c, 1) + rect(204, 164, 4, 58, c, 1) + rect(152, 219, 60, 5, c, 2) + line('M156 165h52', '#0000001c', 2)],
  chiroqlar: [6, '100 118 164 40', (c, t) => line('M104 138q26 20 52 4q26 20 52 0q26 18 52-4', '#5b4a6b', 1.6) + [[112, 143], [126, 149], [142, 148], [156, 142], [170, 149], [186, 150], [200, 144], [214, 149], [230, 150], [246, 144]].map(([x, y]) => (t.night ? circle(x, y + 3, 7, `${c}55`) : '') + circle(x, y + 3, 3.6, c)).join('')],
  qush: [6, '66 118 36 100', (c) => rect(81, 158, 4, 62, '#8a5a34') + rect(72, 138, 22, 22, c, 3) + path('M68 140l15-14 15 14z', '#8a4b3a') + circle(83, 148, 4.4, '#4b332b') + line('M83 155v4', '#4b332b', 2) + `<ellipse cx="96" cy="127" rx="5" ry="4" fill="#5b8fe8"/>` + circle(100, 124, 2.6, '#5b8fe8') + path('M102 123l4 1-4 2z', '#ffb52e')],
  panjara: [7, '2 208 108 34', (c) => [...Array.from({ length: 8 }, (_, k) => 6 + k * 13), ...Array.from({ length: 8 }, (_, k) => 262 + k * 13)].map((x) => path(`M${x} 240v-24l4-5 4 5v24z`, c, 'stroke="#00000022" stroke-width=".7"')).join('') + rect(2, 219, 101, 4, c) + rect(2, 231, 101, 4, c) + rect(258, 219, 102, 4, c) + rect(258, 231, 102, 4, c)],
  yolak: [5, '144 218 76 82', (c) => path('M170 222h24q-2 40 22 88h-70q26-48 24-88z', c) + [[176, 232, 8], [186, 246, 9], [174, 260, 10], [190, 274, 11], [172, 290, 13]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.42}" fill="#ffffff55"/>`).join('')],
  buta: [8, '104 214 48 40', (c) => rect(126, 238, 5, 8, '#7a4f2e') + heart(128, 230, 13, c) + circle(121, 225, 3, '#ffffff33')],
  gulzor: [8, '110 214 146 26', (c) => [116, 128, 140, 152, 212, 224, 236, 248].map((x, k) => line(`M${x} 236v-9`, '#3f9a4e', 2) + flower(x, 225 + (k % 2) * 2, 3.4, k % 2 ? c : '#ffffff', '#ffd23f')).join('')],
  chiroq: [9, '216 172 32 84', (c, t) => (t.night ? circle(232, 187, 24, '#ffe27a40') : '') + rect(230, 194, 4, 56, c) + rect(224, 248, 16, 4, c, 2) + rect(225, 180, 14, 15, t.night ? '#ffe56b' : '#fff6cf', 3, `stroke="${c}" stroke-width="2"`) + path('M223 181h18l-9-9z', c)],
  pochta: [9, '134 228 34 44', (c) => rect(149, 250, 4, 20, '#7a4f2e') + path('M140 252v-9a8 8 0 0 1 8-8h16v17z', c) + path('M140 252v-9a8 8 0 0 1 16 0v9z', '#00000022') + rect(161, 230, 2.4, 10, '#fff') + rect(161, 230, 7, 4, '#fff')],
  skameyka: [10, '46 236 72 40', (c) => rect(52, 242, 60, 6, c, 2) + rect(52, 251, 60, 5, c, 2) + rect(49, 259, 66, 6, c, 2) + line('M56 264v10M108 264v10M55 242v18M109 242v18', '#5b4636', 3)],
  hamak: [3, '262 178 100 48', (c) => line('M268 178v44M354 178v44', '#80532f', 5) + path('M268 186q43 48 86 0q-43 26-86 0z', c) + line('M284 199q27 18 54 0', '#ffffff70', 2)],
  belanchak: [3, '2 150 74 78', (c) => line('M10 222L22 158M34 222L22 158M58 222L68 158M80 222L68 158M22 158h46', '#8a5a34', 4) + line('M36 158v42M54 158v42', '#e9dcc4', 2) + rect(32, 199, 26, 5, c, 2)],
  stol: [11, '4 258 70 50', (c) => `<ellipse cx="38" cy="280" rx="28" ry="8" fill="${c}"/><path d="M36 286h5v16h-5z" fill="#8a5a34"/>${rect(28, 301, 21, 4, '#8a5a34', 2)}` + path('M30 278v-9h13v9q-6 4-13 0z', '#5b9bd8') + line('M43 271q6 0 3 5M30 274l-5-4', '#5b9bd8', 2) + circle(36, 267, 2, '#ffd23f') + path('M18 277h9l-1.500 5h-6z', '#fff', 'stroke="#ff8fb8"') + path('M50 277h9l-1.500 5h-6z', '#fff', 'stroke="#ff8fb8"')],
  savat: [11, '78 266 46 40', (c) => line('M86 290q15-34 30 0', '#a8683a', 3) + path('M83 288h36l-5 16h-26z', '#c98f5a') + line('M86 294h30M88 299h26', '#a8683a', 1.4) + [90, 101, 112].map((x, k) => flower(x, 285 - (k % 2) * 4, 4, k % 2 ? '#fff' : c, '#ffd23f')).join('')],
  atirgul: [9, '96 146 24 78', (c) => line('M106 222q-6-20 2-36q6-14-2-32', '#3f9a4e', 3) + [[104, 156], [110, 170], [103, 184], [108, 198], [102, 210]].map(([x, y]) => circle(x, y, 5.6, c) + circle(x - 1, y - 1, 2.6, '#00000020')).join('')],
  velosiped: [12, '196 236 58 40', (c) => ['207', '241'].map((x) => `<circle cx="${x}" cy="263" r="10.500" fill="none" stroke="#3d4460" stroke-width="2.500"/>`).join('') + line('M207 263l8-15h18l8 15M215 248l9 15h-17M224 263l9-15l-2-7h7M211 244h8', c, 2.8)],
  mushuk: [12, '162 236 32 36', (c) => path('M170 268q-3-18 8-18t8 18z', c) + circle(178, 247, 7.4, c) + path('M171 244l1-9 6 5zM185 244l-1-9-6 5z', c) + circle(175.4, 246, 1.1, '#2b2130') + circle(180.6, 246, 1.1, '#2b2130') + path('M177 249h2l-1 1.500z', '#ff7f9f') + line('M186 266q9-2 6-12', c, 3)],
  it: [12, '118 268 48 38', (c) => path('M128 302v-14q0-7 9-7h11q8 0 8 8v13h-6v-9h-15v9z', c) + circle(152, 280, 8, c) + path('M145 275q-6 0-4 10 5-1 6-8z', '#00000040') + circle(155, 278, 1.3, '#2b2130') + circle(159.5, 281, 1.9, '#2b2130') + line('M128 285q-7-3-6-9', c, 4) + rect(147, 287, 9, 3, '#ff4d7a', 1.5)],
  ordak: [13, '262 268 62 28', (c) => [[276, 283, 1], [304, 279, 0.86]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-11-2q4 10 14 8q8-1 9-8q-8 4-12-1z" fill="${c}" stroke="#00000018"/><circle cx="-7" cy="-7" r="5" fill="${c}" stroke="#00000018"/><circle cx="-8.500" cy="-8" r="1" fill="#333"/><path d="M-12-8l-5 2 5 1.500z" fill="#ff9d2e"/></g>`).join('')],
  sharlar: [13, '222 96 40 66', (c) => line('M250 208Q246 170 240 128M250 208Q252 166 254 120M250 208Q256 176 262 136', '#ffffffb0', 1.2) + [[240, 116, c], [254, 106, '#fff0a8'], [263, 124, '#ffffff']].map(([x, y, k]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="11" fill="${k}"/>` + `<ellipse cx="${x - 3}" cy="${y - 4}" rx="2" ry="3" fill="#ffffff99"/>`).join('')],
  mashina: [13, '212 288 66 34', (c) => path('M216 312v-9q0-4 5-5l8-1 7-7q2-2 5-2h12q4 0 6 3l5 7 7 1q4 1 4 5v8z', c) + path('M235 297l5-5q1-1 3-1h3v6zM249 291h4q2 0 3 2l3 4h-10z', '#d8f1ff') + ['229', '262'].map((x) => circle(x, 312, 6.4, '#333a52') + circle(x, 312, 2.6, '#dfe4ee')).join('') + heart(247, 304, 3.4, '#ffffffc0')],
};
export const names = Object.keys(DRAW);
export const thing = (key, color = 0) => `<svg viewBox="${DRAW[key][1]}" aria-hidden="true">${DRAW[key][2](C[key][color], {})}</svg>`;

// Uy manzarasi. placed: [{ item, color }], ghost - tanlab turilgan narsa, night - tun.
export function home(placed, { night = false, ghost = null } = {}) {
  const has = new Set(placed.map((p) => p.item));
  const list = [...placed, ...(ghost ? [{ ...ghost, ghost: true }] : [])].sort((a, b) => DRAW[a.item][0] - DRAW[b.item][0]);
  const plan = !has.has('devor') && ghost?.item !== 'devor' ? '<path d="M112 222v-86L182 90l70 46v86z" fill="#ffffff30" stroke="#ffffffcc" stroke-width="3" stroke-dasharray="7 7" stroke-linejoin="round"/>' : '';
  return `<svg viewBox="0 0 360 320" role="img" aria-label="Bizning uyimiz"><defs><linearGradient id="osmon" x1="0" y1="0" x2="0" y2="1">${night ? '<stop offset="0" stop-color="#1f2158"/><stop offset="1" stop-color="#7a5aa8"/>' : '<stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#ffe9d6"/>'}</linearGradient></defs>`
    + rect(0, 0, 360, 320, 'url(#osmon)')
    + (night ? circle(310, 44, 20, '#fff3c4') + circle(302, 38, 17, '#2b2b66') + [[30, 30], [74, 62], [120, 24], [170, 50], [246, 26], [340, 92], [18, 96]].map(([x, y], k) => circle(x, y, 1.2 + (k % 3) * 0.5, '#fff')).join('') : circle(310, 48, 21, '#ffd95e') + circle(310, 48, 29, '#ffd95e44') + `<g fill="#ffffffd8" class="cloud"><circle cx="50" cy="52" r="12"/><circle cx="66" cy="46" r="16"/><circle cx="84" cy="53" r="12"/><rect x="42" y="52" width="52" height="12" rx="6"/></g>`)
    + path('M0 196q60-52 128-18t126-14q56-22 106 16v60H0z', night ? '#3f5c6e' : '#a5d99a') + path('M0 218q90-14 180-4t180-2v108H0z', night ? '#3d7a57' : '#79c46c') + path('M0 262q120-12 360 6v52H0z', night ? '#356b4d' : '#6ab85f')
    + plan
    + list.map((p) => `<g class="it${p.ghost ? ' ghost' : ''}">${DRAW[p.item][2](C[p.item][p.color], { night, smoke: true })}</g>`).join('')
    + '</svg>';
}

// Sevgi daraxti: gullar soni bilan o'sadi. pick - bosiladigan gullar (data-k).
export const GROWN = 40;
export function tree(n, { mine = false, theirs = false, night = false } = {}) {
  const g = Math.min(1, n / GROWN);
  const s = 0.34 + Math.sqrt(g) * 0.66; // boshida nihol
  const [R, top] = [94 * s, 246 - 150 * s];
  const spots = Array.from({ length: Math.min(n, 60) }, (_, k) => {
    const a = k * 2.39996;
    const r = Math.sqrt((k + 0.6) / Math.max(6, Math.min(n, 60))) * R * 0.86;
    return [180 + Math.cos(a) * r * 1.12, top + Math.sin(a) * r * 0.86];
  });
  const paint = ['#ff5c93', '#ffffff', '#ffc53d', '#c58bff', '#ff8a5c'];
  const petal = 3 + 3.4 * s;
  return `<svg viewBox="0 0 360 300" role="img" aria-label="Sevgi daraxti, ${n} ta gul"><defs><linearGradient id="osmon2" x1="0" y1="0" x2="0" y2="1">${night ? '<stop offset="0" stop-color="#241f5c"/><stop offset="1" stop-color="#9a5c9f"/>' : '<stop offset="0" stop-color="#ffd3e2"/><stop offset="1" stop-color="#fff4dc"/>'}</linearGradient></defs>${rect(0, 0, 360, 300, 'url(#osmon2)')}`
    + path('M0 246q90-26 180-14t180-4v72H0z', night ? '#3d7a57' : '#86cf77')
    + `<ellipse cx="180" cy="252" rx="${(34 + 40 * s).toFixed(0)}" ry="9" fill="#00000018"/>`
    + path(`M${180 - 14 * s} 252Q${180 - 5 * s} ${252 - 70 * s} ${180 - 9 * s} ${top}h${18 * s}Q${180 + 5 * s} ${252 - 70 * s} ${180 + 14 * s} 252z`, '#8a5a3a')
    + line(`M180 ${top + 40 * s}L${180 - 40 * s} ${top + 6 * s}M180 ${top + 34 * s}L${180 + 42 * s} ${top}`, '#8a5a3a', 7 * s)
    + (n > 1 ? heart(180, 252 - 42 * s, 5 * s + 1, '#ffd0dc') : '')
    + [[0, 0, 0.78], [-0.72, 0.18, 0.56], [0.72, 0.18, 0.56], [-0.42, -0.42, 0.55], [0.42, -0.42, 0.55], [0, -0.62, 0.48]].map(([x, y, r], k) => circle((180 + x * R).toFixed(1), (top + y * R).toFixed(1), (r * R).toFixed(1), k % 2 ? '#62bd62' : '#54ad57')).join('')
    + circle((180 - 0.34 * R).toFixed(1), (top - 0.44 * R).toFixed(1), (0.3 * R).toFixed(1), '#ffffff24')
    + spots.map(([x, y], k) => `<g class="bud" data-k="${k + Math.max(0, n - 60)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="transparent"/>${flower(Number(x.toFixed(1)), Number(y.toFixed(1)), petal, paint[k % 5], k % 5 === 2 ? '#ff7a4d' : '#fff3a8')}</g>`).join('')
    // Bugungi g'uncha: kim javob bergan bo'lsa, o'sha yarmi bo'yaladi.
    + `<g transform="translate(306 214)">${line('M0 34V8', '#4a9a52', 4)}${path('M0 26q-14-2-16-13q14 0 16 13zM0 30q14-2 16-13q-14 0-16 13z', '#62bd62')}${path('M0 10C-22 4-16-22 0-26z', mine ? '#ff4d8d' : '#ffffffb0', 'stroke="#d9487d" stroke-width="2"')}${path('M0 10C22 4 16-22 0-26z', theirs ? '#ff4d8d' : '#ffffffb0', 'stroke="#d9487d" stroke-width="2"')}</g></svg>`;
}
