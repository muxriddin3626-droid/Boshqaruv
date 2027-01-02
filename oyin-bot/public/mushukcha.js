// Mushukcha rasmi. mood: want, happy, sad, eat, sleep, love, bath. level 0-3 - o'sgani sari bezagi ko'payadi.
export const COATS = [['#ffb45c', '#f08a2c', '#fff3e0'], ['#a9b4cc', '#7c89a8', '#f4f7ff'], ['#fff6ec', '#ecd3b8', '#ffffff'], ['#6b5a78', '#473a55', '#f3e6f5']];
let uid = 0;
const both = (body) => `${body}<g transform="translate(300 0) scale(-1 1)">${body}</g>`;
const EYES = {
  want: '<ellipse cx="112" cy="122" rx="17" ry="20" fill="#2a1c2e"/><circle cx="118" cy="114" r="7" fill="#fff"/><circle cx="106" cy="130" r="3.5" fill="#fff"/>',
  sad: '<ellipse cx="112" cy="125" rx="16" ry="17" fill="#2a1c2e"/><circle cx="117" cy="118" r="6" fill="#fff"/><path d="M92 104q14 0 26-8" fill="none" stroke="#2a1c2e" stroke-width="4" stroke-linecap="round"/><path d="M100 142q-9 13 0 17 9-4 0-17z" fill="#6fc6ff"/>',
  happy: '<path d="M95 126q17-22 34 0" fill="none" stroke="#2a1c2e" stroke-width="6.5" stroke-linecap="round"/>',
  sleep: '<path d="M95 122q17 14 34 0" fill="none" stroke="#2a1c2e" stroke-width="5.5" stroke-linecap="round"/>',
  love: '<path d="M112 142c-24-14-19-33-9-33q7 0 9 8 2-8 9-8c10 0 15 19-9 33z" fill="#ff3d73"/>',
};
const MOUTH = {
  want: '<path d="M150 146q-2 10-12 9M150 146q2 10 12 9" fill="none" stroke="#2a1c2e" stroke-width="4" stroke-linecap="round"/>',
  sad: '<path d="M139 160q11-11 22 0" fill="none" stroke="#2a1c2e" stroke-width="4" stroke-linecap="round"/>',
  happy: '<path d="M134 147q16 7 32 0-2 21-16 21t-16-21z" fill="#8a2142"/><path d="M142 161q8-5 16 0-3 6-8 6t-8-6z" fill="#ff8aa8"/>',
};
const DRESS = [
  '',
  '<path d="M104 184q46 20 92 0l3 13q-49 20-98 0z" fill="#ff4d7d"/><circle cx="150" cy="207" r="11" fill="#ffd23f" stroke="#d99a00" stroke-width="2"/><path d="M143 207h14M150 207v7" stroke="#8a5a00" stroke-width="2.5"/>',
  '<g transform="translate(206 58) rotate(24)"><path d="M0 0l-28-16q-7 17 2 34zM0 0l28-16q7 17-2 34z" fill="#ff4d86"/><circle r="8" fill="#ff9cc0"/></g>',
  '<path d="M112 48l-7-38 23 16 22-26 22 26 23-16-7 38q-38-12-76 0z" fill="#ffd23f" stroke="#d99a00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="150" cy="30" r="6" fill="#ff3d73"/><circle cx="127" cy="35" r="4" fill="#47b9ff"/><circle cx="173" cy="35" r="4" fill="#47b9ff"/>',
];
// "Mening mushugim" kiyimlari: boshdagilari bosh bilan birga chayqaladi.
const flower = (x, y, c, r = 1) => `<g transform="translate(${x} ${y}) scale(${r})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-8" r="7" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="5.500" fill="#ffd23f"/></g>`;
export const WEAR = {
  bant: DRESS[2], toj: DRESS[3], marjon: `${[...Array(11)].map((_, i) => `<circle cx="${103 + i * 9.4}" cy="${184 + Math.sin((i / 10) * Math.PI) * 17}" r="6" fill="#fff" stroke="#e3cfe0" stroke-width="1.500"/>`).join('')}<path d="M150 224c-15-9-12-20-6-20q4 0 6 5 2-5 6-5c6 0 9 11-6 20z" fill="#ff3d73"/>`,
  sharf: '<path d="M100 178q50 24 100 0l4 20q-54 26-108 0z" fill="#ff5c5c"/><path d="M168 200l26-5 8 48-24 5z" fill="#e23f45"/><path d="M118 186l3 20M138 191l1 20M160 191l-1 20M182 186l-3 20" stroke="#fff" stroke-width="6" opacity=".85"/><path d="M174 222l25-5" stroke="#fff" stroke-width="6" opacity=".85"/>',
  koz: '<path d="M89 112q23-9 46 0 2 27-22 28-25-1-24-28zM165 112q23-9 46 0 1 27-24 28-24-1-22-28z" fill="#2b2140" opacity=".88"/><path d="M135 116q15-6 30 0M89 116l-24-7M211 116l24-7" fill="none" stroke="#2b2140" stroke-width="6"/><path d="M97 118l12-4M173 118l12-4" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>',
  qor: '<path d="M92 62C96 14 150-6 200 22c14 8 22 26 18 40-14-8-24-6-30 2z" fill="#f0344c"/><path d="M88 52q62-22 118 4 8 10 2 20-60-24-120 0-9-12 0-24z" fill="#fff"/><circle cx="220" cy="66" r="13" fill="#fff"/>',
  gul: `<path d="M84 72q66-44 132 0" fill="none" stroke="#5fae4f" stroke-width="8" stroke-linecap="round"/>${flower(88, 68, '#ff8fc0')}${flower(112, 53, '#fff')}${flower(150, 45, '#ff6f9d', 1.35)}${flower(188, 53, '#b79bff')}${flower(212, 68, '#ff8fc0')}`,
  shlyapa: '<ellipse cx="150" cy="58" rx="92" ry="17" fill="#f3d39a"/><path d="M102 54C104 8 196 8 198 54q-48 16-96 0z" fill="#fbe3b4"/><path d="M101 44q49 16 98 0l1 12q-50 16-100 0z" fill="#ff6f9d"/><circle cx="188" cy="50" r="9" fill="#fff"/><circle cx="188" cy="50" r="4" fill="#ffd23f"/>',
};
// wear: { head, eyes, neck } - WEAR kalitlari.
export function cat(mood = 'want', coat = 0, level = 0, wear = {}) {
  const [c, d, w] = COATS[coat % COATS.length];
  const id = `m${++uid}`;
  const eyes = EYES[{ eat: 'happy', bath: 'want' }[mood] || mood];
  const mouth = MOUTH[{ eat: 'happy', love: 'happy', sleep: 'want', bath: 'want' }[mood] || mood];
  const ear = mood === 'sad' ? '<g transform="rotate(-24 96 84)">' : '<g>';
  return `<svg class="kitty ${mood}" viewBox="0 0 300 290" role="img" aria-label="Mushukcha"><defs>
    <radialGradient id="${id}" cx=".45" cy=".3" r=".8"><stop stop-color="${w}" stop-opacity=".55"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></radialGradient></defs>
    <ellipse cx="150" cy="276" rx="98" ry="12" fill="#000" opacity=".16"/>
    <g class="kitty-tail"><path d="M206 254c46 6 66-28 52-58-8-18-28-10-22 6 8 20-10 28-34 22z" fill="${d}"/><path d="M258 196c-8-18-28-10-22 6 8-4 16-6 22-6z" fill="${w}"/></g>
    <path d="M150 158c-52 0-70 48-68 88 1 22 20 30 68 30s67-8 68-30c2-40-16-88-68-88z" fill="url(#${id})"/><path d="M150 196c-26 0-34 28-32 50 2 18 12 26 32 26s30-8 32-26c2-22-6-50-32-50z" fill="${w}"/>
    ${both(`<path d="M104 226q-16 22-10 40 6 12 24 12t20-12q-2-10-10-12" fill="${c}"/><ellipse cx="116" cy="266" rx="21" ry="12" fill="${w}"/><path d="M109 260v9M118 259v10" stroke="${d}" stroke-width="2.5" stroke-linecap="round"/>`)}
    <g class="kitty-head">${both(`${ear}<path d="M72 98C62 60 66 30 76 28c14 0 38 20 50 38z" fill="${d}"/><path d="M82 82c-5-22-3-36 1-38 8 2 20 14 27 24z" fill="#ff9fb6"/></g>`)}
    <path d="M150 48C90 48 56 82 56 126c0 42 36 66 94 66s94-24 94-66c0-44-34-78-94-78z" fill="url(#${id})"/>
    <path d="M136 50l5 26M150 48v32M164 50l-5 26M62 108l24 5M60 126l24 1M238 108l-24 5M240 126l-24 1" stroke="${d}" stroke-width="7" stroke-linecap="round" opacity=".75"/>
    <path d="M150 138c-24-2-40 10-40 26 0 18 20 26 40 26s40-8 40-26c0-16-16-28-40-26z" fill="${w}"/>
    ${both(`${eyes}<ellipse cx="88" cy="148" rx="13" ry="8" fill="#ff7f9f" opacity=".55"/><path d="M106 156l-38-6M106 164l-38 4" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>`)}
    <path d="M141 136q9-4 18 0-2 9-9 11-7-2-9-11z" fill="#ff6f91"/>${mouth}${DRESS.slice(2, level + 1).join('')}${WEAR[wear.eyes] || ''}${WEAR[wear.head] || ''}</g>${level ? DRESS[1] : ''}${WEAR[wear.neck] || ''}</svg>`;
}
