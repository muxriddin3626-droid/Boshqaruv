// Rasmli menyu: hamma o'yin turlarga ajratilgan, har birida bir qatorlik izoh bor.
// Botdagi pastki menyu ham shu tartibda. id: doska - 'chess', davra - 'p:ludo', bir kishilik - 'y:suv'.
const db = require('./db');
const party = require('./party');
const games = require('./games');
const lobby = require('./lobby');
const yakka = require('./yakka');
const { KINDS } = require('./rules');

const BOARDS = {
  chess: ['♟', 'Shaxmat', 'Raqib shohini mot qiling. Piyoda oxirgi qatorga yetsa, farzinga aylanadi.'],
  checkers: ['⚫', 'Shashka', 'Raqib toshlarini sakrab uring. Oxirgi qatorga yetgan tosh damka boʻladi, urish majburiy.'],
  nardi: ['🎲', 'Nardi', 'Zar tashlab 15 ta toshni uyga olib keling va raqibdan oldin chiqaring.'],
  durak: ['🃏', 'Durak', 'Kartani yoping yoki oling. Kartasi birinchi tugagan yutadi, oxirida qolgan - durak.'],
  domino: ['🧩', 'Domino', 'Uchlari bir xil toshlarni ulang. Toshi birinchi tugagan yutadi.'],
  four: ['🔴', 'Toʻrtta qator', 'Toshni ustunga tashlang. 4 tasini yonma-yon, tik yoki qiya yigʻgan yutadi.'],
  gomoku: ['❌', 'Besh qator', 'X va O kabi, lekin katta maydonda: 5 ta belgini ketma-ket qoʻygan yutadi.'],
  sea: ['🚢', 'Dengiz jangi', 'Kemalaringizni yashiring va raqibnikini topib choʻktiring.'],
};

// [kalit, sarlavha, izoh, qatorlar]. Qatorlar - botdagi pastki menyuda yonma-yon turadigan tugmalar.
const GROUPS = [
  ['doska', '♟ DOSKA VA KARTA', 'Oʻylab, navbat bilan oʻynaladi', [['chess', 'checkers', 'nardi'], ['durak', 'domino', 'p:ludo'], ['four', 'sea'], ['gomoku', 'p:savdo'], ['p:durak', 'p:rang']]],
  ['sport', '🏆 SPORT VA POYGA', 'Tez va hayajonli, barmoq bilan', [['p:xokkey', 'p:billiard'], ['p:penalti', 'p:basket', 'p:boks'], ['p:avto'], ['p:poyga', 'p:shar']]],
  ['jang', '💥 JANG VA CHAQQONLIK', 'Kim chaqqon va aniq boʻlsa, yutadi', [['p:kontra'], ['p:bomba', 'p:tank'], ['p:ilon', 'p:kubik'], ['p:meva', 'p:pufak'], ['p:shirinlik']]],
  ['qiz', '🎀 BEZASH VA PARVARISH', 'Kiyintirish, pishirish, bezash', [['p:mushuk', 'p:kafe'], ['p:makiyaj', 'p:moda'], ['p:tort', 'p:xona']]],
  ['aql', '🧠 SOʻZ VA AQL', 'Bilim, xotira va topqirlik', [['p:harf', 'p:soz'], ['p:bilimdon', 'p:juft'], ['p:yashirin', 'p:aybdor']]],
  ['davra', '🎭 DAVRA VA KULGI', 'Koʻpchilik boʻlib, gaplashib', [['p:mafiya', 'p:krokodil'], ['p:haqiqat']]],
  ['ikki', '💞 IKKI KISHI, BIR JAMOA', 'Raqib emas, sherik boʻlasiz', [['p:koprik', 'p:oyla'], ['p:ikkirasm', 'p:bilasan']]],
];
const SOLO = {
  suv: ['Ranglarni ajrating', 'Idishdan idishga quyib, har bir idishda bitta rang qoldiring.'],
  uchta: ['3 ta bir xilini yigʻing', 'Ustida hech narsa yoʻq toshni bosing. Pastda 3 ta bir xil yigʻilsa, yoʻqoladi.'],
  mushuk: ['Boqing, oʻstiring', 'Oʻz mushukchangiz: boqing, choʻmiltiring, kiyintiring. Har kuni sovgʻa beradi.'],
  blok: ['Qatorlarni toʻldiring', 'Shakllarni maydonga joylang. Qator yoki ustun toʻlsa, yoʻqoladi.'],
  avtobus: ['Yoʻlovchilarni chiqaring', 'Yoʻlovchilarni rangi mos avtobusga chiqaring, bekat toʻlib qolmasin.'],
  kosinka: ['Karta terish', 'Hamma kartani tuzdan qirolgacha 4 ta joyga yigʻing.'],
  rasm: ['Raqamlab boʻyash', 'Rangni tanlab, shu raqamli kataklarni boʻyang. 36 ta rasm bor.'],
  son: ['Sonlarni qoʻshing', 'Bir xil sonlarni qoʻshib, 2048 ga yeting.'],
};
// Rasm ustidagi qisqa izoh: bir qarashda nima qilinishi bilinsin.
const WHAT = {
  chess: 'Shohni mot qiling', checkers: 'Sakrab urib tozalang', nardi: 'Zar va 15 ta tosh', durak: 'Ikki kishilik karta', domino: 'Toshlarni ulang', four: '4 tani qator qiling', gomoku: '5 ta X yoki O', sea: 'Kemalarni topib uring',
  'p:ludo': 'Zar tashlab uyga yeting', 'p:savdo': 'Shahar oling, boying', 'p:durak': 'Koʻpchilik karta', 'p:rang': 'Rangli kartalar',
  'p:xokkey': 'Shaybani darvozaga uring', 'p:billiard': '8 ta shar tushiring', 'p:penalti': 'Gol uring va ushlang', 'p:basket': 'Toʻpni halqaga oting', 'p:boks': 'Uring va himoyalaning', 'p:avto': 'Mashinada marraga', 'p:poyga': 'Yuguring va sakrang', 'p:shar': 'Shar tanlab poygaga',
  'p:kontra': '3D otishma, jamoa', 'p:bomba': 'Bomba qoʻyib qoching', 'p:tank': 'Moʻljallab oting', 'p:ilon': 'Olma yeb uzaying', 'p:kubik': 'Qatorlarni toʻldiring', 'p:meva': 'Mevalarni qoʻshing', 'p:pufak': '3 ta rangni yoring', 'p:shirinlik': '3 ta shirinlik toʻplang',
  'p:mushuk': 'Mushukchani boqing', 'p:kafe': 'Mijozlarga xizmat', 'p:makiyaj': 'Makiyaj qiling', 'p:moda': 'Qizchani kiyintiring', 'p:tort': 'Tortni bezang', 'p:xona': 'Xonani bezang',
  'p:harf': 'Harflardan soʻz yasang', 'p:soz': 'Yashirin soʻzni toping', 'p:bilimdon': 'Savol-javob', 'p:juft': 'Bir xil rasmni toping', 'p:yashirin': 'Rasmdan qidiring', 'p:aybdor': 'Aybdorni toping',
  'p:mafiya': 'Kim mafiya?', 'p:krokodil': 'Rasm chizib toptiring', 'p:haqiqat': 'Savol yoki vazifa',
  'p:koprik': 'Birga koʻprik quring', 'p:oyla': 'Bir xil javob yozing', 'p:ikkirasm': 'Birga rasm chizing', 'p:bilasan': 'Sherigingizni bilasizmi?',
};

// Yangi o'yin qo'shilib, yuqoriga yozilmay qolsa ham menyudan tushib qolmaydi.
const placed = new Set(GROUPS.flatMap(([, , , rows]) => rows.flat()));
for (const id of [...Object.keys(BOARDS), ...Object.keys(party.KINDS).map((k) => `p:${k}`)]) if (!placed.has(id)) GROUPS.at(-1)[3].push([id]);

const { version } = require('./look');
const imgOf = (id) => `o-${id.replace(':', '-')}`;
function info(id) {
  if (Object.hasOwn(BOARDS, id)) return { icon: BOARDS[id][0], name: BOARDS[id][1], about: BOARDS[id][2], sizes: [2] };
  const { icon, name, about, sizes, usual } = party.KINDS[id.slice(2)];
  return { icon, name: id === 'p:durak' ? 'Durak, 3-4 kishi' : name, about, sizes, size: usual ?? sizes[0] };
}
const LIST = [
  ...GROUPS.map(([key, title, note, rows]) => ({ key, title, note, games: rows.flat().map((id) => ({ id, img: imgOf(id), what: WHAT[id] || '', ...info(id) })) })),
  { key: 'yakka', title: '🌸 BIR KISHILIK', note: 'Raqibsiz, xohlagan vaqtda', games: yakka.KINDS.map((k) => ({ id: `y:${k}`, img: `o-y-${k}`, icon: yakka.NAMES[k][0], name: yakka.NAMES[k][1], what: SOLO[k][0], about: SOLO[k][1], sizes: [1] })) },
];
// Birinchi - yangi Kontra, keyin eng koʻp oʻynaladiganlar (oyin_tastes hisobidan, 2026-12): menyuning tepasida turadi, rasmli menyuda oʻz boʻlimida ham qoladi.
const TOP_IDS = ['p:kontra', 'chess', 'checkers', 'p:mafiya', 'p:billiard', 'p:xokkey', 'p:penalti', 'durak', 'p:avto'];
// Har qanday oʻyin roʻyxatida shular birinchi turadi, qolganlari oʻz tartibida.
const rank = (id) => (TOP_IDS.includes(id) ? TOP_IDS.indexOf(id) : TOP_IDS.length);
const topFirst = (ids) => [...ids].sort((a, b) => rank(a) - rank(b));
const byId = new Map(LIST.flatMap((x) => x.games).map((g) => [g.id, g]));
const TOP = { key: 'top', title: '🔥 ENG ZOʻR OʻYINLAR', note: 'Yangi Kontra va eng koʻp oʻynaladiganlar', games: TOP_IDS.map((id) => byId.get(id)) };
const COUNT = LIST.reduce((n, x) => n + x.games.length, 0);

// "Odam bilan oʻynash": oʻyin tanlanmaydi, kim kutayotgan boʻlsa oʻshanga ulanadi.
// Natija: { state, table } - stolga oʻtirdi yoki band; { kind } - shu doska oʻyinida qidirish kerak.
async function anyone(me) {
  if (games.activeOf(me.id)) return { state: 'playing' };
  for (const t of party.active()) {
    if (t.status !== 'open' || !t.open || !t.seats.length || (t.rules.adult && !db.isAdult(me))) continue;
    const res = await party.join(me.id, t.id);
    if (res.state !== 'gone') return res;
  }
  const now = party.activeOf(me.id);
  if (now) return { state: 'seated', table: now };
  const wait = await db.one(
    `SELECT kind FROM oyin_queue q WHERE user_id != ?1 AND NOT EXISTS (SELECT 1 FROM oyin_blocks b
       WHERE (b.from_id = ?1 AND b.to_id = q.user_id) OR (b.from_id = q.user_id AND b.to_id = ?1)) ORDER BY since LIMIT 1`, me.id);
  const own = wait || (await db.one("SELECT kind FROM oyin_tastes WHERE user_id = ? AND kind NOT LIKE 'p:%' ORDER BY n DESC LIMIT 1", me.id));
  return { kind: Object.hasOwn(KINDS, own?.kind || '') ? own.kind : 'checkers' };
}

const methods = (fail) => ({
  async odam(me) {
    const { table, kind } = await anyone(me);
    if (table) return { party: table.id };
    const state = kind && (await lobby.search(me.id, kind));
    return { game: games.activeOf(me.id)?.id || null, kind: state === 'waiting' ? kind : null };
  },
  async katalog(me) {
    return { groups: [TOP, ...LIST].map((x) => ({ ...x, games: x.games.map((g) => ({ ...g, ver: version(g.img) })) })), game: games.activeOf(me.id)?.id || null, party: party.activeOf(me.id)?.id || null };
  },
  // Doska o'yinini kutmasdan kompyuter bilan boshlash.
  async solo(me, { kind }) {
    if (!Object.hasOwn(KINDS, kind)) fail('Oʻyinni tanlang.');
    await lobby.withRobot(me.id, kind, 'easy');
    return { game: games.activeOf(me.id)?.id || null };
  },
});

module.exports = { GROUPS, LIST, TOP, topFirst, COUNT, imgOf, info, anyone, methods };
