// Makiyaj saloni mijozi. look satri: soya.kiprik.lab.yonoq.tirnoq.soch.soch rangi.sirg'a.bezak (src/davra/makiyaj.js bilan bir xil).
export const SHADOWS = ['#f3c6a8', '#ff7eb6', '#a25be8', '#3f8cf0', '#35b87a', '#e8b23a', '#9a6038', '#3a3344'];
export const LIPS = ['#e39a8f', '#ff7aa8', '#e0203c', '#8f1230', '#ff6f52', '#8e44b8', '#c98468', '#e8268a'];
export const CHEEKS = ['#f3c6a8', '#ff6f9c', '#ff9466', '#c9764a'];
export const NAILS = ['#f8ccbd', '#e0203c', '#ff8cbf', '#ffffff', '#2c2636', '#eebb3c', '#3f9bf0', '#9b5de5'];
export const HAIRS = ['#33211d', '#6a3d25', '#b36f34', '#e9bd68', '#b8402b', '#e884b8'];
const SCARF = ['#f3e4d0', '#e58aa8', '#8fb8e8', '#b79ae0', '#8ccfb4', '#5b5680'];
export const NAMES = {
  shadow: ['Soyasiz', 'Pushti', 'Binafsha', 'Koʻk', 'Yashil', 'Tilla', 'Jigarrang', 'Qora'],
  lash: ['Tabiiy', 'Ingichka chiziq', 'Uzun kiprik', 'Mushuk koʻz'],
  lips: ['Tabiiy', 'Pushti', 'Qizil', 'Toʻq qizil', 'Marjon', 'Binafsha', 'Nyud', 'Malina'],
  cheek: ['Tabiiy', 'Pushti', 'Shaftoli', 'Bronza'],
  nails: ['Tabiiy', 'Qizil', 'Pushti', 'Oq', 'Qora', 'Tilla', 'Koʻk', 'Binafsha'],
  hair: ['Uzun soch', 'Toʻlqinli', 'Kalta', 'Turmak', 'Ikki dumcha', 'Kokil', 'Jingalak', 'Roʻmol'],
  ear: ['Sirgʻasiz', 'Marvarid', 'Halqa', 'Olmos', 'Yurakcha', 'Milliy'],
  decor: ['Bezaksiz', 'Toj', 'Gullar', 'Bantik', 'Yaltiroq tosh', 'Doʻppi', 'Kapalak'],
};
export const hairColors = (hair) => (hair === 7 ? SCARF : HAIRS);

let uid = 0;
function tone(hex, t) {
  const to = t > 0 ? 255 : 0;
  return `#${[1, 3, 5].map((k) => {
    const v = parseInt(hex.slice(k, k + 2), 16);
    return Math.round(v + (to - v) * Math.abs(t)).toString(16).padStart(2, '0');
  }).join('')}`;
}
const both = (body) => `${body}<g transform="translate(300 0) scale(-1 1)">${body}</g>`;
const FACE = 'M150 58C101 58 82 94 83 140c1 38 14 66 36 84 12 10 21 14 31 14s19-4 31-14c22-18 35-46 36-84 1-46-18-82-67-82z';

// Soch: [orqasi, oldi]. h - rang, d - to'q, l - yorug', g - gradient.
const FRONT = 'M80 150C70 78 104 40 152 40c46 0 78 34 68 110-6-26-14-44-28-56-26 12-62 14-86 2-12 12-20 28-26 54z';
const PART = 'M150 40C102 38 68 76 80 158c6-36 26-66 70-86 44 20 64 50 70 86 12-82-22-120-70-118z';
const shine = (l) => `<path d="M98 82q14-26 44-31M200 78q-8-14-22-22" fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".55"/>`;
const HAIR = [
  (g, d, l) => [`<path d="M150 34C84 34 60 82 62 150c1 58-8 108-14 156h204c-6-48-15-98-14-156 2-68-22-116-88-116z" fill="${g}"/><path d="M66 180q-2 64-9 122M80 210q0 50-6 92M234 180q2 64 9 122M220 210q0 50 6 92" fill="none" stroke="${d}" stroke-width="3" opacity=".6"/>`, `<path d="${PART}" fill="${g}"/><path d="M148 44q-46 14-62 82M152 44q46 14 62 82" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/>${shine(l)}`],
  (g, d, l) => [`<path d="M150 34C92 32 56 70 62 124c-26 14-24 40-10 54-24 18-20 46-4 60-14 22-4 44 10 56 30 14 62 12 92 12s62 2 92-12c14-12 24-34 10-56 16-14 20-42-4-60 14-14 16-40-10-54 6-54-30-92-88-90z" fill="${g}"/><path d="M62 130q-14 24 2 48t-6 60 8 52M238 130q14 24-2 48t6 60-8 52M78 186q-10 26 2 48M222 186q10 26-2 48" fill="none" stroke="${d}" stroke-width="3" opacity=".6"/>`, `<path d="M96 60C60 86 72 132 74 168c10-6 14-20 16-34 10-28 40-40 74-68 14 26 38 34 46 68 2 14 6 28 16 34 2-36 14-82-22-108-30-28-78-28-108 0z" fill="${g}"/><path d="M160 60q-46 24-68 62M168 62q30 18 40 60" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/>${shine(l)}`],
  (g, d, l) => [`<path d="M150 34C84 34 62 84 62 146c0 34 0 60 8 82 22 8 40 2 48-10h64c8 12 26 18 48 10 8-22 8-48 8-82 0-62-22-112-88-112z" fill="${g}"/><path d="M72 160q0 40 8 62M228 160q0 40-8 62" fill="none" stroke="${d}" stroke-width="3" opacity=".6"/>`, `<path d="M78 156C66 78 102 38 150 38s84 40 72 118c-6-18-8-30-10-42-40 8-84 8-124 0-2 12-4 24-10 42z" fill="${g}"/><path d="M110 60q-8 28-6 54M136 52q-6 32-4 66M164 52q6 32 4 66M190 60q8 28 6 54" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/>${shine(l)}`],
  (g, d, l) => [`<circle cx="150" cy="30" r="36" fill="${g}"/><path d="M122 22q28-24 56 2M120 36q30-18 60 2M130 52q20-12 40 0" fill="none" stroke="${d}" stroke-width="3" opacity=".6"/><path d="M150 40C96 40 70 84 80 150h140c10-66-16-110-70-110z" fill="${g}"/>`, `<path d="${FRONT}" fill="${g}"/><path d="M150 44q-36 10-52 46M150 44q36 10 48 46" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/><path d="M84 138q-8 26 2 52M216 138q8 26-2 52" fill="none" stroke="${g}" stroke-width="7" stroke-linecap="round"/>${shine(l)}`],
  (g, d, l) => { const tail = `<path d="M72 96C30 84 14 128 26 170c8 32-4 58-8 80 34 4 58-22 60-56 2-36-10-60-6-98z" fill="${g}"/><path d="M58 108q-24 30-14 72t-10 58" fill="none" stroke="${d}" stroke-width="3" opacity=".6"/><circle cx="72" cy="98" r="11" fill="#ff5d9a"/>`; return [`${both(tail)}<path d="M150 40C96 40 70 84 80 150h140c10-66-16-110-70-110z" fill="${g}"/>`, `<path d="${PART}" fill="${g}"/><path d="M150 42v28" stroke="${d}" stroke-width="3" opacity=".7"/>${shine(l)}`]; },
  (g, d, l) => { const br = [0, 1, 2, 3, 4, 5].map((k) => `<path d="M${72 - k * 2} ${170 + k * 22}c-18 4-16 24 2 26 18-2 20-22 -2-26z" fill="${k % 2 ? d : g}"/><path d="M${72 - k * 2} ${170 + k * 22}c18 4 16 24-2 26-14-4-14-22 2-26z" fill="${g}" opacity=".85"/>`).join(''); return [`<path d="M150 36C90 36 66 84 70 150c0 18-2 26-6 36h40l92-2h40c-4-10-6-18-6-34 4-66-20-114-80-114z" fill="${g}"/>`, `<path d="${PART}" fill="${g}"/><path d="M150 42v28" stroke="${d}" stroke-width="3" opacity=".7"/>${both(br)}${shine(l)}`]; },
  (g, d, l) => { const c = [[92, 52], [118, 34], [150, 27], [182, 34], [208, 52], [70, 80], [230, 80], [58, 112], [242, 112], [54, 146], [246, 146], [58, 180], [242, 180], [68, 212], [232, 212], [84, 238], [216, 238]]; return [`${c.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="29" fill="${g}"/>`).join('')}${c.map(([x, y], k) => `<path d="M${x - 14} ${y + 6}q4-20 20-14t4 18" fill="none" stroke="${k % 2 ? d : l}" stroke-width="3" opacity=".5"/>`).join('')}`, `<path d="${FRONT}" fill="${g}"/>${[[92, 82], [114, 66], [140, 60], [166, 62], [190, 72], [208, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${g}"/><path d="M${x - 9} ${y + 3}q3-13 13-9t2 12" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/>`).join('')}`]; },
  (g, d, l) => [`<path d="M150 26C82 26 58 82 62 150c2 40-14 72-34 98l12 58h220l12-58c-20-26-36-58-34-98 4-68-20-124-88-124z" fill="${g}"/>`, `<path fill-rule="evenodd" d="M150 26C82 26 60 80 64 148c4 52 38 100 86 100s82-48 86-100c4-68-18-122-86-122zM150 66c44 0 62 32 61 74-1 36-14 62-34 78-10 9-18 13-27 13s-17-4-27-13c-20-16-33-42-34-78-1-42 17-74 61-74z" fill="${g}"/><path d="M88 84q18-36 62-38M74 170q8 40 44 64M226 170q-8 40-44 64" fill="none" stroke="${l}" stroke-width="3.5" opacity=".6"/><path d="M92 236q58 40 116 0 18 30 30 70H62q12-40 30-70z" fill="${g}"/><path d="M96 246q50 34 108 4M84 270q64 30 130-4" fill="none" stroke="${d}" stroke-width="3" opacity=".5"/>`],
];

const lips = (c) => `<path d="M122 193q15-7 22-7 6 3 12 0 7 0 22 7-12 8-28 8t-28-8z" fill="${tone(c, -0.14)}"/><path d="M122 193q14 8 28 8t28-8q-8 22-28 22t-28-22z" fill="${c}"/><path d="M138 207q12 5 22 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/><path d="M119 191q3 2 4 3 13 7 27 7t27-7q1-1 4-3" fill="none" stroke="${tone(c, -0.45)}" stroke-width="1.8" stroke-linecap="round"/>`;
function eye(shadow, lash, iris, id) {
  const lid = shadow ? `<path d="M90 146C92 118 108 109 122 111c14 1 21 14 20 33-12-13-38-13-52 2z" fill="url(#s${id})"/>${shadow === 5 || shadow === 2 ? '<path d="M104 122l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.500zM126 119l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#fff" opacity=".9"/>' : ''}` : '<path d="M97 134q16-14 38-4" fill="none" stroke="#dfa27f" stroke-width="2"/>';
  const long = lash === 2 ? 11 : lash === 3 ? 8 : 4;
  const hairs = [[97, 142, -1, -0.5], [102, 136, -0.8, -0.8], [109, 132, -0.45, -1], [117, 130, -0.1, -1], [125, 131, 0.25, -1]].map(([x, y, dx, dy]) => `M${x} ${y}q${dx * long * 0.3} ${dy * long * 0.7} ${dx * long} ${dy * long}`).join('');
  return `${lid}<path d="M94 147q20-28 46 0-8 15-24 15t-22-15z" fill="#fff"/><circle cx="118" cy="146" r="12.5" fill="${iris}"/><circle cx="118" cy="146" r="12.5" fill="none" stroke="${tone(iris, -0.5)}" stroke-width="2"/><circle cx="118" cy="146" r="6.5" fill="#160d12"/><circle cx="122" cy="141" r="4" fill="#fff"/><circle cx="114" cy="151" r="2" fill="#fff" opacity=".8"/>
    <path d="M93 148q20-30 48 0" fill="none" stroke="#241619" stroke-width="${lash ? 4.4 : 2.8}" stroke-linecap="round"/><path d="${hairs}" fill="none" stroke="#241619" stroke-width="${lash > 1 ? 2.6 : 2}" stroke-linecap="round"/><path d="M98 156q18 12 38-3" fill="none" stroke="#b9785c" stroke-width="1.5"/>
    ${lash === 3 ? '<path d="M96 146q-8-4-17-13 3 14 16 20z" fill="#241619"/>' : ''}<path d="M92 112q20-15 46-5" fill="none" stroke="#5a382a" stroke-width="5.5" stroke-linecap="round"/>`;
}
const pearl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff8ee" stroke="#d9c7b4"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.3}" fill="#fff"/>`;
const EAR = [
  '', pearl(82, 180, 7),
  '<circle cx="80" cy="192" r="15" fill="none" stroke="#e9b63c" stroke-width="4.5"/><path d="M68 186q5-8 12-8" fill="none" stroke="#fff3c2" stroke-width="2"/>',
  '<circle cx="82" cy="176" r="4" fill="#eaf6ff" stroke="#9ab8d6"/><path d="M82 180v10" stroke="#c9d8e8" stroke-width="2"/><path d="M82 188l8 11-8 18-8-18z" fill="#d6f0ff" stroke="#7fb4de" stroke-width="1.5"/><path d="M82 188v29M74 199h16" stroke="#fff" stroke-width="1.5"/>',
  '<circle cx="82" cy="176" r="3" fill="#e9b63c"/><path d="M82 204c-15-9-11-20-5-20q4 0 5 5 1-5 5-5c6 0 10 11-5 20z" fill="#ff3d73"/><path d="M76 189q0-2 3-2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>',
  '<circle cx="82" cy="177" r="4.5" fill="#e0344c" stroke="#e9b63c" stroke-width="2"/><path d="M70 186q12-8 24 0l-3 12H73z" fill="#e9b63c"/><circle cx="82" cy="192" r="3.5" fill="#1fa99a"/><path d="M74 199v13M79.5 199v17M85 199v17M90 199v13" stroke="#e9b63c" stroke-width="2.5" stroke-dasharray="3 1.5"/>',
];
const flower = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-9" rx="7" ry="9" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="5" fill="#ffd84d"/></g>`;
const DECOR = [
  '',
  '<path d="M96 62L88 22l28 18 14-28 20 24 20-24 14 28 28-18-8 40q-54-16-108 0z" fill="#ffd23f" stroke="#d99a00" stroke-width="2.5" stroke-linejoin="round"/><path d="M98 58q52-15 104 0" fill="none" stroke="#fff3b8" stroke-width="3"/><circle cx="150" cy="42" r="6.5" fill="#ff3d73"/><circle cx="120" cy="47" r="4.5" fill="#47b9ff"/><circle cx="180" cy="47" r="4.5" fill="#47b9ff"/><circle cx="130" cy="12" r="4" fill="#fff"/><circle cx="170" cy="12" r="4" fill="#fff"/>',
  `${flower(90, 78, 1.15, '#fff')}${flower(110, 56, 1.35, '#ff6b9f')}${flower(138, 45, 1.1, '#ffb3d1')}${flower(76, 104, 0.9, '#ff8f6b')}<path d="M154 46q14-8 22 2-12 8-22-2zM68 122q-10 8-4 18 10-6 4-18z" fill="#4dbb74"/>`,
  '<path d="M196 62L166 40q-8 22 4 40zM196 62l36-16q2 26-14 38z" fill="#ff4d86"/><path d="M196 64l-20 26 14-2 6 10 6-34z" fill="#d92c66"/><path d="M194 62l-18-10M198 62l22-6" stroke="#ffb3cd" stroke-width="3" stroke-linecap="round"/><circle cx="196" cy="62" r="9" fill="#ff7fa8"/>',
  both('<g stroke="#7fc4ff" stroke-width="1"><path d="M84 168l5-6 5 6-5 7z" fill="#dff5ff"/><path d="M95 174l4-5 4 5-4 6z" fill="#ffd9ec"/><path d="M106 178l3.5-4 3.5 4-3.5 5z" fill="#dff5ff"/></g>') + '<path d="M150 84l7 9-7 12-7-12z" fill="#dff5ff" stroke="#7fc4ff" stroke-width="1.5"/><path d="M150 84v21M143 93h14" stroke="#fff"/>',
  '<path d="M88 74q2-46 24-52 38-10 76 0 22 6 24 52-62-20-124 0z" fill="#1d1b29"/><path d="M88 74q62-20 124 0l-2-14q-60-18-120 0z" fill="#d92745"/><path d="M96 65l5-6 5 6-5 5zM121 58l5-6 5 6-5 5zM145 56l5-6 5 6-5 5zM169 58l5-6 5 6-5 5zM194 65l5-6 5 6-5 5z" fill="#ffd84d"/><path d="M118 48q0-20 14-22-5 10 2 20zM182 48q0-20-14-22 5 10-2 20z" fill="#fff"/><path d="M150 24q-7 11 0 22 7-11 0-22z" fill="#fff"/>',
  '<g transform="translate(206 66) rotate(18)"><path d="M0 0C-8-26-38-28-34-8c2 12 22 14 34 8zM0 0c8-26 38-28 34-8-2 12-22 14-34 8z" fill="#7d6bff"/><path d="M0 2c-20 2-24 22-12 24 8 0 12-12 12-24zM0 2c20 2 24 22 12 24-8 0-12-12-12-24z" fill="#ff86c8"/><path d="M0-8v26" stroke="#2c2450" stroke-width="4" stroke-linecap="round"/><path d="M0-8q-3-9-9-11M0-8q3-9 9-11" fill="none" stroke="#2c2450" stroke-width="1.8"/><circle cx="-22" cy="-10" r="4" fill="#fff" opacity=".8"/><circle cx="22" cy="-10" r="4" fill="#fff" opacity=".8"/></g>',
];
const IRIS = ['#6b4226', '#3c7f5a', '#4a6fb5', '#7a5230'];

// theme - mijoz raqami: ko'z rangi va xalati shunga qarab o'zgaradi.
export function face(look, { view = '0 -14 300 320', label = 'Mijoz', theme = 0 } = {}) {
  const [shadow, lash, lip, cheek, nail, hair, hc, ear, decor] = look.split('.').map(Number);
  const id = `f${++uid}`;
  const c = hairColors(hair)[hc];
  const [back, front] = HAIR[hair](`url(#h${id})`, tone(c, hc === 0 ? 0.25 : -0.3), tone(c, 0.45));
  const robe = ['#ff9ec4', '#a99bf5', '#8ed6cc', '#ffc48a'][theme % 4];
  const finger = (x, y, r, h = 62) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-9" y="-6" width="18" height="${h}" rx="9" fill="url(#k${id})" stroke="#dc9f7f" stroke-width="1.5"/><path d="M-6.5 9V-2q0-13 6.5-15 6.5 2 6.5 15V9q-6.5 5-13 0z" fill="${NAILS[nail]}" stroke="${tone(NAILS[nail], -0.25)}"/><path d="M-3-9v11" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/></g>`;
  return `<svg viewBox="${view}" role="img" aria-label="${label}"><defs>
    <linearGradient id="h${id}" x2="0" y2="1"><stop stop-color="${tone(c, 0.16)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${tone(c, -0.18)}"/></linearGradient>
    <radialGradient id="k${id}" cx=".5" cy=".4" r=".7"><stop stop-color="#ffe6d2"/><stop offset=".75" stop-color="#f9cfb0"/><stop offset="1" stop-color="#eeb490"/></radialGradient>
    <linearGradient id="s${id}" x2="0" y2="1"><stop stop-color="${SHADOWS[shadow]}" stop-opacity=".45"/><stop offset=".7" stop-color="${SHADOWS[shadow]}" stop-opacity=".95"/></linearGradient>
    <radialGradient id="c${id}"><stop stop-color="${CHEEKS[cheek]}" stop-opacity=".75"/><stop offset="1" stop-color="${CHEEKS[cheek]}" stop-opacity="0"/></radialGradient></defs>
    ${back}<path d="M126 222h48v34q0 10 30 18l-54 26-54-26q30-8 30-18z" fill="#eeb490"/><path d="M34 306q4-36 62-46 18 32 54 32t54-32q58 10 62 46z" fill="${robe}"/><path d="M96 260q18 34 54 34t54-34" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/>
    ${both(`<ellipse cx="82" cy="156" rx="10" ry="16" fill="#f3bf9e"/>`)}<path d="${FACE}" fill="url(#k${id})"/>
    ${both(`<ellipse cx="104" cy="180" rx="22" ry="15" fill="url(#c${id})"/>${eye(shadow, lash, IRIS[theme % 4], id)}`)}
    <path d="M147 150q-5 18-7 24 4 6 10 6t10-6" fill="none" stroke="#dda07e" stroke-width="2.2" stroke-linecap="round"/><path d="M150 146v20" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".4"/>${lips(LIPS[lip])}
    ${front}${hair === 7 ? '' : both(EAR[ear])}${decor && hair === 7 && decor !== 4 ? `<g transform="translate(0 -8)">${DECOR[decor]}</g>` : DECOR[decor]}
    ${hair === 7 && ear ? `<g transform="translate(68 74)">${EAR[ear]}</g>` : ''}
    ${finger(214, 247, -16)}${finger(233, 239, -5)}${finger(252, 243, 6)}${finger(270, 254, 17)}<path d="M206 306q-2-34 18-36l44 2q18 6 16 34z" fill="#f9cfb0"/></svg>`;
}
