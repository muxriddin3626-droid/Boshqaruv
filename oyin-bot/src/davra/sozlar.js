// Krokodil so'zlari: [mavzu, so'z, ...]. Kompyuter chiza oladiganlari pastda, RASM da.
// Rasm: har qator bitta chiziq - "rang nuqtalar", yoki "rang o x y radius" (aylana). Maydon 100 x 100.
const WORDS = {
  Hayvon: ['mushuk', 'it', 'ot', 'sigir', 'tuya', 'fil', 'baliq', 'ilon', 'quyon', 'xoʻroz', 'toshbaqa', 'kapalak', 'ari', 'timsoh', 'sher', 'maymun', 'ayiq', 'oʻrgimchak', 'pingvin', 'jirafa', 'kit', 'tipratikan', 'qoʻy', 'eshak', 'delfin', 'oʻrdak'],
  Taom: ['palov', 'somsa', 'non', 'shashlik', 'manti', 'tuxum', 'pitsa', 'muzqaymoq', 'tort', 'choy', 'lagʻmon', 'kolbasa', 'pishloq', 'asal', 'sumalak', 'konfet'],
  Meva: ['olma', 'tarvuz', 'uzum', 'banan', 'anor', 'gilos', 'nok', 'qovun', 'sabzi', 'piyoz', 'pomidor', 'bodring', 'kartoshka', 'limon', 'qulupnay', 'makkajoʻxori'],
  Buyum: ['soat', 'kitob', 'telefon', 'kalit', 'soyabon', 'koʻzoynak', 'stul', 'stol', 'chiroq', 'qaychi', 'choynak', 'piyola', 'supurgi', 'televizor', 'qalam', 'sumka', 'narvon', 'bolta', 'oyna', 'igna', 'sovgʻa', 'gilam', 'doʻmbira', 'gitara', 'toʻp', 'karavot', 'muzlatkich', 'langar', 'sham'],
  Kiyim: ['doʻppi', 'etik', 'shlyapa', 'koʻylak', 'shim', 'paypoq', 'qoʻlqop', 'galstuk', 'toj', 'uzuk', 'sharf'],
  Tabiat: ['quyosh', 'oy', 'yulduz', 'daraxt', 'gul', 'togʻ', 'bulut', 'yomgʻir', 'qor', 'kamalak', 'olov', 'daryo', 'orol', 'vulqon', 'barg', 'chaqmoq', 'choʻl', 'qoʻziqorin'],
  Transport: ['mashina', 'samolyot', 'poyezd', 'velosiped', 'kema', 'avtobus', 'mototsikl', 'raketa', 'traktor', 'vertolyot', 'arava', 'metro'],
  Joy: ['uy', 'maktab', 'koʻprik', 'masjid', 'bozor', 'choyxona', 'kasalxona', 'stadion', 'svetofor', 'favvora', 'chodir', 'qalʻa'],
  Kasb: ['oshpaz', 'shifokor', 'futbolchi', 'haydovchi', 'oʻqituvchi', 'rassom', 'kosmonavt', 'dehqon', 'sartarosh', 'politsiyachi', 'baliqchi'],
  Harakat: ['uxlash', 'raqs', 'suzish', 'yigʻlash', 'kulish', 'yugurish', 'futbol', 'shaxmat', 'toʻy', 'boks'],
};

const RASM = {
  uy: ['0 20 50 20 88 80 88 80 50', '3 14 52 50 22 86 52', '5 44 88 44 66 58 66 58 88', '4 26 58 38 58 38 70 26 70 26 58', '4 64 58 74 58 74 70 64 70 64 58'],
  quyosh: ['2 o 50 50 18', '2 50 24 50 10', '2 50 76 50 90', '2 24 50 10 50', '2 76 50 90 50', '2 32 32 22 22', '2 68 32 78 22', '2 32 68 22 78', '2 68 68 78 78', '0 o 44 46 1', '0 o 56 46 1', '0 42 56 47 60 53 60 58 56'],
  baliq: ['4 20 50 32 36 52 33 70 48 86 34 86 66 70 52 52 67 32 64 20 50', '0 o 33 46 2', '0 44 40 48 50 44 60'],
  olma: ['3 50 36 38 28 24 36 22 56 32 78 44 84 50 80 56 84 68 78 78 56 76 36 62 28 50 36', '5 50 36 52 18', '1 52 26 64 14 72 20 60 28 52 26'],
  daraxt: ['5 44 90 46 58', '5 56 90 54 58', '5 40 90 60 90', '1 46 60 28 58 22 42 32 28 48 18 66 26 78 42 72 56 54 60 46 60'],
  gul: ['1 50 90 50 48', '1 50 74 36 64 34 74 50 78', '2 o 50 36 7', '3 o 50 21 8', '3 o 65 32 8', '3 o 59 49 8', '3 o 41 49 8', '3 o 35 32 8'],
  mushuk: ['0 o 50 52 26', '0 28 38 26 14 44 27', '0 56 27 74 14 72 38', '1 o 41 47 3', '1 o 59 47 3', '3 47 57 53 57 50 61 47 57', '0 50 61 44 67', '0 50 61 56 67', '0 36 59 14 55', '0 36 63 14 67', '0 64 59 86 55', '0 64 63 86 67'],
  mashina: ['3 10 66 10 52 28 50 38 34 64 34 74 50 90 54 90 66 10 66', '4 34 50 42 39 50 39 50 50 34 50', '4 55 50 55 39 62 39 68 50 55 50', '0 o 28 68 8', '0 o 72 68 8', '2 o 87 58 2'],
  kema: ['5 14 64 86 64 74 84 26 84 14 64', '0 50 64 50 14', '4 54 18 80 56 54 56 54 18', '4 46 26 24 56 46 56 46 26', '4 8 90 20 86 32 90 44 86 56 90 68 86 80 90 92 86'],
  soat: ['0 o 50 50 34', '0 50 50 50 26', '3 50 50 66 58', '0 50 18 50 23', '0 50 77 50 82', '0 18 50 23 50', '0 77 50 82 50', '3 o 50 50 2'],
  yulduz: ['2 50 12 61 38 90 40 67 58 76 88 50 70 24 88 33 58 10 40 39 38 50 12'],
  bulut: ['4 26 66 14 62 14 48 26 44 30 30 46 24 58 32 72 30 80 42 90 50 86 64 74 66 26 66'],
  yomgʻir: ['4 26 50 14 46 14 34 26 30 34 18 50 14 62 22 76 22 82 32 90 40 84 50 26 50', '4 30 60 26 72', '4 46 60 42 72', '4 62 60 58 72', '4 78 60 74 72', '4 38 76 34 88', '4 54 76 50 88', '4 70 76 66 88'],
  soyabon: ['3 12 50 18 32 34 20 50 16 66 20 82 32 88 50 74 44 62 50 50 44 38 50 26 44 12 50', '0 50 16 50 80 46 88 38 86 36 80', '3 50 16 38 50', '3 50 16 62 50'],
  qor: ['4 50 12 50 88', '4 17 31 83 69', '4 17 69 83 31', '4 42 18 50 26 58 18', '4 42 82 50 74 58 82', '4 20 42 30 38 27 27', '4 80 58 70 62 73 73', '4 20 58 30 62 27 73', '4 80 42 70 38 73 27'],
  tarvuz: ['1 12 40 22 68 50 80 78 68 88 40 12 40', '3 20 44 28 62 50 71 72 62 80 44', '0 38 50 39 53', '0 50 50 51 53', '0 62 50 63 53', '0 44 60 45 63', '0 57 60 58 63'],
  raketa: ['0 50 8 38 28 38 70 62 70 62 28 50 8', '4 o 50 38 7', '3 38 54 24 74 38 70', '3 62 54 76 74 62 70', '2 42 72 46 90 50 78 54 90 58 72'],
  togʻ: ['0 6 84 34 28 50 58 66 20 94 84 6 84', '4 26 44 32 48 36 42 42 44', '4 58 36 64 40 70 34 74 38', '2 o 16 22 7'],
  kalit: ['2 o 26 50 14', '2 o 26 50 5', '2 40 50 88 50', '2 74 50 74 64', '2 84 50 84 62'],
  tort: ['5 20 84 20 58 80 58 80 84 20 84', '3 20 66 30 72 40 66 50 72 60 66 70 72 80 66', '5 32 58 32 42 68 42 68 58', '4 50 42 50 28', '2 50 28 47 22 50 14 53 22 50 28'],
  koʻzoynak: ['0 o 30 50 15', '0 o 70 50 15', '0 45 48 50 44 55 48', '0 15 46 6 38', '0 85 46 94 38'],
  gilos: ['3 o 32 70 13', '3 o 66 74 13', '1 34 57 44 34 56 16', '1 64 61 62 38 56 16', '1 56 16 74 12 82 24 66 28 56 16'],
  kitob: ['4 50 26 32 18 12 22 12 78 32 74 50 82 68 74 88 78 88 22 68 18 50 26 50 82', '0 20 34 42 36', '0 20 46 42 48', '0 20 58 42 60', '0 58 36 80 34', '0 58 48 80 46', '0 58 60 80 58'],
  ilon: ['1 12 70 22 56 34 56 44 70 56 72 66 58 62 44 70 32 84 32 90 40 84 48 74 44', '0 o 80 38 1', '3 90 41 97 44', '3 97 44 94 48'],
  svetofor: ['0 34 10 66 10 66 74 34 74 34 10', '3 o 50 22 7', '2 o 50 42 7', '1 o 50 62 7', '0 50 74 50 94'],
};

const LIST = Object.entries(WORDS).flatMap(([cat, words]) => words.map((word) => ({ cat, word })));
const COLORS = 8;
// Chiziqlar: [rang, qalinlik, x, y, x, y, ...], maydon 1000 x 1000.
function sketch(word) {
  return (RASM[word] || []).map((line) => {
    const [color, ...rest] = line.split(' ');
    const n = rest.map(Number);
    if (rest[0] !== 'o') return [Number(color), 1, ...n.map((v) => v * 10)];
    const [, x, y, r] = n;
    const steps = Math.max(18, Math.round(r * 1.5));
    return [Number(color), 1, ...Array.from({ length: steps + 1 }, (_, i) => [x + r * Math.cos((i / steps) * 2 * Math.PI), y + r * Math.sin((i / steps) * 2 * Math.PI)].map((v) => Math.round(v * 10))).flat()];
  });
}

module.exports = { LIST, RASM, COLORS, sketch };
