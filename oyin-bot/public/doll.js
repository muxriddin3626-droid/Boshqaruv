// Moda bellashuvi qizchasi. look satri: soch.rang.kiyim.rang.poyabzal.rang.bosh.qo'shimcha (src/davra/moda.js bilan bir xil).
export const COLORS = ['#ff6fa5', '#e0344c', '#9b5de5', '#3d8bfd', '#16b5a3', '#ffc533', '#f7f3ff', '#34304a'];
export const HAIRS = ['#2b1d1a', '#5a3420', '#a8642e', '#e6b35a', '#c2452d', '#e77fb3'];
const SCARF = ['#f3e4d0', '#e58aa8', '#8fb8e8', '#b79ae0', '#8ccfb4', '#4a4666']; // roʻmol ranglari
export const NAMES = {
  hair: ['Uzun soch', 'Toʻlqinli', 'Kalta', 'Dumcha', 'Ikki kokil', 'Turmak', 'Jingalak', 'Roʻmol'],
  dress: ['Bal koʻylagi', 'Atlas', 'Yozgi koʻylak', 'Jinsi va futbolka', 'Sport kiyimi', 'Palto', 'Kostyum', 'Sviter va yubka'],
  shoes: ['Krossovka', 'Tufli', 'Etik', 'Sandal', 'Baletka'],
  head: ['Hech narsa', 'Toj', 'Doʻppi', 'Shlyapa', 'Qalpoq', 'Gul', 'Bantik'],
  extra: ['Hech narsa', 'Sumka', 'Soyabon', 'Guldasta', 'Kitob', 'Suv idishi', 'Koʻzoynak', 'Marjon va sirgʻa'],
};
export const hairColors = (hair) => (hair === 7 ? SCARF : HAIRS);

const SKIN = '#f8d3b5';
const SKIN2 = '#eab591';
// t > 0 oqartiradi, t < 0 qoraytiradi
function tone(hex, t) {
  const to = t > 0 ? 255 : 0;
  return `#${[1, 3, 5].map((k) => {
    const v = parseInt(hex.slice(k, k + 2), 16);
    return Math.round(v + (to - v) * Math.abs(t)).toString(16).padStart(2, '0');
  }).join('')}`;
}
let uid = 0;

const ARM_L = 'M77 131Q63 165 60 203';
const ARM_R = 'M123 131Q137 165 140 203';
const line = (d, color, w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const sleeves = (color, w = 18, long = true) => (long ? line('M78 131Q64 165 61 194', color, w) + line('M122 131Q136 165 139 194', color, w) : line('M78 131Q73 141 70 150', color, w) + line('M122 131Q127 141 130 150', color, w));
const heart = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 5C-9-3-5-9 0-4 5-9 9-3 0 5z" fill="${fill}"/>`;
const flower = (x, y, s, fill, mid = '#ffd84d') => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-6" rx="4.6" ry="6" fill="${fill}" transform="rotate(${a})"/>`).join('')}<circle r="3.6" fill="${mid}"/></g>`;
const legs = (fill, w = 15) => line('M91 205L91 356', fill, w) + line('M109 205L109 356', fill, w);

// Har bir kiyim: [oyoq ustidan, tana ustidan]
const DRESS = [
  (c) => {
    const [d, l] = [tone(c, -0.18), tone(c, 0.32)];
    return `<path d="M82 176C62 232 30 312 20 350q14 12 27 3 13 12 27 4 13 10 26 2 13 8 26-2 14 8 27-4 13 9 27-3C170 312 138 232 118 176z" fill="${c}"/>
      <path d="M90 180C80 240 66 310 60 352M110 180c10 60 24 130 30 172M100 180v176" fill="none" stroke="${d}" stroke-width="2.5" opacity=".55"/>
      <path d="M82 176C62 232 48 268 40 292q14 10 26 1 16 11 34 1 18 10 34-1 12 9 26-1C152 268 138 232 118 176z" fill="${l}" opacity=".6"/>
      <path d="M79 134q10-10 21 0 11-10 21 0l-4 46H83z" fill="${c}"/><path d="M79 134q10-10 21 0 11-10 21 0" fill="none" stroke="${l}" stroke-width="3"/>
      <path d="M70 138q8-12 16-8M130 138q-8-12-16-8" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/>
      <rect x="82" y="173" width="36" height="8" rx="4" fill="#ffe08a"/>${[[48, 318], [70, 272], [132, 276], [152, 322], [100, 316], [88, 226], [114, 236]].map(([x, y]) => `<path d="M${x} ${y - 5}l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#fff"/>`).join('')}`;
  },
  (c) => {
    const id = `at${++uid}`;
    const [d, l] = [tone(c, -0.45), tone(c, 0.65)];
    return `<defs><pattern id="${id}" width="30" height="44" patternUnits="userSpaceOnUse"><rect width="30" height="44" fill="${c}"/><path d="M15 0l9 11-9 11-9-11zM0 22l8 11-8 11zM30 22l-8 11 8 11z" fill="${l}"/><path d="M15 4l5 7-5 7-5-7z" fill="${d}"/><path d="M0 0v18M30 0v18M15 25v17" stroke="#ffd84d" stroke-width="3" stroke-linecap="round"/></pattern></defs>
      ${line('M91 300L91 346', '#ffd84d', 17)}${line('M109 300L109 346', '#ffd84d', 17)}
      ${sleeves(`url(#${id})`, 19)}<path d="M76 124q24 9 48 0l-2 34c8 60 20 116 26 166q-48 14-96 0c6-50 18-106 26-166z" fill="url(#${id})"/>
      <path d="M52 324q48 14 96 0" fill="none" stroke="${d}" stroke-width="4"/><path d="M78 156q22 8 44 0" fill="none" stroke="${d}" stroke-width="2.5"/><path d="M88 123q12 14 24 0" fill="none" stroke="#ffd84d" stroke-width="3.5"/>`;
  },
  (c) => `<path d="M84 122v12M116 122v12" stroke="${c}" stroke-width="6"/><path d="M80 134q20 8 40 0l-3 40H83z" fill="${c}"/>
      <path d="M83 172c-10 34-22 64-28 92 30 13 60 13 90 0-6-28-18-58-28-92z" fill="${c}"/><path d="M55 264c30 13 60 13 90 0l3 13c-32 13-64 13-96 0z" fill="${tone(c, 0.45)}"/>
      ${[[92, 150], [108, 158], [86, 196], [104, 192], [118, 210], [76, 224], [96, 222], [112, 242], [132, 248], [86, 250], [68, 252]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#fff" opacity=".9"/>`).join('')}
      <path d="M82 172h36" stroke="${tone(c, -0.3)}" stroke-width="5"/><path d="M100 172l-10-7v14zM100 172l10-7v14z" fill="${tone(c, -0.3)}"/>`,
  (c) => `<path d="M79 200h42l1 16-4 130H101l-1-104-1 104H82l-4-130z" fill="#4a78c2"/><path d="M85 214h9M106 214h9M100 204v24" stroke="#c9dcff" stroke-width="2"/><path d="M82 338h17M101 338h17" stroke="#86a9e2" stroke-width="6"/>
      ${sleeves(c, 21, false)}<path d="M76 124q24 14 48 0l-2 84H78z" fill="${c}"/><path d="M88 123q12 13 24 0" fill="none" stroke="${tone(c, -0.25)}" stroke-width="3"/>${heart(100, 164, 2.1, c === '#f7f3ff' ? '#ff6fa5' : '#fff')}`,
  (c) => {
    const d = c === '#34304a' ? '#ff6fa5' : '#2d2a3d';
    return `<path d="M80 198h40l2 18-4 134h-16l-2-108-2 108H82l-4-134z" fill="${d}"/><path d="M80 216l3 130M120 216l-3 130" stroke="${c}" stroke-width="4"/>
      ${sleeves(c, 19)}<path d="M66 142l-6 48M134 142l6 48" stroke="#fff" stroke-width="3" opacity=".85"/><path d="M76 124q24 6 48 0l-1 82H77z" fill="${c}"/><path d="M86 116q14 10 28 0v14q-14 9-28 0z" fill="${tone(c, -0.2)}"/><path d="M100 128v78" stroke="#fff" stroke-width="3"/><path d="M77 200h46" stroke="${tone(c, -0.25)}" stroke-width="8"/>`;
  },
  (c) => {
    const d = tone(c, -0.25);
    return `${line('M91 290L91 350', '#4b4560', 15)}${line('M109 290L109 350', '#4b4560', 15)}${sleeves(c, 22)}<path d="M61 188l-1 8M139 188l1 8" stroke="#fff" stroke-width="23" stroke-linecap="butt"/>
      <path d="M73 124q27 8 54 0l-3 52c8 40 14 80 18 124q-42 12-84 0c4-44 10-84 18-124z" fill="${c}"/><path d="M100 130v174" stroke="${d}" stroke-width="2.5"/><path d="M76 178h48" stroke="${d}" stroke-width="9"/><rect x="94" y="172" width="12" height="12" rx="2" fill="#ffe08a"/>
      ${[[91, 146], [109, 146], [91, 162], [109, 162], [90, 202], [110, 202], [88, 226], [112, 226]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}
      <path d="M58 297q42 12 84 0" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M80 116q20 18 40 0l5 11q-25 18-50 0z" fill="#fff"/>`;
  },
  (c) => {
    const d = tone(c, c === '#34304a' ? 0.25 : -0.25);
    return `<path d="M80 196h40l2 20-4 134h-16l-2-112-2 112H82l-4-134z" fill="${c}"/><path d="M90 220v124M110 220v124" stroke="${d}" stroke-width="1.8"/>${sleeves(c, 20)}
      <path d="M75 124q25 6 50 0l-3 92H78z" fill="${c}"/><path d="M88 121l12 48 12-48z" fill="#fff"/><path d="M86 120l14 50-18-26zM114 120l-14 50 18-26z" fill="${d}"/><circle cx="100" cy="182" r="3" fill="#ffe08a"/><circle cx="100" cy="196" r="3" fill="#ffe08a"/><path d="M83 192h10M107 192h10" stroke="${d}" stroke-width="2.5"/>`;
  },
  (c) => {
    const k = c === '#34304a' ? '#e0344c' : '#3b3658';
    return `${legs('#6b5f86', 14)}<path d="M80 198h40l14 62q-34 12-68 0z" fill="${k}"/><path d="M88 204l-8 58M96 204l-3 60M104 204l3 60M112 204l8 58" stroke="${tone(k, 0.28)}" stroke-width="2"/>
      ${sleeves(c, 21)}<path d="M75 124q25 10 50 0l-1 80q-24 7-48 0z" fill="${c}"/><path d="M76 200q24 7 48 0" fill="none" stroke="${tone(c, -0.2)}" stroke-width="7"/><path d="M85 119q15 13 30 0" fill="none" stroke="${tone(c, -0.2)}" stroke-width="7" stroke-linecap="round"/>
      <path d="M80 152l7 6 7-6 6 6 6-6 7 6 7-6M80 166l7 6 7-6 6 6 6-6 7 6 7-6" fill="none" stroke="#fff" stroke-width="2.6" opacity=".9"/>`;
  },
];
const SHOES = [
  (c, x, m) => `<g transform="translate(${x} 0) scale(${m} 1)"><path d="M-7 348h14v10l12 7q3 7-3 8H-7z" fill="${c}"/><path d="M-8 371h26v5H-6z" fill="#fff"/><path d="M3 356l7-1M5 361l7-1" stroke="#fff" stroke-width="2"/></g>`,
  (c, x, m) => `<g transform="translate(${x} 0) scale(${m} 1)"><path d="M-7 356q3 9 11 9 9 1 13 8 0 3-4 3-12 0-15-5l-2 5h-4z" fill="${c}"/><path d="M-6 357q3 8 11 8" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/></g>`,
  (c, x, m) => `<g transform="translate(${x} 0) scale(${m} 1)"><path d="M-9 306H9v52l11 7q3 7-2 9H-9z" fill="${c}"/><path d="M-10 306h20v8h-20z" fill="${tone(c, 0.35)}"/><path d="M-10 372h29v4H-9z" fill="${tone(c, -0.4)}"/></g>`,
  (c, x, m) => `<g transform="translate(${x} 0) scale(${m} 1)"><path d="M-5 356l1 12 18 5q3-3-1-6L6 360V354z" fill="${SKIN}"/><path d="M-6 352h13M-4 367l12-6M3 370l10-4" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M-6 373h24" stroke="${tone(c, -0.3)}" stroke-width="4" stroke-linecap="round"/></g>`,
  (c, x, m) => `<g transform="translate(${x} 0) scale(${m} 1)"><path d="M-6 354l1 12 14 4V354z" fill="${SKIN}"/><path d="M-7 362q3 4 9 3 12 1 15 7 0 4-5 4H-7z" fill="${c}"/><path d="M4 366l-4-3v6zM4 366l4-3v6z" fill="${tone(c, 0.5)}"/></g>`,
];

// Soch: [orqadagi qism, oldidagi qism]
const FRINGE = 'M63 78C58 40 78 28 100 28s42 12 37 50c-4-12-9-20-14-26-12 8-34 12-46 8-6 4-11 10-14 18z';
const HAIR = [
  (c, d) => [`<path d="M64 60C58 100 60 150 56 176q16 9 28 2h32q12 7 28-2c-4-26-2-76-8-116z" fill="${c}"/><path d="M68 110q-2 36-4 62M132 110q2 36 4 62" stroke="${d}" stroke-width="2.5" fill="none"/>`, `<path d="${FRINGE}" fill="${c}"/>`],
  (c, d) => [`<path d="M66 56C44 76 60 94 50 112s8 22 0 40 14 28 30 20h40c16 8 38-2 30-20s10-22 0-40 6-36-16-56z" fill="${c}"/><path d="M62 100q-8 16 2 30t-2 28M138 100q8 16-2 30t2 28" stroke="${d}" stroke-width="2.5" fill="none"/>`, `<path d="M62 80C56 40 78 27 100 27s44 13 38 53c-6-8-6-20-20-28-6 10-34 14-40 8-8 4-12 12-16 20z" fill="${c}"/>`],
  (c, d) => [`<path d="M100 26C64 26 58 56 58 82c0 18 2 30 8 36 10 4 18-2 20-8h28c2 6 10 12 20 8 6-6 8-18 8-36 0-26-6-56-42-56z" fill="${c}"/><path d="M66 90q0 14 4 24M134 90q0 14-4 24" stroke="${d}" stroke-width="2.5" fill="none"/>`, `<path d="M62 74C60 40 78 28 100 28s40 12 38 46q-6-8-8-16H70q-4 8-8 16z" fill="${c}"/><path d="M84 40v16M100 36v20M116 40v16" stroke="${d}" stroke-width="2" opacity=".6"/>`],
  (c, d) => [`<path d="M118 26c30-14 50 10 42 46-4 24 8 40-4 66-20-6-22-34-20-56 2-24-4-40-18-56z" fill="${c}"/><path d="M146 44q8 34 6 74" stroke="${d}" stroke-width="2.5" fill="none"/><path d="M65 78C60 40 78 28 100 28s40 12 35 50z" fill="${c}"/>`, `<path d="${FRINGE}" fill="${c}"/><rect x="114" y="20" width="13" height="17" rx="5" fill="#ff6fa5" transform="rotate(32 120 28)"/>`],
  (c, d) => {
    const braid = (x, m) => `${[104, 118, 132, 146, 160].map((y, k) => `<ellipse cx="${x + m * k * 1.4}" cy="${y}" rx="${9 - k * 0.7}" ry="9.5" fill="${k % 2 ? d : c}"/>`).join('')}<path d="M${x + m * 7} 172l-6 14h12z" fill="${c}"/><circle cx="${x + m * 7}" cy="171" r="4.5" fill="#ff5d8f"/>`;
    return [`<path d="M64 60q-6 34 0 50h72q6-16 0-50z" fill="${c}"/>`, `<path d="M62 80C56 40 78 27 100 27s44 13 38 53q-8-26-38-36-30 10-38 36z" fill="${c}"/><path d="M100 28v16" stroke="${d}" stroke-width="2"/>${braid(62, -1)}${braid(138, 1)}`];
  },
  (c, d) => [`<circle cx="100" cy="20" r="18" fill="${c}"/><path d="M88 16q12-10 24 0M88 24q12 8 24 0" stroke="${d}" stroke-width="2.5" fill="none"/><path d="M65 78C60 40 78 28 100 28s40 12 35 50z" fill="${c}"/>`, `<path d="${FRINGE}" fill="${c}"/><path d="M65 76q-3 16 1 26M135 76q3 16-1 26" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M88 34h24" stroke="#ffd84d" stroke-width="5" stroke-linecap="round"/>`],
  (c, d) => [[[64, 46], [54, 64], [50, 84], [52, 104], [60, 122], [136, 46], [146, 64], [150, 84], [148, 104], [140, 122], [78, 32], [122, 32], [100, 26], [72, 128], [128, 128]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${c}"/>`).join(''), `${[[70, 52], [84, 42], [100, 39], [116, 42], [130, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/><path d="M${x - 6} ${y}q6-8 12 0" stroke="${d}" stroke-width="2" fill="none"/>`).join('')}`],
  (c, d) => [`<path d="M100 24C62 24 56 58 58 88c1 18-6 32-12 44q54 26 108 0c-6-12-13-26-12-44 2-30-4-64-42-64z" fill="${c}"/>`, `<path fill-rule="evenodd" d="M100 22C62 22 55 56 57 88c2 24 20 42 43 42s41-18 43-42c2-32-5-66-43-66zM100 44c22 0 31 16 31 36s-13 33-31 33-31-13-31-33 9-36 31-36z" fill="${c}"/><path d="M62 96q12 34 62 38M66 104q14 22 44 28" fill="none" stroke="${d}" stroke-width="2.5"/>`],
];
const HEAD = [
  () => '',
  () => '<path d="M74 38l-3-24 15 11 14-18 14 18 15-11-3 24q-26-8-52 0z" fill="#ffd23f" stroke="#d99a00" stroke-width="2" stroke-linejoin="round"/><circle cx="100" cy="27" r="4" fill="#ff4d7d"/><circle cx="83" cy="31" r="3" fill="#4db8ff"/><circle cx="117" cy="31" r="3" fill="#4db8ff"/>',
  () => '<path d="M68 44q2-26 14-30 18-6 36 0 12 4 14 30-32-10-64 0z" fill="#1f1d2b"/><path d="M68 44q32-10 64 0l-1-8q-31-9-62 0z" fill="#e0344c"/><path d="M84 32q0-12 8-13-2 6 2 12zM116 32q0-12-8-13 2 6-2 12z" fill="#fff"/><path d="M100 14v18" stroke="#ffd84d" stroke-width="3"/>',
  () => '<ellipse cx="100" cy="42" rx="62" ry="13" fill="#f0d08c"/><path d="M68 40q0-34 32-34t32 34q-32 9-64 0z" fill="#f7dda2"/><path d="M68 40q32 9 64 0l-1-10q-31 8-62 0z" fill="#ff6fa5"/><path d="M42 44q58 14 116 0" fill="none" stroke="#d9b266" stroke-width="2"/>',
  () => '<path d="M64 50q0-38 36-38t36 38z" fill="#6cc4f5"/><path d="M80 18q-4 14-4 28M100 13v32M120 18q4 14 4 28" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/><rect x="60" y="42" width="80" height="14" rx="7" fill="#fff"/><circle cx="100" cy="9" r="9" fill="#fff"/>',
  () => `${flower(130, 46, 1.6, '#ff5d8f')}${flower(118, 34, 1, '#fff')}${flower(139, 62, 0.9, '#ffb3cf')}`,
  () => '<path d="M100 30L72 14q-6 16 2 32zM100 30l28-16q6 16-2 32z" fill="#ff4d7d"/><path d="M100 30l-20-7M100 30l20-7" stroke="#c51f52" stroke-width="2"/><circle cx="100" cy="30" r="7" fill="#e02c62"/>',
];
// Qo'shimcha: [kiyim ustida (qo'lda), yuzda]
const EXTRA = [
  () => ['', ''],
  () => ['<path d="M132 206q10-18 20 0" fill="none" stroke="#8a4a1f" stroke-width="4"/><rect x="122" y="204" width="40" height="32" rx="7" fill="#e8763a"/><path d="M122 212q20 14 40 0" fill="none" stroke="#a94c17" stroke-width="3"/><circle cx="142" cy="220" r="4" fill="#ffe08a"/>', ''],
  () => ['<path d="M144 214L150 40" stroke="#6b4a2b" stroke-width="4"/><path d="M144 214q0 12-10 10" fill="none" stroke="#6b4a2b" stroke-width="4" stroke-linecap="round"/><path d="M98 60Q104 6 150 2q46 4 50 58-8-9-17 0-8-9-17 0-8-9-17 0-8-9-17 0-8-9-17 0-8-9-17 0z" fill="#ff7eb0"/><path d="M150 2q-20 18-18 58M150 2q19 18 16 58" stroke="#fff" stroke-width="3" fill="none" opacity=".75"/>', ''],
  () => [`<path d="M142 236l-14-34h28z" fill="#fff"/><path d="M142 236l-14-34h28z" fill="#8fd6a5" opacity=".6"/>${flower(130, 196, 1.2, '#ff5d8f')}${flower(154, 196, 1.2, '#ffd0e2', '#ff9f1c')}${flower(142, 186, 1.35, '#b48cff')}${flower(142, 202, 1.1, '#ff8a5c')}<path d="M142 212l-9-5v10zM142 212l9-5v10z" fill="#ff4d7d"/>`, ''],
  () => ['<g transform="rotate(-10 146 206)"><rect x="128" y="188" width="34" height="42" rx="4" fill="#2f7fe0"/><path d="M158 190v38" stroke="#fff" stroke-width="4"/><path d="M134 200h16M134 208h12" stroke="#ffe08a" stroke-width="3"/></g>', ''],
  () => ['<rect x="133" y="186" width="18" height="42" rx="6" fill="#4fd0f0"/><rect x="133" y="200" width="18" height="12" fill="#fff" opacity=".8"/><rect x="136" y="178" width="12" height="9" rx="3" fill="#ff6fa5"/>', ''],
  () => ['', '<rect x="72" y="70" width="25" height="18" rx="9" fill="#2a2440"/><rect x="103" y="70" width="25" height="18" rx="9" fill="#2a2440"/><path d="M96 76q4-3 8 0" stroke="#2a2440" stroke-width="3" fill="none"/><path d="M77 76l7-3M108 76l7-3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>'],
  () => [`<path d="M86 121q14 20 28 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray=".1 5.2"/><circle cx="100" cy="135" r="4.5" fill="#ff4d7d" stroke="#ffe08a" stroke-width="2"/>`, '<path d="M66 97l-4 8 4 5 4-5zM134 97l-4 8 4 5 4-5z" fill="#ffe08a" stroke="#d99a00"/>'],
];
const FACE = `<ellipse cx="100" cy="79" rx="33" ry="35" fill="${SKIN}"/><circle cx="67" cy="84" r="5.5" fill="${SKIN}"/><circle cx="133" cy="84" r="5.5" fill="${SKIN}"/>
  <ellipse cx="78" cy="94" rx="7" ry="4.5" fill="#ff8f9f" opacity=".5"/><ellipse cx="122" cy="94" rx="7" ry="4.5" fill="#ff8f9f" opacity=".5"/>
  ${[85, 115].map((x, k) => `<ellipse cx="${x}" cy="81" rx="6" ry="7.6" fill="#fff"/><ellipse cx="${x}" cy="82" rx="4.9" ry="6.6" fill="#5b3a29"/><ellipse cx="${x}" cy="83" rx="2.8" ry="4" fill="#1a0f0c"/><circle cx="${x + 1.8}" cy="79" r="1.9" fill="#fff"/><path d="M${x - 7.5} 78q7.5-9 15 0" fill="none" stroke="#2a1713" stroke-width="2.8" stroke-linecap="round"/><path d="M${k ? x + 7 : x - 7} 77l${k ? 4 : -4}-3" stroke="#2a1713" stroke-width="2.4" stroke-linecap="round"/><path d="M${x - 7} 67q7-4 14 0" fill="none" stroke="#7a4a35" stroke-width="2.4" stroke-linecap="round"/>`).join('')}
  <path d="M98 92q2 2 4 0" fill="none" stroke="${SKIN2}" stroke-width="2" stroke-linecap="round"/><path d="M92 99q8 8 16 0-8-2.5-16 0z" fill="#e2425f"/>`;

export function doll(look, { view = '0 0 200 384', label = 'Qizcha' } = {}) {
  const [hair, hc, dress, dc, shoe, sc, head, extra] = look.split('.').map(Number);
  const c = hairColors(hair)[hc];
  const [back, front] = HAIR[hair](c, tone(c, hc === 0 && hair !== 7 ? 0.2 : -0.22));
  const [held, worn] = EXTRA[extra]();
  const feet = SHOES[shoe](COLORS[sc], 91, -1) + SHOES[shoe](COLORS[sc], 109, 1);
  const boots = shoe === 2 && [2, 5, 7].includes(dress); // etik paypoq ustidan, shim va uzun koʻylak ostidan
  return `<svg viewBox="${view}" role="img" aria-label="${label}">${extra === 2 ? held : ''}${hair === 7 ? '' : back}${legs(SKIN)}${boots ? '' : feet}
    ${line(ARM_L, SKIN, 13)}${line(ARM_R, SKIN, 13)}<circle cx="60" cy="206" r="8" fill="${SKIN}"/><circle cx="140" cy="206" r="8" fill="${SKIN}"/><path d="M92 104h16v16l16 6q-3 16-24 16t-24-16l16-6z" fill="${SKIN}"/><path d="M92 113q8 6 16 0v5q-8 6-16 0z" fill="${SKIN2}" opacity=".6"/>
    ${DRESS[dress](COLORS[dc])}${boots ? feet : ''}${hair === 7 ? back : ''}${extra === 2 ? '' : held}${FACE}${front}${HEAD[head]()}${worn}</svg>`;
}
