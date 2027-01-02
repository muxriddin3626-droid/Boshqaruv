// "Qanday o'ynaladi?" - har bir o'yin uchun rasmli qisqa qo'llanma.
// Birinchi marta kirganda o'zi ochiladi, keyin ❓ tugmasidan.
import { cardFace, tileShape, shipSvg } from './cards.js';
import { svg as piece } from './pieces.js';
import { doll } from './doll.js';
import { candy, cake, DEFS } from './sweets.js';
import { room } from './xona.js';
import { face as suspect } from './yuz.js';
import { face } from './yuzcha.js';
import { cat } from './mushukcha.js';

const make = (tag, cls = '', html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const pic = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const row = (...items) => `<span class="how-row">${items.join('')}</span>`;
const big = (...emoji) => row(...emoji.map((e) => `<b>${e}</b>`));
const cap = (inner, text) => `<span class="how-cap">${inner}<small>${text}</small></span>`;
const card = (c, cls = '') => `<span class="card ${cls}">${cardFace(c)}</span>`;
const label = (x, y, text, fill = '#fff', size = 13) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}">${text}</text>`;
const arrow = (d, color = '#ffe04d') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;

// Kichik doska: put - { katak: tosh kodi }, dots - yurish mumkin bo'lgan kataklar.
function board(cols, rows, put, dots = [], from = -1) {
  let out = '';
  for (let i = 0; i < cols * rows; i++) {
    const dark = (Math.floor(i / cols) + (i % cols)) % 2;
    out += `<span class="sq${dark ? ' dk' : ''}${dots.includes(i) ? ' to' : ''}${i === from ? ' sel' : ''}">${put[i] ? piece(put[i]) : ''}</span>`;
  }
  return `<span class="how-board" style="--c:${cols}">${out}</span>`;
}

// ---------- Nardi ----------
const wood = '<rect width="260" height="150" rx="8" fill="#4a2a15"/><rect x="5" y="5" width="250" height="140" fill="#e6cfa8"/>';
const points = Array.from({ length: 24 }, (_, i) => {
  const x = 6 + (i % 12) * 20 + (i % 12 > 5 ? 8 : 0);
  const fill = i % 2 ? '#7d3c26' : '#b5713f';
  return `<path d="${i < 12 ? `M${x} 5h20l-10 52z` : `M${x} 145h20l-10-52z`}" fill="${fill}"/>`;
}).join('');
const chip = (x, y, fill = '#fff') => `<circle cx="${x}" cy="${y}" r="9" fill="${fill}" stroke="#444"/>`;
const nardi = (body) => pic(260, 150, wood + points + body);
const dice = (x, y, n) => {
  const at = { 3: [[-6, -6], [0, 0], [6, 6]], 5: [[-6, -6], [6, -6], [0, 0], [-6, 6], [6, 6]], 6: [[-6, -7], [-6, 0], [-6, 7], [6, -7], [6, 0], [6, 7]] }[n];
  return `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="6" fill="#fff" stroke="#333"/>${at.map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="2.6" fill="#222"/>`).join('')}`;
};

// ---------- Dengiz jangi ----------
const sea = (cells, ships = [], extra = '') => {
  let out = '<rect width="180" height="120" rx="8" fill="#1f7fbe"/>';
  for (let i = 1; i < 6; i++) out += `<path d="M${i * 30} 0v120" stroke="#fff" opacity=".3"/>`;
  for (let i = 1; i < 4; i++) out += `<path d="M0 ${i * 30}h180" stroke="#fff" opacity=".3"/>`;
  for (const [c, r, len, tall, sunk] of ships) out += `<svg x="${c * 30}" y="${r * 30}" width="${tall ? 30 : len * 30}" height="${tall ? len * 30 : 30}">${shipSvg(len, tall, sunk)}</svg>`;
  for (const [c, r, kind] of cells) {
    out += kind === 'o' ? `<circle cx="${c * 30 + 15}" cy="${r * 30 + 15}" r="5" fill="#fff"/>` : `<circle cx="${c * 30 + 15}" cy="${r * 30 + 15}" r="10" fill="#ffb020" stroke="#e8401c" stroke-width="5"/>`;
  }
  return pic(180, 120, out + extra);
};

// ---------- Shirinliklar ----------
const sweet = (cols, cells, glow = []) => `<span class="how-sweet" style="--c:${cols}">${DEFS}${cells.map((c, k) => `<i${glow.includes(k) ? ' class="on"' : ''}>${candy(c)}</i>`).join('')}</span>`;
const girl = (look) => `<span class="how-doll">${doll(look)}</span>`;
const tort = (text) => `<span class="how-cake">${cake(text)}</span>`;

const home = (text) => `<span class="how-room">${room(text)}</span>`;
const who = (text, out) => `<span class="how-face${out ? ' ruled' : ''}">${suspect(text)}</span>`;
const word = (letters, marks) => `<span class="how-word">${letters.map((c, k) => `<i class="${marks[k]}">${c}</i>`).join('')}</span>`;

const cubes = (w, text) => `<span class="how-bricks" style="--w:${w}">${[...text].map((x) => `<i class="brick${x === '.' ? '' : ` k${x}`}"></i>`).join('')}</span>`;
const snake = (d, color, x, y) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x}" cy="${y - 4}" r="3" fill="#14122b"/><circle cx="${x}" cy="${y + 4}" r="3" fill="#14122b"/>`;
const grass = (body) => pic(260, 130, `<rect width="260" height="130" rx="10" fill="#17402f"/>${body}`);

// ---------- Rang-barang ----------
const RANG = { r: '#e5383b', y: '#f4b400', g: '#2fa84f', b: '#2b7de9' };
const rang = (c, mark) => pic(66, 94, `<rect width="66" height="94" rx="9" fill="#fff"/><rect x="4" y="4" width="58" height="86" rx="6" fill="${RANG[c] || '#26262b'}"/>
  <ellipse cx="33" cy="47" rx="22" ry="35" fill="#fff" transform="rotate(24 33 47)"/>${label(33, 57, mark, RANG[c] || '#26262b', 26)}`);

const pawn = (x, y, fill) => `<g transform="translate(${x} ${y})"><path d="M-12 14C-10 3-6 0-6-5h12c0 5 4 8 6 19z" fill="${fill}" stroke="#222" stroke-width="1.5"/><circle cy="-9" r="8" fill="${fill}" stroke="#222" stroke-width="1.5"/></g>`;
const track = (n, body, marks = {}) => pic(n * 34, 50, Array.from({ length: n }, (_, i) => `<rect x="${i * 34 + 2}" y="8" width="30" height="34" rx="5" fill="${marks[i] || '#fff'}" stroke="#c9b78f"/>`).join('') + body);

const felt = (body) => pic(150, 170, `<rect width="150" height="170" rx="12" fill="#6b3a1a"/><rect x="10" y="10" width="130" height="150" fill="#23864f"/>${[[12, 12], [138, 12], [12, 85], [138, 85], [12, 158], [138, 158]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#0b0b0b"/>`).join('')}${body}`);
const ball = (x, y, fill) => `<circle cx="${x}" cy="${y}" r="7" fill="${fill}"/>`;

const cells = (cols, rows, put, bg, line = '') => pic(cols * 24, rows * 24, `<rect width="${cols * 24}" height="${rows * 24}" rx="6" fill="${bg}"/>${Array.from({ length: cols * rows }, (_, i) => {
  const [x, y] = [(i % cols) * 24 + 12, Math.floor(i / cols) * 24 + 12];
  return put(i, x, y);
}).join('')}${line}`);

export const GUIDE = {
  chess: ['Shaxmat', 'Raqib shohini qochib boʻlmaydigan qilib qoʻying - bu mot.', [
    [board(4, 3, { 9: 'wn', 2: 'bp' }, [0, 2, 7], 9), 'Oʻz toshingizni bosing. Yura oladigan joylari <b>nuqta</b> bilan koʻrinadi. Shulardan birini bosing.'],
    [board(4, 2, { 1: 'wr', 3: 'bq' }, [2, 3], 1), 'Raqib toshi turgan katakka yursangiz, uni <b>urib olasiz</b>.'],
    [board(4, 3, { 3: 'bk', 2: 'wq', 5: 'wk' }), '<b>Shoh!</b> - shohga hujum, uni darrov qutqarish kerak. Qutqarib boʻlmasa, <b>mot</b> va oʻyin tugaydi.'],
  ]],
  checkers: ['Shashka', 'Raqibning hamma toshini uring yoki yuradigan joy qoldirmang.', [
    [board(4, 3, { 9: 'wm' }, [4, 6], 9), 'Tosh faqat <b>qiyasiga</b>, bir katak oldinga yuradi. Yashil hoshiyali toshni, keyin nuqtani bosing.'],
    [board(4, 4, { 12: 'wm', 9: 'bm' }, [6], 12), 'Raqib toshi yonida, orqasi boʻsh boʻlsa, ustidan sakrab <b>urasiz</b>. <b>Urish majburiy!</b>'],
    [board(4, 4, { 3: 'wd' }, [6, 9, 12]), 'Oxirgi qatorga yetgan tosh <b>damka</b> boʻladi: istalgancha uzoqqa yuradi.'],
  ]],
  four: ['Toʻrtta qator', '4 ta toshingizni ketma-ket terib yuting.', [
    [cells(7, 4, (i, x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${i === 24 ? '#e53935' : i === 25 ? '#fdd835' : '#fff'}"/>`, '#2459b5', arrow('M84 6v58m-9-10 9 10 9-10', '#50c878')), '<b>Ustunni bosing</b>, tosh eng pastga tushadi.'],
    [cells(7, 4, (i, x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${[22, 23, 24, 25].includes(i) ? '#e53935' : [15, 16, 26].includes(i) ? '#fdd835' : '#fff'}"/>`, '#2459b5', arrow('M36 84h72')), '4 tasi yonma-yon, tik yoki qiya tursa - <b>yutdingiz</b>.'],
    [cells(7, 4, (i, x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${[22, 23, 24].includes(i) ? '#fdd835' : i === 25 ? '#e53935' : i === 21 ? '#e53935' : '#fff'}"/>`, '#2459b5'), 'Raqibda 3 ta yigʻilsa, <b>yoʻlini toʻsing</b>.'],
  ]],
  gomoku: ['Besh qator', '5 ta belgingizni ketma-ket qoʻyib yuting.', [
    [cells(7, 4, (i, x, y) => (i === 10 ? label(x, y + 6, '✕', '#d3283c', 20) : `<rect x="${x - 11}" y="${y - 11}" width="22" height="22" fill="none" stroke="#b7cdea"/>`), '#fdfdf8'), '<b>Boʻsh katakni bosing</b>, belgingiz qoʻyiladi. Navbatma-navbat yurasiz.'],
    [cells(7, 4, (i, x, y) => (i > 7 && i < 13 ? label(x, y + 6, '✕', '#d3283c', 20) : i === 16 || i === 17 || i === 4 ? label(x, y + 6, '◯', '#1f55c4', 16) : `<rect x="${x - 11}" y="${y - 11}" width="22" height="22" fill="none" stroke="#b7cdea"/>`), '#fdfdf8', arrow('M28 36h112', '#2e9b4f')), '5 tasi yonma-yon, tik yoki qiya tursa - <b>yutdingiz</b>.'],
    [cells(7, 4, (i, x, y) => (i > 7 && i < 11 ? label(x, y + 6, '◯', '#1f55c4', 16) : i === 11 ? label(x, y + 6, '✕', '#d3283c', 20) : `<rect x="${x - 11}" y="${y - 11}" width="22" height="22" fill="none" stroke="#b7cdea"/>`), '#fdfdf8'), 'Raqibda 3 ta yonma-yon boʻlsa, darrov <b>bir uchini toʻsing</b>.'],
  ]],
  nardi: ['Nardi', '15 ta toshingizni aylantirib uyga olib keling va birinchi boʻlib tashqariga chiqaring.', [
    [nardi(`${[14, 26, 38].map((y) => chip(244, y)).join('')}${arrow('M226 30H22v90h190m-12-10 12 10-12 10')}${label(218, 66, 'BOSH', '#222')}<rect x="134" y="139" width="120" height="6" fill="#2e9b4f"/>${label(196, 98, 'UY', '#17692d', 15)}`), 'Toshlar <b>oʻng tepadan</b> chiqib, shu yoʻldan aylanadi va <b>oʻng pastdagi uyga</b> keladi. Uyning tagida yashil chiziq bor.'],
    [nardi(`${dice(112, 75, 5)}${dice(146, 75, 3)}${chip(124, 16)}${chip(24, 16, '#bfe8c4')}${chip(64, 16, '#bfe8c4')}${arrow('M110 32Q70 58 30 32', '#2e9b4f')}`), 'Zar oʻzi tashlanadi. 5 va 3 tushsa, bitta tosh 5 xona, boshqasi 3 xona yuradi. Bittasi ikkalasini ham yursa boʻladi. <b>Bir xil</b> zar (masalan 4-4) - toʻrt yurish.'],
    [nardi(`${chip(124, 16)}${[14, 26].map((y) => chip(64, y, '#333')).join('')}${arrow('M52 52l24 24m0-24-24 24', '#d6382b')}`), 'Raqib toshi turgan xonaga <b>qoʻyib boʻlmaydi</b>. Bu nardida urish yoʻq. Boshdan har yurishda faqat <b>1 ta</b> tosh olinadi.'],
    [nardi(`<rect x="134" y="139" width="120" height="6" fill="#2e9b4f"/>${[144, 164, 184, 204, 224, 244].map((x) => chip(x, 128)).join('')}${chip(224, 112)}${chip(184, 112)}${arrow('M196 96V70m-10 10 10-10 10 10')}`), '<b>Hamma</b> toshingiz uyga kelgach, ularni tashqariga chiqarasiz. Birinchi tugatgan yutadi.'],
    [row('<span class="how-pt can">⚪</span>', '<b>➜</b>', '<span class="how-pt to"></span>'), 'Qiyin emas: <b>yashil hoshiyali toshni</b> bosing, keyin <b>yashil xonani</b> bosing. Notoʻgʻri yurib boʻlmaydi, ilova oʻzi koʻrsatadi.'],
  ]],
  durak: ['Durak', 'Kartalaringizdan birinchi qutuling. Oxirida qoʻlida karta qolgan - durak.', [
    [row(card('9s'), '<b>➜</b>', card('Js')), 'Sizga karta tashlandi. <b>Xuddi shu belgili kattarogʻi</b> bilan yoping. Tartibi: 6, 7, 8, 9, 10, J, Q, K, A.'],
    [row(card('As'), '<b>➜</b>', card('6h')), '<b>Kozir</b> hammasini yopadi, hatto tuzni ham. Kozir belgisi chap tomonda, koloda tagida turadi.'],
    [row(card('7d'), '<b>+</b>', card('7c')), 'Hujumda istalgan kartani tashlaysiz. Keyin stoldagi bilan <b>bir xil raqamlisini</b> qoʻshsa boʻladi.'],
    [row('<span class="act">✔ Bito</span>', '<span class="act take">✋ Olaman</span>'), '<b>Bito</b> - boshqa tashlamayman, kartalar chiqib ketadi. <b>Olaman</b> - yopolmadim, kartalarni qoʻlimga olaman.'],
  ]],
  domino: ['Domino', 'Toshlaringizni raqibdan oldin tugating.', [
    [pic(104, 44, tileShape('64', 1, 12, true) + tileShape('44', 42, 2, false) + tileShape('42', 63, 12, true)), 'Uchidagi songa <b>xuddi shunday sonli</b> tosh qoʻyiladi: 4 ga 4, 2 ga 2.'],
    [row(pic(20, 41, tileShape('62', 0, 0, false)), `<span class="how-glow">${pic(20, 41, tileShape('52', 0, 0, false))}</span>`, pic(20, 41, tileShape('33', 0, 0, false))), 'Qoʻysa boʻladigan toshlar <b>yorqin</b> turadi. Shuni bosing. Ikkala uchiga ham tushsa, qaysi uchiga ekanini soʻraydi.'],
    [row('<b>🎒</b>', '<b>➜</b>', pic(20, 41, tileShape('53', 0, 0, false))), 'Mos tosh boʻlmasa, bozordan <b>oʻzi olinadi</b>. Bozor ham tugasa, navbat raqibga oʻtadi.'],
    [big('🐟'), '<b>Baliq</b> - ikkalangiz ham yurolmay qoldingiz. Qoʻlidagi nuqtalari <b>kam</b> odam yutadi.'],
  ]],
  sea: ['Dengiz jangi', 'Raqibning yashiringan 10 ta kemasini birinchi boʻlib choʻktiring.', [
    [sea([], [[0, 0, 3], [5, 0, 2, true], [1, 2, 2], [4, 3, 1]]), 'Kemalaringiz tayyor turadi, <b>✅ Tayyor</b> ni bossangiz bas. Koʻchirish uchun kemani, keyin yangi joyini bosing.'],
    [sea([[1, 1, 'o'], [4, 2, 'o'], [3, 1, 'x']], [], label(105, 24, 'tegdi!') + label(45, 80, 'suv')), '<b>Tepadagi katta dengiz - raqibniki.</b> Katakni bosib oʻq uzing. Olov - tegdi, oq nuqta - boʻsh suv.'],
    [sea([[2, 1, 'x']], [], arrow('M97 45h18m-7-7 7 7-7 7M53 45H35m7-7-7 7 7 7M75 23V7m-7 7 7-7 7 7M75 67v16m-7-7 7 7 7-7')), 'Tegdimi? <b>Yana siz otasiz.</b> Kemaning davomi yonida: chap, oʻng, tepa yoki pastni sinang.'],
    [sea([[1, 1, 'o'], [1, 2, 'o'], [1, 0, 'o'], [2, 0, 'o'], [3, 0, 'o'], [4, 0, 'o'], [4, 1, 'o'], [4, 2, 'o'], [3, 2, 'o'], [2, 2, 'o']], [[2, 1, 2, false, true]]), 'Kema butunlay choʻksa, atrofi oʻzi ochiladi: kemalar bir-biriga tegib turmaydi. <b>Pastdagi kichik dengiz - sizniki.</b>'],
  ]],
  mafiya: ['Mafiya', 'Shahar: mafiyani topib chiqaring. Mafiya: oʻzingizni sezdirmang va koʻpchilik boʻlib qoling.', [
    [row(cap('<b>🕶️</b>', 'Mafiya'), cap('<b>🩺</b>', 'Doktor'), cap('<b>🔎</b>', 'Komissar'), cap('<b>🏠</b>', 'Tinch')), 'Sizga <b>yashirin rol</b> tushadi, uni faqat oʻzingiz koʻrasiz. Hech kimga aytish shart emas.'],
    [big('🌙'), '<b>Kecha.</b> Bitta odamni bosing. Mafiya kimnidir oʻyindan chiqaradi, doktor bittasini saqlaydi, komissar kim mafiyaligini tekshiradi. Tinch aholi faqat taxmin qiladi.'],
    [big('☀️', '💬'), '<b>Kunduz.</b> Kim shubhali? Odamni bosib, «🔴 mafiya» yoki «🟢 ishonaman» deng. Gaplaringiz tugasa, «Ovoz berishga oʻtamiz» ni bosing.'],
    [big('🗳️'), '<b>Ovoz.</b> Kim mafiya deb oʻylasangiz, oʻshani bosing. Eng koʻp ovoz olgan oʻyindan chiqadi va roli ochiladi.'],
    [row(cap('<b>🏙️</b>', 'mafiya qolmadi'), cap('<b>🕶️</b>', 'mafiya koʻpaydi')), 'Kecha va kunduz takrorlanadi. Mafiya qolmasa, <b>shahar yutadi</b>. Mafiya qolganlar bilan tenglashsa, <b>mafiya yutadi</b>.'],
  ]],
  ludo: ['Ludo', '2 ta toshingizni birinchi boʻlib uyga 🏠 olib kiring.', [
    [big('🎲', '👆'), 'Navbat kelsa, <b>zarni bosing</b>. Nechta tushsa, toshingiz shuncha katak yuradi.'],
    [row('<b>6</b>', '<b>➜</b>', pic(60, 50, pawn(30, 28, '#2fa84f'))), 'Bazadagi tosh faqat <b>6 tushganda</b> yoʻlga chiqadi. 6 tushsa, yana bir marta tashlaysiz. Ketma-ket uch marta 6 - navbat oʻtadi.'],
    [track(6, `${pawn(17, 26, '#2fa84f')}${pawn(153, 26, '#e5383b')}${arrow('M36 26h92m-9-8 9 8-9 8', '#ffb300')}`), 'Raqib toshi ustiga tushsangiz, u <b>bazasiga qaytadi</b>, siz yana tashlaysiz.'],
    [track(5, `${label(51, 35, '★', '#e0a100', 28)}${pawn(119, 26, '#2fa84f')}${label(119, 46, '★', '#fff', 15)}`, { 1: '#ffe9a8', 3: '#ffe9a8' }), '<b>★ yulduzli katakda</b> toshingizni hech kim ura olmaydi. Bir nechta tosh yura olsa, yonib turganini bosing.'],
  ]],
  rang: ['Rang-barang', 'Kartalaringizni birinchi boʻlib tugating.', [
    [row(rang('r', '5'), '<b>➜</b>', rang('r', '9'), rang('b', '5')), 'Oʻrtadagi kartaga <b>rangi yoki raqami</b> mosini tashlang. Mos kartalar yorqin turadi.'],
    [row(cap(rang('g', '+2'), '2 ta oladi'), cap(rang('y', '⊘'), 'oʻtkazadi'), cap(rang('b', '⇄'), 'teskari')), 'Maxsus kartalar: keyingi odam <b>2 ta karta oladi</b>, <b>navbati oʻtib ketadi</b> yoki <b>yoʻnalish oʻzgaradi</b>.'],
    [row(rang('', '+4'), pic(66, 94, `<rect width="66" height="94" rx="9" fill="#26262b"/><path d="M8 8h25v39H8z" fill="${RANG.r}"/><path d="M33 8h25v39H33z" fill="${RANG.b}"/><path d="M8 47h25v39H8z" fill="${RANG.y}"/><path d="M33 47h25v39H33z" fill="${RANG.g}"/>`)), 'Qora kartada <b>rangni oʻzingiz tanlaysiz</b>. +4 dan keyin keyingi odam 4 ta karta oladi.'],
    [row('<span class="card back"></span>', '<b>👆</b>'), 'Mos karta yoʻqmi? <b>«Karta olish»</b> ni bosing.'],
  ]],
  bilimdon: ['Bilimdon', '10 ta savolda eng koʻp ochko toʻplang.', [
    [big('❓', '👆'), 'Hammaga <b>bir xil savol</b> chiqadi. 4 ta javobdan bittasini bosing. Vaqt - 15 soniya.'],
    [row(cap('<b>⚡</b>', '200 gacha'), cap('<b>🐢</b>', '100')), 'Toʻgʻri javob - kamida 100 ochko. <b>Qancha tez</b> bossangiz, shuncha koʻp. Xato javobga ochko yoʻq.'],
  ]],
  koprik: ['Koʻprik', 'Birga koʻprik quring va oʻrtada uchrashing.', [
    [big('🙋‍♂️', '🌉', '🙋‍♀️'), 'Siz va sherigingiz <b>bir jamoasiz</b>. Har biringiz oʻz tomoningizdan 6 ta taxta qoʻyasiz.'],
    [big('🪵', '👇'), 'Taxta tebranadi. Sariq katak ustiga kelganda <b>bosing</b>.'],
    [big('❤️', '❤️', '❤️'), 'Beshta yurak umumiy. Beshta taxta suvga tushsa, koʻprik quladi. Vaqt - 90 soniya.'],
  ]],
  oyla: ['Bir xil oʻylaymizmi?', 'Sherigingiz bilan bir xil javob yozing.', [
    [big('💭', '✍️'), 'Ikkalangizga <b>bitta savol</b> chiqadi. Javobni yozing, sherigingiz uni koʻrmaydi.'],
    [big('🍉', '❤️', '🍉'), 'Javoblar <b>bir xil</b> chiqsa, yurak yonadi. Oʻzingizga emas, ikkalangizga mos javobni oʻylang.'],
    [big('💞'), '8 savoldan <b>4 tasi</b> bir xil chiqsa, ikkalangiz yutasiz!'],
  ]],
  ikkirasm: ['Bitta rasm, ikki qoʻl', 'Bitta qahramonni ikkalangiz chizasiz.', [
    [big('👆', '🖌', '👇'), 'Biringiz <b>boshini</b>, biringiz <b>tanasini</b> chizasiz. Bir-biringiznikini koʻrmaysiz.'],
    [row(pic(120, 60, '<rect width="120" height="60" rx="8" fill="#fff"/><path d="M42 44v16M78 44v16" stroke="#ff4d8d" stroke-width="7"/>')), '<b>Pushti belgilar</b> - boʻyin joyi. Shu yerdan boshlasangiz, rasm ulanib chiqadi.'],
    [big('🎨', '😂', '❤️'), 'Keyin rasm birlashadi va ikkalangiz <b>yurak</b> bilan baholaysiz.'],
  ]],
  krokodil: ['Krokodil', 'Rasmga qarab soʻzni toping va eng koʻp ochko yigʻing.', [
    [big('✏️', '🎨'), 'Navbat sizga kelsa, 3 ta soʻzdan birini tanlab, uni <b>barmoq bilan chizasiz</b>. Harf yozish mumkin emas.'],
    [row(pic(90, 80, '<path d="M15 40 45 14l30 26v32H15z" fill="#fff" stroke="#1c1c1e" stroke-width="3"/><path d="M38 72V52h14v20" fill="none" stroke="#8b5a2b" stroke-width="3"/>'), '<b>➜</b>', '<span class="act">uy</span>'), 'Boshqa odam chizsa, <b>nima ekanini yozib yuborasiz</b>. Xato boʻlsa, yana yozaverasiz.'],
    [row(cap('<b>⚡</b>', '150 gacha'), cap('<b>✏️</b>', '+40')), '<b>Qancha tez</b> topsangiz, shuncha koʻp ochko. Chizgan odam har topgan kishi uchun 40 ochko oladi.'],
  ]],
  haqiqat: ['Haqiqat yoki jasorat', 'Bir-biringizni yaxshi biling: toʻgʻri topgan ochko oladi.', [
    [row(cap('<b>😇</b>', 'Haqiqat'), cap('<b>😈</b>', 'Jasorat')), 'Navbat kelsa, bittasini tanlaysiz: <b>savolga rostini aytish</b> yoki <b>topshiriq</b>.'],
    [big('⏰', '🏃', '🏫'), 'Jasoratda kulgili vaziyat chiqadi. Uni <b>3 ta emoji</b> bilan koʻrsatasiz. Masalan, bu - darsga kechikkan oʻquvchi.'],
    [row(cap('<b>✅</b>', '+100'), cap('<b>🎤</b>', '+50')), 'Boshqalar 4 ta javobdan <b>toʻgʻrisini topadi</b>: +100. Navbatdagi odam har topgan kishi uchun +50 oladi.'],
  ]],
  moda: ['Moda bellashuvi', '3 ta mavzuda eng koʻp ochko toʻplang.', [
    [row('<b>🏖️</b>', '<b>➜</b>', girl('2.3.2.5.3.3.3.6')), 'Tepada <b>mavzu</b> chiqadi. Qizchani shu mavzuga mos kiyintiring. Masalan, dengiz boʻyiga - yozgi koʻylak, shlyapa va koʻzoynak.'],
    [row(cap('<b>💇‍♀️</b>', 'Soch'), cap('<b>👗</b>', 'Kiyim'), cap('<b>👠</b>', 'Oyoq'), cap('<b>👒</b>', 'Bosh')), 'Boʻlimni bosing, yoqqanini tanlang, <b>rangini</b> oʻzgartiring. Tugatgach, <b>«Tayyor, sahnaga!»</b> ni bosing.'],
    [row(girl('0.0.0.0.1.0.1.7'), '<b>❤️</b>', girl('4.0.1.1.4.1.2.3')), 'Hamma qizcha sahnaga chiqadi, kimniki ekani yashirin. <b>Eng yoqqanini bosing.</b> Oʻzingiznikiga ovoz berib boʻlmaydi.'],
    [row(cap('<b>❤️</b>', '+50'), cap('<b>🎯</b>', '100 gacha')), 'Har bir ovoz - 50 ochko. Kiyim <b>mavzuga qancha mos</b> boʻlsa, yana 100 gacha ochko.'],
  ]],
  shirinlik: ['Shirinliklar jangi', '20 ta yurishda raqibdan koʻp ochko yigʻing.', [
    [row(sweet(3, ['0', '0', '3', '4', '2', '0'], [2, 5]), '<b>➜</b>', sweet(3, ['0', '0', '0', '4', '2', '3'], [0, 1, 2])), 'Shirinlikni <b>barmoq bilan yoniga suring</b>. 3 ta bir xili yonma-yon kelsa, portlaydi va ochko beradi.'],
    [row(cap(sweet(1, ['0h']), '4 ta'), cap(sweet(1, ['2b']), 'burchak'), cap(sweet(1, ['*']), '5 ta')), '4 ta yoki koʻproq kelsa, <b>kuchli shirinlik</b> chiqadi: yoʻl-yoʻli butun qatorni, ramkalisi atrofini, shokolad shar esa bir rangning hammasini olib ketadi.'],
    [big('⚡', '🔥'), 'Tushgan shirinliklar yana oʻzi portlasa, ochko <b>2, 3, 4 barobar</b> boʻladi. Kuchlilarni bir-biriga surib koʻring!'],
    [row(cap('<b>⏱️</b>', '2 daqiqa'), cap('<b>👭</b>', 'bir xil maydon')), 'Hammada maydon bir xil va hamma <b>bir vaqtda</b> oʻynaydi. Kutib turish yoʻq.'],
  ]],
  tort: ['Tort ustasi', '6 ta buyurtmada eng koʻp ochko toʻplang.', [
    [row('<b>👵🏻</b>', tort('312.2.1.0')), 'Mijoz tortini <b>bir necha soniya</b> koʻrsatadi. Qavatlar rangini pastdan tepaga eslab qoling.'],
    [row(tort('31.0.-.0'), '<b>➜</b>', tort('312.2.1.0')), 'Keyin oʻzingiz bezaysiz: <b>qavat, krem, bezak, sham</b>. Adashsangiz, ⌫ oxirgi qavatni olib tashlaydi.'],
    [row(cap('<b>🎯</b>', '100 gacha'), cap('<b>⚡</b>', '+50 gacha')), 'Har toʻgʻri qism uchun ochko bor. <b>Xatosiz</b> tortga tezlik uchun yana 50 gacha qoʻshiladi. Borgan sari qiyinlashadi.'],
  ]],
  juft: ['Juftini top', 'Raqiblardan koʻp juft toping.', [
    [row('<span class="how-pair">🎀</span>', '<span class="how-pair on">🐱</span>', '<span class="how-pair on">🐱</span>'), 'Navbat kelsa, <b>2 ta karta oching</b>. Rasmlari bir xil boʻlsa, juft sizniki.'],
    [big('🎉', '👆'), 'Topsangiz, <b>yana siz ochasiz</b>. Topmasangiz, kartalar yopiladi va navbat oʻtadi.'],
    [big('👀', '🧠'), 'Boshqalar ochgan kartalarga ham qarang va <b>qayerda nima borligini eslab qoling</b>.'],
  ]],
  bilasan: ['Meni bilasanmi?', 'Sherigingiz javoblarini koʻproq toping.', [
    [row(cap('<b>🏖️</b>', 'Dengiz'), cap('<b>⛰️</b>', 'Togʻ')), 'Savol chiqadi. Avval <b>oʻzingiz</b> nimani tanlashingizni bosing.'],
    [big('💭', '🤔'), 'Keyin <b>sherigingiz nimani tanlashini</b> toping. U ham siz haqingizda oʻylayapti.'],
    [row(cap('<b>💡</b>', 'Topsangiz +1'), cap('<b>💞</b>', 'Moslik')), '8 ta savoldan keyin <b>moslik foizi</b> chiqadi: nechta javobingiz bir xil boʻlgani.'],
  ]],
  aybdor: ['Kim aybdor?', 'Aybdorni raqibdan oldin va kam savol bilan toping.', [
    [row(who('111000'), who('000101'), who('120020')), '12 gumondor bor, ulardan <b>bittasi aybdor</b>. Hammaning koʻrinishi har xil.'],
    [row('<span class="how-ask">Koʻzoynak?</span>', '<b>➜</b>', cap('<b>✅</b>', 'Ha')), 'Pastdagi <b>savolni bosing</b>. Javobni faqat siz koʻrasiz. Har savol 10 ochkoga tushadi.'],
    [row(who('111000'), who('000101', true), who('120020', true)), 'Javobga <b>mos kelmaganlarni bosib oʻchiring</b>. Adashsangiz, yana bosing, qaytadi.'],
    [big('🚨', '👉'), 'Bitta odam qolganda <b>«Aybdor»</b> tugmasi yonadi. Xato ayblasangiz, 30 ochko ketadi.'],
  ]],
  xona: ['Uy dizayni', '3 ta mijozga eng mos xonani bezang.', [
    [row('<b>👵🏻</b>', cap('<b>🧡</b>', 'Iliq rang'), cap('<b>⭐️</b>', 'Shart'), cap('<b>💰</b>', 'Byudjet')), 'Mijoz <b>uslub, rang</b> va albatta boʻlishi kerak narsani aytadi. Masalan, milliy xona.'],
    [home('0.2.4.4.4.4.5'), 'Boʻlimdan jihoz tanlang, u darrov xonada koʻrinadi. Hammasi <b>bitta uslubda</b> boʻlsin.'],
    [big('💰', '🤔'), 'Raqam - narxi. <b>Byudjetdan oshib ketmang</b>: qimmatini arzonrogʻiga almashtiring. Devor va parda bepul.'],
    [row(cap('<b>✅</b>', '+10'), cap('<b>⭐️</b>', '+30'), cap('<b>⚡</b>', '+30 gacha')), 'Har mos narsa 10, mijozning sharti 30 ochko. Hammasi mos boʻlsa, <b>tezlik uchun</b> ham ochko bor.'],
  ]],
  soz: ['Soʻz topish', 'Yashirin soʻzni kam urinishda toping.', [
    [word(['B', 'A', 'H', 'O', 'R'], ['g', '', 'y', '', 'g']), '5 harfli soʻz yozing va <b>«Tekshirish»</b> ni bosing. Tepada soʻz qaysi mavzudan ekani yozilgan.'],
    [row(cap(word(['B'], ['g']), 'joyida'), cap(word(['H'], ['y']), 'bor'), cap(word(['A'], ['']), 'yoʻq')), '<b>Yashil</b> - harf oʻz joyida. <b>Sariq</b> - soʻzda bor, joyi boshqa. <b>Toʻq</b> - bunday harf yoʻq.'],
    [word(['Oʻ', 'Gʻ', 'Sh', 'Ch'], ['g', 'g', 'g', 'g']), 'Oʻ, Gʻ, Sh, Ch - <b>bitta harf</b> hisoblanadi. Masalan, «quyosh» 5 harfli.'],
    [row(cap('<b>1️⃣</b>', '120'), cap('<b>3️⃣</b>', '80'), cap('<b>6️⃣</b>', '20')), '6 ta urinish bor. Qancha <b>tez topsangiz</b>, shuncha koʻp ochko.'],
  ]],
  kubik: ['Kubiklar jangi', '2 daqiqada raqibdan koʻp ochko yigʻing.', [
    [row(cubes(2, '3.33'), cubes(3, '111'), cubes(2, '2222')), 'Pastda 3 ta shakl bor. Istaganini <b>barmoq bilan maydonga suring</b>. Raqibga ham aynan shu shakllar tushadi.'],
    [cubes(8, '..4..5..0011223300...55.'), 'Qator yoki ustun <b>toʻlsa, portlaydi</b> va joy ochiladi.'],
    [row(cap('<b>💥</b>', '1 qator +10'), cap('<b>💥💥</b>', '2 qator +30')), 'Bir yoʻla koʻp qator yoki <b>ketma-ket portlatsangiz</b>, ochko koʻpayib boradi.'],
    [big('🧹', '−30'), 'Joy qolmasa, maydon tozalanadi, lekin <b>30 ochko</b> ketadi. Shoshilib toʻldirib qoʻymang.'],
  ]],
  poyga: ['Yugurish poygasi', 'Raqibdan uzoqroq yuguring, koʻproq tanga oling.', [
    [big('👈', '🏃', '👉'), 'Oʻzi yuguradi. Barmoqni <b>chapga yoki oʻngga suring</b>, yoʻlak oʻzgaradi.'],
    [row(cap('<b>👆</b>', 'sakrash'), cap('<b>🚧</b>', 'past toʻsiq')), 'Past toʻsiq chiqsa, <b>tepaga suring</b>, sakrab oʻtadi.'],
    [row(cap('<b>🚃</b>', 'aylanib oʻting'), cap('<b>❤️</b>', '3 ta jon')), 'Vagondan sakrab boʻlmaydi, <b>boshqa yoʻlakka oʻting</b>. 3 marta urilsangiz, yugurish tugaydi.'],
    [row(cap('<b>📏</b>', '1 m = 1'), cap('<b>🪙</b>', '+3'), cap('<b>🏁</b>', 'jon +30')), 'Yoʻl <b>hammaga bir xil</b>. Marraga yetsangiz, qolgan har jon uchun 30 ochko qoʻshiladi.'],
  ]],
  ilon: ['Ilonlar jangi', '3 ta raundda oxirgi boʻlib qoling.', [
    [grass(snake('M40 95H120V45H165', '#35d07f', 166, 45) + '<text x="205" y="56" font-size="32">🍎</text>'), 'Ilon oʻzi yuradi. <b>Barmoqni suring</b>, oʻsha tomonga buriladi. Sizniki oq hoshiyali.'],
    [grass(snake('M30 65H150', '#35d07f', 151, 65) + snake('M190 20V110', '#ff6b7d', 190, 110) + '<text x="152" y="50" font-size="30">💥</text>'), 'Devorga, oʻzingizga yoki <b>boshqa ilonga urilsangiz</b>, raunddan chiqasiz. Raqib yoʻlini toʻsing!'],
    [row(cap('<b>🍎</b>', '+1'), cap('<b>🐍</b>', 'uzayadi')), 'Olma yesangiz uzayasiz. Boshma-bosh urilishda <b>uzuni qoladi</b>.'],
    [grass('<rect x="6" y="6" width="248" height="118" rx="8" fill="none" stroke="#eb462d" stroke-width="13"/>' + snake('M90 65H160', '#35d07f', 161, 65)), 'Birozdan keyin chetlari qizarib, <b>maydon torayadi</b>. Oʻrtaga qochib oling.'],
  ]],
  shar: ['Sharlar poygasi', '3 ta poygada sharingiz oldinroq yetib borsin.', [
    [row(cap('<b>🔴</b>', 'shar'), cap('<b>📍</b>', 'viloyat'), cap('<b>⚽️</b>', 'jamoa')), 'Avval <b>shar tanlaysiz</b> va ustiga ismingiz, viloyatingiz yoki jamoangizni yozasiz.'],
    [row(cap('<b>⬅️</b>', 'chapga'), cap('<b>⬇️</b>', 'pastga'), cap('<b>➡️</b>', 'oʻngga')), 'Shar oʻzi dumalaydi. Har poygada uni <b>3 marta turtib</b> yuborasiz: tugma bilan yoki barmoqni surib.'],
    [big('🎯', '💨'), 'Shoshilmang: turtishni <b>qiya yoʻlda</b> yoki qoziqqa tiqilganda ishlating. Raqibni ham urib yuborsa boʻladi!'],
    [row(cap('<b>🏁</b>', '3 ta poyga'), cap('<b>+10</b>', 'har raqibga')), 'Ortda qolgan <b>har bir raqib uchun 10 ochko</b>. Yoʻl har poygada yangi.'],
  ]],
  meva: ['Meva qoʻshish', 'Mevalarni qoʻshib, tarvuzgacha yeting.', [
    [big('👆', '🍓', '⬇️'), 'Barmoqni idish ustida <b>suring</b>, qoʻyib yuborsangiz meva tushadi.'],
    [big('🍒', '➕', '🍒', '➡️', '🍓'), 'Ikkita <b>bir xil meva</b> tegsa, kattarogʻiga aylanadi. Qancha katta boʻlsa, shuncha koʻp ochko.'],
    [big('🍓', '🍊', '🍎', '🍍', '🍉'), 'Tartibi pastda turadi. Eng kattasi <b>tarvuz</b>!'],
    [big('⚠️', '🫙', '😱'), 'Mevalar qizil chiziqdan oshib qolsa, idish tozalanadi va <b>50 ochko</b> ketadi.'],
  ]],
  pufak: ['Pufakchalar jangi', '2 daqiqada raqibdan koʻp ochko yigʻing.', [
    [big('👆', '🎯', '🔴'), 'Barmoqni bosib <b>nishonga oling</b>, qoʻyib yuborsangiz pufakcha uchadi. Devordan qaytarish ham mumkin.'],
    [big('🔴', '🔴', '🔴', '💥'), '<b>3 ta bir xil rang</b> yonma-yon kelsa yoriladi. Ostida osilib qolganlari ham tushib ketadi.'],
    [big('💥', '➡️', '😈'), 'Bir otishda <b>7 ta yoki koʻproq</b> yorsangiz, raqibga yangi qator tushadi.'],
    [row(cap('<b>⚪️⚪️⚪️</b>', 'xato soni')), 'Yorolmasangiz nuqtalar kamayadi, tugasa sizga <b>yangi qator</b> tushadi. Pastki chiziqqa yetkazmang!'],
  ]],
  harf: ['Harflardan soʻz', 'Harflardan raqibdan koʻp soʻz tuzing.', [
    [big('🅰️', '〰️', '🅾️'), 'Harflarni <b>barmoq bilan ulang</b> va qoʻyib yuboring. Kamida 3 ta harf kerak.'],
    [row(cap('<b>+10</b>', '3 harf'), cap('<b>+35</b>', '5 harf'), cap('<b>+80</b>', '7 harf')), '<b>Uzun soʻz</b> koʻproq ochko beradi. Adashsangiz ochko ketmaydi.'],
    [row(cap('<b>Sh</b>', 'bitta'), cap('<b>Oʻ</b>', 'bitta'), cap('<b>🔄</b>', 'aralashtirish')), 'Sh, Ch, Oʻ, Gʻ <b>bitta harf</b> hisoblanadi. Oʻrtadagi tugma harflarni aralashtiradi.'],
    [big('1️⃣', '2️⃣', '🏆'), '<b>Ikki raund</b>, hammaga bir xil harflar. Oxirida topilmagan soʻzlarni ham koʻrasiz.'],
  ]],
  mushuk: ['Mushukcha tarbiyasi', 'Mushukchangizni raqibnikidan baxtliroq qiling.', [
    [row(`<span class="how-cat">${cat('want', 0, 0)}</span>`, cap('<b>🐟</b>', 'istagi')), 'Pufakchada mushukcha <b>nima xohlashi</b> chiqadi. Pastdan oʻshani tanlang.'],
    [big('🛁', '🧶', '🤚', '😴'), 'Keyin ishni bajaring: koʻpikni yoring, koptokni tuting, <b>barmoq bilan silang</b>, chiroqlarni oʻchiring.'],
    [big('⚡️', '💖', '➕'), '<b>Tez</b> bajarsangiz va ketma-ket adashmasangiz, koʻproq ochko. Notoʻgʻri tanlasangiz 3 ochko ketadi.'],
    [row(...[1, 2, 3].map((n) => `<span class="how-cat">${cat('happy', n, n)}</span>`)), 'Mushukcha ulgʻayadi: <b>qoʻngʻiroqcha, bantik va toj</b> oladi. Kutib qolsa, xafa boʻladi.'],
  ]],
  makiyaj: ['Makiyaj saloni', '3 ta mijozga eng chiroyli makiyajni qiling.', [
    [row(`<span class="how-face">${face('0.0.0.0.0.1.1.0.0')}</span>`, '<b>➡️</b>', `<span class="how-face">${face('5.2.2.1.3.1.1.1.1')}</span>`), 'Mijoz <b>nima xohlashini</b> aytadi: masalan, tilla soya, qizil lab va toj.'],
    [big('🎨', '👄', '💅', '💇‍♀️'), 'Boʻlimni bosing va rang tanlang, mijoz <b>koʻzguda jonli</b> oʻzgaradi: koʻz soyasi, kiprik, lab, yonoq, tirnoq, soch, sirgʻa, bezak.'],
    [big('🤍', '➡️', '❤️'), 'Keyin hammaniki yonma-yon chiqadi. <b>Kimniki ekani yashirin</b>, eng yoqqaniga ovoz bering.'],
    [row(cap('<b>🎯</b>', '100 gacha'), cap('<b>❤️</b>', '+50')), 'Mijoz soʻraganiga moslik <b>100 ochkogacha</b>, har bir ovoz <b>50 ochko</b>.'],
  ]],
  yashirin: ['Yashirin buyumlar', 'Buyumlarni raqibdan oldin toping.', [
    [row(cap('<b>🗝️</b>', 'Kalit'), cap('<b>💍</b>', 'Uzuk'), cap('<b>🦋</b>', 'Kapalak')), 'Pastda <b>topish kerak boʻlgan</b> 10 ta buyum turadi. Ularni katta rasmdan qidiring.'],
    [big('👆', '🗝️', '✅'), 'Topsangiz <b>ustiga bosing</b>: +10 ochko. Kim birinchi bossa, oʻshaniki.'],
    [big('❌', '⏳', '➖'), 'Boshqa narsani bossangiz 2 ochko ketadi va <b>bir zum</b> kutasiz. Shoshib bosmang!'],
    [big('1️⃣', '2️⃣', '3️⃣', '✨'), '<b>3 ta rasm</b>, har biri qiyinroq. Vaqt tugayotganda ✨ qayerga qarashni koʻrsatadi.'],
  ]],
  kafe: ['Kafe bekasi', 'Mijozlarni xursand qilib, choychaqa yigʻing.', [
    [big('👩', '💭', '☕️'), 'Mijoz tepasida <b>nima xohlashi</b> turadi. Pastdan oʻsha taomni bosing, tayyorlana boshlaydi.'],
    [big('☕️', '✅', '👉', '😍'), 'Yashil boʻlsa tayyor: <b>yana bir marta bosing</b>, taom mijozga oʻzi boradi.'],
    [big('⏱', '😠', '💸'), 'Tez bersangiz <b>choychaqa koʻproq</b>. Chizigʻi tugagan mijoz ketib qoladi, 10 ochko yoʻqoladi.'],
    [big('🥟', '🍩', '🔥'), '<b>Somsa va ponchik</b> uzoq tursa kuyib ketadi. Bir vaqtda bir nechtasini pishiravering!'],
  ]],
  avto: ['Mashina poygasi', '3 aylana, 6 ta mashina. Raqibdan oldin marraga yeting.', [
    [row(cap('<b>◀ ▶</b>', 'burish'), cap('<b>🟢</b>', 'gaz'), cap('<b>🔴</b>', 'tormoz')), 'Chap qoʻl bilan <b>◀ ▶ bosib buring</b>, oʻng qoʻl bilan <b>Gazni bosib turing</b>. Tezlik katta boʻlsa <b>Tormoz</b> bosing.'],
    [row(cap('<b>◀ ▶</b>', 'tugma'), cap('<b>🏎</b>', 'rul'), cap('<b>👆</b>', 'barmoq')), 'Boshida pastdan <b>oʻzingizga qulayini tanlang</b>: tugma, rul yoki barmoq. Poyga paytida chapdagi <b>🎮</b> bilan almashtirasiz. Barmoqda gaz oʻzi bosiladi.'],
    [row(cap('<b>🔴🔴🔴</b>', 'kuting'), cap('<b>🟢🔥</b>', 'bosing!')), '<b>Start turbosi</b>: chiroq yashil boʻlishi bilan 🔥 tugmani bosing, mashina otilib chiqadi.'],
    [row(cap('<b>⚡️</b>', 'ballon'), cap('<b>🔥</b>', 'nitro')), 'Koʻk ballonlarni yigʻing va <b>toʻgʻri yoʻlda 🔥 Nitro</b> bosing. Koʻk oʻqli yoʻlak <b>tekin turbo</b> beradi.'],
    [big('↪️', '💨', '⚡️'), '<b>Drift</b>: burilishning ichki tomonini ushlab turing, tormozni bir bosib olsangiz tezroq toʻladi. Chiziq toʻlsa, burilish oxirida tekin turbo.'],
    [row(cap('<b>🏎🏎</b>', 'izidan'), cap('<b>🛫</b>', 'tramplin')), 'Raqibning <b>orqasidan yursangiz</b> tezlashasiz, keyin quvib oʻting. <b>Tramplin</b> konuslar ustidan uchiradi.'],
    [big('🚧', '💧', '🤖'), 'Konus sekinlatadi, koʻlmak sirpantiradi. 🤖 mashinalar yoʻlni gavjum qiladi, gʻolib esa <b>oʻyinchilar orasidan</b> chiqadi.'],
  ]],
  boks: ['Boks', 'Ikki raundda gʻolib boʻling.', [
    [row(cap('<b>👊</b>', 'tez zarba'), cap('<b>💥</b>', 'kuchli zarba')), 'Koʻk bokschi sizniki. <b>Tez zarba</b> oz zarar qiladi, <b>kuchli zarba</b> sekin, lekin uch barobar ogʻir.'],
    [row(cap('<b>🛡</b>', 'himoya'), cap('<b>💨</b>', 'chap berish')), '<b>Himoyani ushlab turing</b>: tez zarbalar deyarli oʻtmaydi. Kuchli zarba kelsa, <b>chap bering</b>!'],
    [big('💨', '😵', '💥'), 'Zarbasi havoga ketgan raqib <b>ochilib qoladi</b>. Shu payt kuchli uring, zarar koʻproq boʻladi.'],
    [row(cap('<b>🟩</b>', 'jon'), cap('<b>🟦</b>', 'kuch')), 'Har harakat <b>kuch</b> oladi. Tinmay bossangiz charchab qolasiz, biroz kutsangiz toʻladi.'],
  ]],
  basket: ['Basketbol', '5 raundda raqibdan koʻp ochko yigʻing.', [
    [big('👇', '🏀', '↗️'), 'Navbatingizda toʻpni <b>orqaga torting</b> va qoʻyib yuboring. Qancha koʻp tortsangiz, shuncha uzoq uchadi.'],
    [row(cap('<b>+3</b>', 'toza'), cap('<b>+2</b>', 'tegib')), 'Halqa va shitga <b>tegmay tushsa 3 ochko</b>, tegib tushsa 2 ochko.'],
    [big('🏀', '📍', '🤔'), 'Savat <b>har raundda boshqa joyda</b>, ikkalangizga bir xil. Raqib qanday otganiga qarab oling.'],
    [big('🔥', '✖️2️⃣', '🔥'), '<b>Oxirgi raundda</b> ochko ikki barobar. Durang boʻlsa, qoʻshimcha raund oʻynaladi.'],
  ]],
  xokkey: ['Aeroxokkey', 'Birinchi boʻlib 7 ta gol uring.', [
    [row(cap('<b>🔵</b>', 'sizniki'), cap('<b>🔴</b>', 'raqib')), 'Pastdagi <b>koʻk bita</b> sizniki. Uni barmoq bilan suring, qoʻlingiz ketidan yuradi.'],
    [big('🏒', '🥅'), 'Shaybani urib <b>tepadagi darvozaga</b> kiriting. Bita faqat oʻz yarmingizda yuradi.'],
    [big('💨', '↗️'), 'Tez surib ursangiz, shayba <b>tez uchadi</b>. Devordan qaytarib urish ham mumkin.'],
    [row(cap('<b>7️⃣</b>', 'gol'), cap('<b>⏱</b>', '3,5 daqiqa')), 'Vaqt tugasa, <b>oldinda turgan yutadi</b>. Teng boʻlsa, keyingi gol hal qiladi.'],
  ]],
  bomba: ['Bombachi', '3 ta raundda oxirgi boʻlib qoling.', [
    [row(cap('<b>🕹</b>', 'yurish'), cap('<b>💣</b>', 'bomba')), 'Chapdagi tugmani <b>ushlab turib yurasiz</b>, oʻngdagisi bomba qoʻyadi. Maydonda barmoqni sursangiz ham yuradi.'],
    [big('💣', '🏃', '💥'), 'Bomba 2,5 soniyada <b>toʻrt tomonga portlaydi</b>. Burchakka qochib oling, oʻz bombangiz ham portlatadi!'],
    [row(cap('<b>💣</b>', 'koʻp bomba'), cap('<b>🔥</b>', 'uzoq olov'), cap('<b>👟</b>', 'tezlik'), cap('<b>🛡</b>', '1 ta himoya')), 'Gʻishtlarni portlating, ichidan <b>kuch chiqadi</b>.'],
    [big('🟥', '😱'), 'Vaqt oʻtgach chetlari qizarib, <b>maydon torayadi</b>. Oʻrtaga qoching.'],
  ]],
  tank: ['Tanklar jangi', 'Raqib tanklarini portlating, oxirgi boʻlib qoling.', [
    [row(cap('<b>◀</b>', 'orqaga'), cap('<b>▶</b>', 'oldinga')), 'Tugmani <b>bosib turing</b>, tank yuradi. Oʻqdan qoching yoki yaqinroq boring. ⛽ Yoqilgʻi har navbatda toʻladi.'],
    [row(cap('<b>📐</b>', 'burchak'), cap('<b>💪</b>', 'kuch')), 'Navbatingizda tankdan <b>barmoqni torting</b> yoki surgichlarni suring, keyin «Otish»ni bosing.'],
    [row(cap('<b>⬅️</b>', 'chapga'), cap('<b>➡️</b>', 'oʻngga')), '<b>Shamol</b> oʻqni surib ketadi va har navbatda oʻzgaradi. Tepada qarab oling.'],
    [row(cap('<b>💣</b>', 'oddiy'), cap('<b>💥</b>', 'katta, 2 ta'), cap('<b>🎇</b>', 'uchta oʻq, 2 ta')), 'Kuchli oʻqlar <b>cheklangan</b>. Portlash yerni oʻyib ketadi, tank pastga tushadi.'],
    [row(cap('<b>❤️</b>', '100 ta jon'), cap('<b>1️⃣4️⃣</b>', 'ta zarba')), 'Yaqinroq tushsa, koʻproq zarar. Hamma 14 tadan otib boʻlsa, <b>joni koʻpi yutadi</b>.'],
  ]],
  kontra: ['Kontra', '4 ta raund yutgan jamoa gʻolib.', [
    [row(cap('<b>🕹</b>', 'chapda yurish'), cap('<b>👆</b>', 'oʻngda qarash'), cap('<b>🔴</b>', 'otish')), 'Ekranning <b>chap tomonida</b> barmoqni surib yurasiz, <b>oʻng tomonida</b> surib moʻljal olasiz. Moʻljal raqibga tushsa, qurol <b>oʻzi otadi</b> (☰ menyudan oʻchiriladi).'],
    [row(cap('<b>🟥 💣</b>', 'bomba qoʻyadi'), cap('<b>🟦 🛡</b>', 'himoya qiladi')), 'Qizillar <b>A yoki B</b> ga borib bomba qoʻyadi, koʻklar uni <b>zararsizlantiradi</b>. Hamma raqibni yiqitsangiz ham raund sizniki. 3 raunddan keyin tomonlar almashadi.'],
    [row(cap('<b>🔫</b>', 'bepul'), cap('<b>🛒</b>', 'sotib olish'), cap('<b>🦺</b>', 'zirh')), 'Raund boshida <b>14 xil qurol</b> va jihozdan tanlang. $ ni raqib yiqitib va raund yutib yigʻasiz. Bu faqat oʻyin ichidagi hisob.'],
    [big('🎯', '💥'), '<b>Boshiga</b> tegsa, 3-4 barobar kuchli. Yurib otsangiz oʻq sochiladi: toʻxtab, qisqa-qisqa oting.'],
    [row(cap('<b>💣</b>', 'granata'), cap('<b>💡</b>', 'koʻr qiluvchi'), cap('<b>🌫</b>', 'tutun'), cap('<b>🩹</b>', 'aptechka')), 'Olgan narsalaringiz <b>oʻng tepada</b> turadi: bosilsa, qaragan tomoningizga uchadi. Aptechka 60 ta jon qoʻshadi.'],
    [row(cap('<b>🏃</b>', 'sakrash'), cap('<b>🧎</b>', 'choʻkkalash'), cap('<b>📱</b>', 'yonbosh')), '<b>Choʻkkalab</b> otsangiz aniqroq, oyoq tovushi ham eshitilmaydi. Ekranni ☰ menyudan tik qilsa ham boʻladi.'],
  ]],
  savdo: ['Savdogar', 'Oʻyin oxirida eng boy boʻling.', [
    [big('🎲', '🏙', '🏷'), 'Zar tashlab yurasiz. Boʻsh shaharga tushsangiz, uni <b>sotib olishingiz</b> mumkin.'],
    [big('🚶', '💸', '😎'), 'Sizning shahringizga tushgan raqib <b>ijara toʻlaydi</b>. Siz ham boshqalarnikiga tushsangiz toʻlaysiz.'],
    [row(cap('<b>🏠</b>', 'uy qurish'), cap('<b>🟧🟧</b>', 'bir xil rang')), 'Oʻz shahringizga qayta tushsangiz, <b>uy qurasiz</b>. Bir xil rangdagi ikkala shahar sizniki boʻlsa, ijara oshadi.'],
    [row(cap('<b>🚩</b>', '+120'), cap('<b>🎁</b>', 'omad'), cap('<b>👮</b>', 'qamoq')), 'Pul yetmasa mulkingiz sotiladi. Oxirida <b>pul va mulk</b> qoʻshib hisoblanadi.'],
  ]],
  penalti: ['Penalti', '5 ta zarbadan raqibdan koʻp gol uring.', [
    [big('👆', '⚽️', '🥅'), 'Navbatingiz kelsa, <b>toʻpni barmoq bilan darvozaga suring</b>. Halqa toʻp qayerga borishini koʻrsatadi.'],
    [row(cap('<b>⚡</b>', 'tez: kuchli'), cap('<b>🌀</b>', 'egib: burama')), '<b>Tez surilsa</b> ushlash qiyin, lekin toʻp moʻljaldan koʻproq ogʻadi. <b>Egib surilsa</b> toʻp burilib uchadi.'],
    [big('🧤', '🤔'), 'Keyin rol almashadi: <b>darvozabon boʻlib</b> qayerga sakrashni tanlaysiz. Raqib tanlovingizni koʻrmaydi.'],
    [row(cap('<b>↖️ ↗️</b>', 'burchak'), cap('<b>😱</b>', 'ustun')), '<b>Burchakka</b> tepsangiz darvozabon yetolmaydi, lekin ustunga tegishi yoki chetga ketishi mumkin.'],
    [big('🔥', '⚽️', '🔥'), '5 tadan keyin durang boʻlsa, <b>qoʻshimcha zarbalar</b> tepiladi.<br><small>Muxlislar ovozi: Gapiring by Gapi (gapi.uz), CC BY 4.0</small>'],
  ]],
  billiard: ['Billiard', 'Birinchi boʻlib 8 ta shar tushiring. Hamma qizil shar bir xil.', [
    [felt(`<path d="M75 128 75 62" stroke="#fff" stroke-width="2" stroke-dasharray="5 4"/>${ball(75, 52, '#d62828')}${ball(75, 128, '#fff')}${label(98, 104, '👆', '#fff', 26)}`), 'Stolga <b>barmoq qoʻyib suring</b>, chiziq oq shar qayoqqa ketishini koʻrsatadi. ◀ ▶ tugmalari bilan aniq toʻgʻrilaysiz.'],
    [row('<span class="how-power"><i></i></span>', '<span class="act">Zarba</span>'), 'Surgich bilan <b>kuchni</b> tanlang va <b>«Zarba»</b> ni bosing.'],
    [felt(`${ball(28, 28, '#d62828')}${ball(75, 100, '#fff')}${ball(100, 60, '#d62828')}${arrow('M40 40 24 24m0 12V24h12')}`), 'Qizil shar tushsa, <b>yana siz urasiz</b>. Tushmasa, navbat raqibga oʻtadi.'],
    [felt(`${ball(127, 28, '#fff')}${ball(60, 90, '#d62828')}${arrow('M100 20l16 16m0-16-16 16', '#ff6b5e')}`), '<b>Oq shar tushsa</b> yoki hech qaysi sharga tegmasa - xato. Raqib oq sharni xohlagan joyiga qoʻyadi.'],
  ]],
};

const KEY = 'oyin-how-';
const seen = (kind) => {
  try {
    return Boolean(localStorage.getItem(KEY + kind));
  } catch {
    return true; // saqlab bo'lmasa, har safar chiqib bezovta qilmaydi
  }
};

let box = null;
export function openHow(kind) {
  if (box || !GUIDE[kind]) return;
  const [name, goal, steps] = GUIDE[kind];
  let at = 0;
  box = make('dialog', 'how');
  box.ariaLabel = `${name}: qanday oʻynaladi`;
  const close = make('button', 'how-x', '✕');
  close.ariaLabel = 'Yopish';
  const view = make('div', 'how-step');
  const dots = make('div', 'how-dots', steps.map(() => '<i></i>').join(''));
  const back = make('button', 'how-back', '‹');
  back.ariaLabel = 'Oldingi';
  const next = make('button', 'how-next');
  const foot = make('div', 'how-foot');
  foot.append(back, next);
  box.append(close, make('h2', '', name), make('p', 'how-goal', `🏆 ${goal}`), view, dots, make('p', 'how-turn', '⏱ Navbat sizda!'), foot);
  for (const b of [close, back, next]) b.type = 'button';
  const draw = () => {
    view.innerHTML = `<div class="how-pic">${steps[at][0]}</div><p>${steps[at][1]}</p>`;
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === at));
    back.disabled = !at;
    next.textContent = at < steps.length - 1 ? 'Keyingi' : 'Tushundim, oʻynaymiz!';
  };
  back.onclick = () => (at--, draw());
  next.onclick = () => (at < steps.length - 1 ? (at++, draw()) : box.close());
  close.onclick = () => box.close();
  box.onclose = () => {
    box.remove();
    box = null;
    try {
      localStorage.setItem(KEY + kind, '1');
    } catch {
      // saqlash taqiqlangan
    }
  };
  document.body.append(box);
  draw();
  box.tabIndex = -1;
  box.showModal();
  box.focus();
}
// Qo'llanma ochiq turganda navbat kelsa, eslatib turadi.
export const howTurn = (mine) => box?.classList.toggle('my-turn', Boolean(mine));

export function howButton(b, kind) {
  if (b.dataset.kind === kind) return;
  b.dataset.kind = kind;
  b.hidden = !GUIDE[kind];
  b.textContent = '❓';
  b.ariaLabel = 'Qanday oʻynaladi?';
  b.onclick = () => openHow(kind);
}
export const firstTime = (kind) => !seen(kind) && openHow(kind);
