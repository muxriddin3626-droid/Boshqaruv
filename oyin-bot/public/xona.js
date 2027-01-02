// "Uy dizayni" rasmlari: xona va jihozlar. Narxlar src/davra/xona.js dagi bilan bir xil (test tekshiradi).
export const WALLS = [['Shaftoli', '#ffd9c2'], ['Krem', '#ffeec4'], ['Terrakota', '#e8a486'], ['Havorang', '#cfe6fb'], ['Yalpiz', '#cdeedd'], ['Kulrang-koʻk', '#a9bfd8']];
export const CURTAINS = [['Olov rang', '#e8743b'], ['Oltin rang', '#e5b13a'], ['Qizil', '#c43d4b'], ['Koʻk', '#3d7fd0'], ['Zumrad', '#2f9d84'], ['Siyohrang', '#7a6fd0']];
const r = (x, y, w, h, c, q = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${c}" ${more}/>`;
const c = (x, y, q, f, more = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${more}/>`;
const p = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const line = (d, s, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const many = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');
// Atlas gazlama naqshi
const ikat = (x, y, w, h) => { const n = Math.max(1, Math.round(w / 16)); const s = w / n; return r(x, y, w, h, '#fff3d6', 3) + many(n, (k) => p(`M${x + s * (k + 0.5)} ${y + 1}l${s * 0.44} ${h / 2 - 1}l${-s * 0.44} ${h / 2 - 1}l${-s * 0.44} ${-h / 2 + 1}z`, ['#d8315b', '#1f8a70', '#f2a71b', '#3454b4'][k % 4]) + c(x + s * (k + 0.5), y + h / 2, Math.min(s, h) * 0.13, '#fff')); };

const SOFA = [
  () => r(-84, -46, 130, 34, '#6d7f95', 8) + r(-84, -26, 168, 20, '#8496ad', 7) + r(46, -26, 38, 24, '#8496ad', 7) + r(-60, -42, 30, 20, '#f2c14e', 5) + r(-10, -42, 30, 20, '#e9eef5', 5) + r(-76, -6, 6, 6, '#333') + r(70, -4, 6, 4, '#333'),
  () => r(-56, -44, 112, 34, '#4fa3a5', 6) + r(-60, -24, 120, 16, '#66b9bb', 5) + line('M0-42V-24', '#3d8587') + line('M-50-8l-5 8M50-8l5 8', '#8a5a34', 4),
  () => p('M-80-40Q-60-66 0-62Q60-66 80-40V-14H-80Z', '#7a4a22') + p('M-70-38Q-52-56 0-53Q52-56 70-38V-22H-70Z', '#a5283c') + many(5, (k) => c(-48 + k * 24, -40, 2, '#f0cf7a')) + r(-74, -26, 148, 14, '#c33a50', 6) + p('M-86-34q10-8 14 4v26h-12zM86-34q-10-8-14 4v26h12z', '#8d5a2c') + line('M-76-4q-6 0-6 4M76-4q6 0 6 4', '#7a4a22', 5),
  () => p('M-36-60Q0-82 36-60V-14H-36Z', '#6b3fa0') + many(6, (k) => c(-20 + (k % 3) * 20, -54 + (k > 2 ? 16 : 0), 2, '#f0cf7a')) + r(-44, -36, 14, 30, '#7d51b5', 7) + r(30, -36, 14, 30, '#7d51b5', 7) + r(-32, -26, 64, 14, '#8b61c4', 5) + line('M-34-6v6M34-6v6', '#c79a3b', 5),
  () => ikat(-82, -14, 164, 14) + ikat(-82, -26, 164, 11) + many(4, (k) => r(-74 + k * 38, -46, 32, 20, ['#d8315b', '#1f8a70', '#f2a71b', '#3454b4'][k], 8) + c(-58 + k * 38, -36, 4, '#fff3d6')),
  () => r(-80, -56, 160, 34, 'none', 0, 'stroke="#8a4f24" stroke-width="5"') + many(9, (k) => line(`M${-64 + k * 16}-54v30`, '#a8662f', 4)) + ikat(-76, -34, 152, 13) + r(-86, -22, 172, 9, '#8a4f24', 3) + line('M-78-14v14M78-14v14M-26-14v14M26-14v14', '#8a4f24', 6),
  () => p('M-78-34q0-24 26-22q26-10 52 0q26-10 52 0q26-2 26 22v22h-156z', '#e9c7a6') + r(-84, -34, 24, 30, '#dfb68f', 12) + r(60, -34, 24, 30, '#dfb68f', 12) + r(-62, -26, 124, 18, '#f3d8bd', 9) + r(-44, -44, 26, 20, '#c97b63', 7, 'transform="rotate(-8 -31 -34)"') + r(18, -44, 26, 20, '#8fae8b', 7, 'transform="rotate(8 31 -34)"') + r(-70, -4, 8, 4, '#8a5a34') + r(62, -4, 8, 4, '#8a5a34'),
  () => p('M-26-72q26-10 48 2l-6 46h-40z', '#d9a066') + many(4, (k) => line(`M${-17 + k * 11}-68l1 40`, '#a56a34', 3)) + p('M-30-34h58l4 12h-62z', '#fff0dc') + line('M-24-22l-6 14M26-22l8 14M-30-40q-14 2-14 12M28-40q12 2 12 12', '#a56a34', 5) + line('M-50-10Q0 8 52-10', '#8a5a34', 5),
];
const rug = (base, edge, inner) => `<ellipse rx="92" ry="25" fill="${edge}"/><ellipse rx="84" ry="21" fill="${base}"/>${inner}`;
const box = (base, edge, inner) => p('M-80-22H80L98 22H-98Z', edge) + p('M-74-17H74L88 17H-88Z', base) + inner;
const RUG = [
  () => box('#f4f1ea', '#2f3a4a', p('M-60-17h36l-24 34h-36zM30-17h34l18 34h-38z', '#f2c14e') + p('M-14-17h28l8 34h-44z', '#4fa3a5')),
  () => box('#a7adb8', '#8d94a1', line('M-78-6H78M-82 6H82', '#c3c8d1', 3)),
  () => box('#a3202f', '#5f1220', p('M0-14L40 0L0 14L-40 0Z', '#e2b65a') + p('M0-8L22 0L0 8L-22 0Z', '#5f1220') + many(6, (k) => c([-66, -72, -78, 66, 72, 78][k], [-10, 0, 10, -10, 0, 10][k], 3, '#e2b65a'))),
  () => rug('#f0dccb', '#b5727f', many(8, (k) => { const a = (k * Math.PI) / 4; return c(Math.cos(a) * 56, Math.sin(a) * 13, 5, '#d8708a') + c(Math.cos(a) * 56, Math.sin(a) * 13, 2, '#ffe39a'); }) + c(0, 0, 8, '#d8708a')),
  () => p('M-80-22H80L98 22H-98Z', '#1f8a70') + `<g transform="scale(1 .8)">${ikat(-82, -20, 164, 19)}${ikat(-88, 1, 176, 19)}</g>`,
  () => box('#f2e6d0', '#7a4a2a', many(3, (k) => line(`M${-50 + k * 50}-11q14 0 14 9t-14 9q-12 0-12-8q2-6 10-4`, ['#c2452d', '#2d5d7c', '#c2452d'][k], 4))),
  () => `<ellipse rx="92" ry="25" fill="#e6ddd2"/>` + many(22, (k) => { const a = (k * Math.PI) / 11; return c(Math.cos(a) * 84, Math.sin(a) * 20, 9, '#fffaf2'); }) + '<ellipse rx="82" ry="19" fill="#fffaf2"/>' + line('M-46-4q8-5 14 0M-4 6q8-5 14 0M34-4q8-5 14 0', '#e6ddd2', 3),
  () => ['#c97b63', '#f3d8bd', '#8fae8b', '#f3d8bd', '#d9a066'].map((f, k) => `<ellipse rx="${72 - k * 14}" ry="${20 - k * 3.8}" fill="${f}"/>`).join(''),
];
// Osma chiroqlar yuqoridan (0,0), polda turadiganlari pastdan (0,0) chiziladi.
const glow = (x, y, q) => c(x, y, q, '#fff2a8', 'opacity=".45"');
const LAMP = [
  () => line('M0 0V-92Q0-112 22-108', '#2f3a4a', 4) + `<ellipse rx="17" ry="4" fill="#2f3a4a"/>` + glow(28, -94, 20) + p('M12-104Q28-124 44-104Z', '#f2c14e'),
  () => glow(0, 26, 34) + line('M-30 26H30', '#ff5fa2', 6) + line('M-18 38H18', '#46d7ff', 6) + line('M-30 26V4M30 26V4', '#9aa5b5', 1.5),
  () => line('M0 0V16', '#b88a2e', 3) + glow(0, 36, 36) + line('M-32 30Q-26 50 0 48Q26 50 32 30M-16 28Q-14 44 0 44Q14 44 16 28', '#d9a83f', 3) + many(5, (k) => r(-34 + k * 16, 20 - (k % 2) * 3, 5, 10, '#fffbe8', 2) + p(`M${-32 + k * 16} 52l-4 7 4 7 4-7z`, '#bfe6ff')),
  () => r(-16, -5, 32, 5, '#b88a2e', 2) + line('M0-5V-52M-18-62V-54Q-18-44 0-44Q18-44 18-54V-62', '#d9a83f', 4) + [-18, 0, 18].map((x) => r(x - 3, -78 + (x ? 0 : 10) - (x ? 0 : 8), 6, 18, '#fffbe8', 1) + glow(x, -84, 8) + p(`M${x}-92q5 7 0 12q-5-5 0-12`, '#ff9d2e')).join(''),
  () => line('M0 0V14', '#8a4f24', 3) + glow(0, 38, 32) + p('M-14 20H14L22 34L14 58H-14L-22 34Z', '#b8692c') + p('M-9 25H9L14 35L9 52H-9L-14 35Z', '#ffd36b') + line('M0 25V52M-14 35H14', '#b8692c', 2.5) + c(0, 62, 4, '#b8692c'),
  () => line('M0 0V12', '#8a4f24', 2) + glow(0, 34, 30) + `<ellipse cy="34" rx="24" ry="22" fill="#2a7fb0"/>` + many(5, (k) => c(-16 + k * 8, 34 + (k % 2 ? 7 : -5), 4, ['#ffd36b', '#ff7a59', '#fff', '#7be0c3', '#ffd36b'][k])) + r(-9, 9, 18, 6, '#c79a3b', 2),
  () => line('M-56 6Q-28 34 0 14Q28 34 56 6', '#6b5a4a', 2) + many(9, (k) => { const x = -50 + k * 12.5; const y = 20 + 6 * Math.sin(k * 1.5); return glow(x, y + 3, 9) + c(x, y + 3, 4, '#ffd36b'); }),
  () => line('M0 0V10', '#8a7a6a', 1.5) + glow(0, 36, 32) + c(0, 36, 26, '#fff8e8') + many(4, (k) => line(`M${-Math.sqrt(676 - (k * 11 - 16) ** 2)} ${20 + k * 11}Q0 ${25 + k * 11} ${Math.sqrt(676 - (k * 11 - 16) ** 2)} ${20 + k * 11}`, '#e8d8b8', 1.5)),
];
const FLOOR = [0, 3]; // polda turadigan chiroqlar
const frame = (w, h, f, bg) => r(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10, f, 3) + r(-w / 2, -h / 2, w, h, bg, 1);
const ART = [
  () => frame(66, 48, '#2f3a4a', '#fbfaf6') + c(-12, -4, 13, '#f2645a') + r(-6, -10, 28, 22, '#3d7fd0', 0, 'opacity=".85"') + p('M8 18L20-16L30 18Z', '#f2c14e') + line('M-28 14Q-8 24 6 6', '#2f3a4a', 3),
  () => c(0, 0, 30, '#2f3a4a') + c(0, 0, 25, '#fff') + many(12, (k) => c(Math.sin((k * Math.PI) / 6) * 20, Math.cos((k * Math.PI) / 6) * 20, 1.6, '#2f3a4a')) + line('M0 0V-14M0 0L10 6', '#2f3a4a', 3),
  () => frame(62, 46, '#c9982f', '#9cc7e8') + r(-31, 6, 62, 17, '#5d8a4c') + p('M-31 8L-10-12L8 8Z', '#74809a') + p('M-4 8L14-6L31 8Z', '#8d99b0') + c(18, -14, 5, '#ffe28a') + r(-37, -29, 74, 58, 'none', 4, 'stroke="#f0cf7a" stroke-width="2"'),
  () => `<ellipse rx="28" ry="34" fill="#c9982f"/><ellipse rx="22" ry="28" fill="#dceefa"/>` + line('M-10 8L6-14M-2 14L12-6', '#fff', 4) + p('M-10-34Q0-44 10-34Q0-28-10-34', '#f0cf7a'),
  () => r(-38, -30, 76, 60, '#fff3d6', 2) + r(-38, -30, 76, 60, 'none', 2, 'stroke="#a3202f" stroke-width="5"') + c(0, 0, 18, '#c22c44') + c(0, 0, 12, '#fff3d6') + c(0, 0, 7, '#c22c44') + [[-24, -17], [24, -17], [-24, 17], [24, 17]].map(([x, y]) => c(x, y, 8, '#c22c44') + c(x, y, 4, '#f2a71b')).join('') + line('M-14 0H-30M14 0H30', '#1f8a70', 3),
  () => [[-22, -8, 17], [20, -10, 15], [0, 18, 14]].map(([x, y, q], k) => c(x, y, q, '#fff') + c(x, y, q - 3, ['#2a6fb0', '#1f8a70', '#2a6fb0'][k]) + c(x, y, q - 8, '#fff') + c(x, y, q - 11, '#f2a71b')).join(''),
  () => [[-24, -12, 24, 28], [6, -16, 30, 22], [-20, 20, 30, 20], [20, 16, 24, 26]].map(([x, y, w, h], k) => r(x - w / 2, y - h / 2, w, h, '#8a5a34', 2) + r(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, ['#ffe3c7', '#cfe6fb', '#ffd9e3', '#dff2d8'][k]) + c(x - 3, y, 3.4, '#8a5a34') + c(x + 4, y + 1, 3, '#d8708a')).join(''),
  () => line('M-34-26H34', '#8a5a34', 5) + many(9, (k) => line(`M${-28 + k * 7}-24V${8 + 18 - Math.abs(k - 4) * 5}`, '#f3e4cc', 3)) + line('M-28-12L0 6L28-12M-28-2L0 16L28-2', '#e0c9a4', 3),
];
const leaf = (x, y, a, l, f) => `<ellipse cx="0" cy="${-l / 2}" rx="${l / 4.4}" ry="${l / 2}" fill="${f}" transform="translate(${x} ${y}) rotate(${a})"/>`;
const pot = (w, h, f) => p(`M${-w / 2}-${h}H${w / 2}L${w / 2 - 4} 0H${-w / 2 + 4}Z`, f);
const DECO = [
  () => r(-34, -22, 68, 22, '#e6e9ef', 3) + line('M0-22V0', '#b9c0cc') + r(-32, -66, 64, 40, '#1c222c', 3) + r(-29, -63, 58, 34, '#3d6fd0') + p('M-29-40L-10-54L6-40L18-48L29-38V-29H-29Z', '#6fd0a0') + r(-6, -26, 12, 4, '#1c222c'),
  () => pot(26, 20, '#e8ecf2') + r(-8, -58, 16, 40, '#4e9e63', 8) + line('M-8-36h-8v-12M8-30h8v-14', '#4e9e63', 7) + c(0, -60, 4, '#ff7ab3'),
  () => p('M-10-40Q-22-22-12 0H12Q22-22 10-40Z', '#efe6ff') + line('M-14-20Q0-10 14-20', '#7d51b5', 3) + [[0, -64, '#e0476b'], [-16, -56, '#ff9db8'], [16, -56, '#ffd36b'], [-8, -74, '#ffd36b'], [9, -76, '#ff9db8']].map(([x, y, f]) => line(`M0-40L${x} ${y}`, '#4e9e63', 2) + c(x, y, 8, f) + c(x, y, 3, '#fff3d6')).join(''),
  () => p('M-36-60H20Q36-60 36-44V-30H-36Z', '#2b1a14') + r(-38, -32, 76, 9, '#fff', 1) + many(10, (k) => r(-33 + k * 7.4, -32, 3, 5, '#1c1210')) + r(-36, -23, 72, 6, '#2b1a14') + line('M-32-17V0M32-17V0', '#2b1a14', 6) + r(-14, -54, 28, 14, '#fff8e8', 1) + line('M-10-50H10M-10-46H8', '#8a7a6a', 1),
  () => r(-32, -12, 64, 4, '#8a4f24', 2) + line('M-24-8V0M24-8V0', '#8a4f24', 5) + p('M-20-14Q-26-36-8-38Q12-36 6-14Z', '#2a6fb0') + line('M6-28L18-38M-22-32Q-32-26-22-18', '#2a6fb0', 5) + c(-7, -41, 3, '#f2a71b') + many(3, (k) => c(-14 + k * 7, -25, 2.6, '#fff')) + p('M14-22H30Q30-13 22-13Q14-13 14-22', '#fff') + line('M15-19H29', '#2a6fb0', 2.5),
  () => r(-36, -36, 72, 34, '#a3202f', 4) + p('M-38-36Q-34-54 0-54Q34-54 38-36Z', '#1f8a70') + line('M-36-20H36M-18-36V-4M18-36V-4', '#f2c14e', 3) + r(-6, -30, 12, 12, '#f2c14e', 2) + [-27, 27].map((x) => p(`M${x}-31l6 6-6 6-6-6z`, '#fff3d6')).join('') + r(-34, -3, 8, 4, '#7a4a22') + r(26, -3, 8, 4, '#7a4a22'),
  () => pot(34, 26, '#d9a066') + line('M0-26V-60', '#6b4a2a', 4) + [[0, -56, 0, 34], [0, -50, -48, 34], [0, -50, 48, 34], [0, -40, -78, 30], [0, -40, 78, 30], [0, -58, -24, 32], [0, -58, 24, 32]].map(([x, y, a, l], k) => leaf(x, y, a, l, k % 2 ? '#3f8f5a' : '#57ad72')).join(''),
  () => r(-32, -88, 64, 88, '#a8662f', 3) + many(3, (k) => r(-27, -83 + k * 28, 54, 23, '#6b3f1c', 1) + many(6, (j) => r(-25 + j * 8, -81 + k * 28 + ((j * 5 + k) % 5), 6.5, 21 - ((j * 5 + k) % 5), ['#e0476b', '#3d7fd0', '#f2c14e', '#57ad72', '#fff0dc', '#8b61c4'][(j + k * 2) % 6], 1))),
];
// [kalit, belgi, bo'lim, [[nomi, narxi, rasm]...], kichik rasm oynasi]
const pack = (names, prices, art) => names.map((name, k) => [name, prices[k], art[k]]);
export const SLOTS = [
  ['sofa', '🛋️', 'Divan', pack(['Burchak divan', 'Ixcham divan', 'Oʻymakor divan', 'Baxmal kreslo', 'Atlas koʻrpachalar', 'Naqshli tapchan', 'Yumshoq katta divan', 'Tebranma kreslo'], [9, 6, 10, 7, 5, 8, 8, 5], SOFA), '-92 -84 184 92'],
  ['rug', '🟫', 'Gilam', pack(['Geometrik gilam', 'Kulrang palos', 'Saroy gilami', 'Gulli gilam', 'Adras gilam', 'Namat', 'Momiq oq gilam', 'Toʻqilgan gilam'], [4, 2, 7, 4, 5, 3, 5, 3], RUG), '-100 -40 200 80'],
  ['lamp', '💡', 'Chiroq', pack(['Uzun torsher', 'Neon chiroq', 'Billur qandil', 'Shamdon', 'Mis fonar', 'Naqshli chiroq', 'Gulchiroq', 'Qogʻoz fonar'], [4, 3, 8, 4, 5, 3, 2, 3], LAMP), '-58 -6 116 80'],
  ['art', '🖼️', 'Devor', pack(['Abstrakt rasm', 'Katta soat', 'Oltin ramkali rasm', 'Oltin koʻzgu', 'Suzani', 'Lagan va liganchalar', 'Oilaviy suratlar', 'Makrame'], [5, 3, 7, 5, 6, 3, 2, 4], ART), '-46 -46 92 88'],
  ['deco', '🪴', 'Bezak', pack(['Televizor', 'Kaktus', 'Gulli vaza', 'Pianino', 'Choynak va piyola', 'Naqshli sandiq', 'Katta fikus', 'Kitob javoni'], [7, 1, 4, 9, 2, 5, 3, 5], DECO), '-46 -96 92 102'],
];
export const STYLES = ['Zamonaviy', 'Klassik', 'Milliy', 'Shinam'];
export const cost = (list) => list.reduce((sum, x, k) => sum + (x === 'x' ? 0 : SLOTS[k][3][x][1]), 0);
export const thing = (slot, k) => `<svg viewBox="${slot === 2 && FLOOR.includes(k) ? '-50 -120 100 126' : SLOTS[slot][4]}" aria-hidden="true">${SLOTS[slot][3][k][2]()}</svg>`;

// Xona satri: devor.parda.divan.gilam.chiroq.rasm.bezak
export function room(text, label = 'Xona') {
  const [wall, curtain, ...list] = text.split('.');
  const at = (slot, x, y, s = 1) => {
    const k = list[slot];
    return k === 'x' ? '' : `<g transform="translate(${x} ${y}) scale(${s})">${SLOTS[slot][3][k][2]()}</g>`;
  };
  const w = WALLS[wall][1];
  const cur = CURTAINS[curtain][1];
  const stand = FLOOR.includes(Number(list[2])) && list[2] !== 'x';
  return `<svg viewBox="0 0 320 250" role="img" aria-label="${label}">${r(0, 0, 320, 172, w)}${many(8, (k) => r(k * 40, 0, 20, 172, '#fff', 0, 'opacity=".13"'))}${r(0, 166, 320, 7, '#fff', 0, 'opacity=".8"')}
${r(0, 173, 320, 77, '#c99a6b')}${many(4, (k) => line(`M0 ${190 + k * 17}H320`, '#b5844f', 1.5))}${many(9, (k) => line(`M${(k * 71) % 320} ${173 + (k % 4) * 17}v17`, '#b5844f', 1.5))}
${r(18, 28, 66, 84, '#fff', 3)}${r(23, 33, 56, 74, '#aedcff')}${c(66, 48, 7, '#fff3a8')}${p('M23 92Q40 76 54 92T79 88V107H23Z', '#8fcf8a')}${line('M51 33V107M23 68H79', '#fff', 4)}
${line('M8 22H94', '#8a5a34', 5)}${[[10, 1], [92, -1]].map(([x, d]) => p(`M${x} 24h${d * 24}q${d * 2} 50${d > 0 ? ' ' : ' '}${d * -12} 74l${d * 4} 34h${d * -17}z`, cur) + line(`M${x + d * 7} 26v104M${x + d * 14} 26q0 44${d > 0 ? ' ' : ' '}${d * -5} 68`, '#00000022', 2)).join('')}
${at(3, 168, 66)}${stand ? '' : at(2, 262, 0, 0.95)}${at(1, 166, 222)}${stand ? at(2, 36, 204, 0.95) : ''}${at(0, 160, 204)}${at(4, 278, 214, 0.98)}</svg>`;
}
