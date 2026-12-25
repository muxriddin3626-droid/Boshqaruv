// Tayyor o'quv bazasi: har til uchun data/bank/<til>.txt faylida mavzuli so'zlar, kurs bosqichlari
// bo'yicha gaplar, og'zaki va yozma topshiriqlar bor. Ovozli darsdan boshqa bo'limlar (o'yinlar, lug'at,
// grammatika kartochkasi, daraja testi, imtihon bo'limlari, og'zaki va yozma sinov) shu bazadan AI'siz
// tuziladi — Claude kreditlari tugasa ham sayt ishlayveradi va har so'rov bepul bo'ladi.
//
// Fayl formati (har qator — bitta yozuv):
//   @w:<mavzu>   so'zlar:      so'z = tarjima
//   @s:<bosqich> gaplar:       gap = tarjima
//   @q1 / @q3    og'zaki sinov savollari (1- va 3-qism): savol = tarjima
//   @task:<n>    2-qism: birinchi qator «topshiriq = tarjima», «- band», «> qo'shimcha savol»
//   @write:0 / @write:1  yozma topshiriq (xat / fikr): «topshiriq = tarjima», «- band»
//   @x:<bo'lim>  imtihon savollari: savol | to'g'ri | noto'g'ri | noto'g'ri | noto'g'ri | izoh
const fs = require('fs');
const path = require('path');
const COURSE = require('../public/course.js');
const THEMES = require('../public/themes.js');
const Reading = require('../public/reading.js');

// Koreyscha o'qilish uchun hangul.js'ning faqat lotinlashtirish qismi serverda ham ishlatiladi.
try {
  const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'hangul.js'), 'utf8');
  const part = src.slice(src.indexOf('  const INITIALS'), src.indexOf('  // Matndagi koreyscha qismlarning'));
  const translit = new Function(`${part}\nreturn translit;`)();
  Reading.useHangul({ translit });
} catch {
  // koreyscha o'qilishsiz ham ishlaydi
}

const DIR = path.join(__dirname, '..', 'data', 'bank');
const banks = {};

const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
// Yaponcha matndagi bo'g'in bo'shliqlari ko'rsatishda olib tashlanadi.
const unspace = (t) => (KANA.test(t) ? t.replace(/\s+/g, '') : t);

function parse(text) {
  const b = { words: {}, sentences: {}, q1: [], q3: [], tasks: [], write: [], x: {} };
  let sec = '';
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('@')) {
      sec = line.slice(1);
      // Har bir @task / @write sarlavhasi — yangi topshiriq (bir turdan bir nechtasi bo'lishi mumkin).
      const [k, n] = sec.split(':');
      if (k === 'task') b.tasks.push((cur = { bullets: [] }));
      if (k === 'write') (b.write[+n || 0] = b.write[+n || 0] || []).push((cur = { bullets: [] }));
      continue;
    }
    const pair = () => {
      const i = line.indexOf(' = ');
      return i > 0 ? [line.slice(0, i).trim(), line.slice(i + 3).trim()] : null;
    };
    const [kind, id] = sec.split(':');
    if (kind === 'w' || kind === 's') {
      const p = pair();
      if (!p) continue;
      const map = kind === 'w' ? b.words : b.sentences;
      // Yaponcha gaplarda bo'g'inlar (bunsetsu) bo'shliq bilan belgilanadi: ko'rsatishda olib tashlanadi,
      // «Gap tuzish» o'yini uchun esa bo'laklar sifatida saqlanadi.
      if (kind === 's' && KANA.test(p[0]) && p[0].includes(' ')) p.push(p[0].split(/\s+/), (p[0] = p[0].replace(/\s+/g, '')));
      (map[id] = map[id] || []).push(p);
    } else if (kind === 'q1' || kind === 'q3') {
      const p = pair();
      if (p) b[kind].push([unspace(p[0]), p[1]]);
    } else if (kind === 'task' || kind === 'write') {
      const target = cur;
      if (line.startsWith('- ')) target.bullets.push(unspace(line.slice(2)));
      else if (line.startsWith('> ')) target.followup = unspace(line.slice(2));
      else {
        const p = pair();
        if (p) [target.text, target.uz] = [unspace(p[0]), p[1]];
      }
    } else if (kind === 'x') {
      const parts = line.split(' | ').map((s) => s.trim());
      if (parts.length >= 5) (b.x[id] = b.x[id] || []).push({ question: parts[0], correct: parts[1], wrong: parts.slice(2, 5), explanation: parts[5] || '' });
    }
  }
  for (const [t, list] of Object.entries(b.words)) b.words[t] = uniqBy(list, (w) => w[0]);
  for (const [u, list] of Object.entries(b.sentences)) b.sentences[u] = uniqBy(list, (x) => x[0]);
  b.themeOf = new Map();
  for (const [t, list] of Object.entries(b.words)) for (const w of list) if (!b.themeOf.has(w[0])) b.themeOf.set(w[0], t);
  return b;
}

// Fayllar tartibi: asosiy fayl, so'ng more, extra, keyin qolganlari — eng kerakli so'zlar birinchi to'plamga tushadi.
const PART_ORDER = ['', 'more', 'extra', 'plus', 'max', 'ultra'];
const partRank = (f) => {
  const name = f.split('.').slice(1, -1).join('.');
  const i = PART_ORDER.indexOf(name);
  return i < 0 ? PART_ORDER.length : i;
};
const byPart = (a, b) => partRank(a) - partRank(b) || a.localeCompare(b);

function get(lang) {
  if (!Object.hasOwn(banks, lang)) {
    // Asosiy fayl (<til>.txt) va qo'shimchalari (<til>.<nom>.txt) bitta bazaga birlashtiriladi.
    const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f === `${lang}.txt` || (f.startsWith(`${lang}.`) && f.endsWith('.txt'))).sort(byPart) : [];
    banks[lang] = files.length ? parse(files.map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n@end\n')) : null;
  }
  return banks[lang];
}

// ---------- yordamchilar ----------

const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const sample = (list, n) => shuffle(list).slice(0, n);
function uniqBy(list, f) {
  const seen = new Set();
  return list.filter((x) => {
    const k = f(x).toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
// Noto'g'ri variantlar: to'g'ri javobdan farqli, imkon qadar uzunligi yaqin.
// exclude — to'g'ri deb ham hisoblanishi mumkin bo'lgan variantlar (bir xil yozilgan so'zning boshqa ma'nosi).
function distractors(pool, correct, n = 3, exclude = []) {
  const bad = new Set([correct, ...exclude].map((x) => x.toLowerCase()));
  const cand = uniqBy(pool.filter((x) => x && !bad.has(x.toLowerCase())), (x) => x);
  const near = shuffle(cand).sort((a, b) => Math.abs(a.length - correct.length) - Math.abs(b.length - correct.length));
  return shuffle(near.slice(0, Math.max(n * 2, 6))).slice(0, n);
}

// Kurs bosqichi → lug'at mavzulari.
const UNIT_THEMES = {
  u1: ['greet', 'basics'], u2: ['numbers'], u3: ['family'], u4: ['daily', 'numbers'], u5: ['food'], u6: ['shop', 'clothes'],
  u7: ['city'], u8: ['sport', 'daily'], u9: ['weather', 'clothes'], u10: ['body', 'hospital'], u11: ['work', 'safety'], u12: ['travel'],
};
// Lug'at mavzusi → kurs bosqichlari (gaplar uchun).
const THEME_UNITS = {};
for (const [u, ts] of Object.entries(UNIT_THEMES)) for (const t of ts) (THEME_UNITS[t] = THEME_UNITS[t] || []).push(u);
// Kasbiy kurs → mavzular.
const PROF_THEMES = {
  eps: ['factory', 'construction', 'safety', 'work'], it: ['work', 'phone'], dispatch: ['city', 'phone', 'work'], ausbildung: ['hospital', 'docs', 'work'],
  turkey: ['work', 'docs', 'shop'], gulf: ['work', 'construction', 'docs'], japan: ['factory', 'hospital', 'work'], poland: ['factory', 'docs', 'work'],
  studyabroad: ['study', 'docs', 'home'], trade: ['shop', 'work', 'phone'], builder: ['construction', 'safety'], driver: ['city', 'travel'],
  cook: ['food', 'safety'], seller: ['shop', 'numbers'], courier: ['city', 'phone'], nurse: ['hospital', 'body'], factory: ['factory', 'safety'], cleaner: ['home', 'work'],
};
// Bepul suhbat mavzulari → lug'at mavzulari.
const TOPIC_THEMES = { meet: ['greet', 'family'], shop: ['shop', 'clothes'], food: ['food'], travel: ['travel', 'city'], job: ['work'], trade: ['shop', 'work'], migrant: ['work', 'docs', 'safety'], vocab: ['basics', 'verbs', 'adjectives'], news: ['feelings', 'weather'] };

const allWords = (b) => Object.values(b.words).flat();
const allSentences = (b) => Object.values(b.sentences).flat();

// Bir xil yozilgan so'zlar (yap. はち — sakkiz / ari) va bir xil tarjimalar: noto'g'ri variantga tushmasligi uchun.
function senses(b) {
  if (!b.senses) {
    const meanings = new Map();
    const spellings = new Map();
    const push = (m, k, v) => m.set(k.toLowerCase(), [...(m.get(k.toLowerCase()) || []), v]);
    for (const [w, uz] of allWords(b)) {
      push(meanings, w, uz);
      push(spellings, uz, w);
    }
    b.senses = { meaningsOf: (w) => meanings.get(w.toLowerCase()) || [], spellingsOf: (uz) => spellings.get(uz.toLowerCase()) || [] };
  }
  return b.senses;
}

// Sozlamaga qarab so'zlar va gaplar to'plami.
function scope(b, settings = {}) {
  let themes = [];
  let units = [];
  if (settings.unit && UNIT_THEMES[settings.unit]) {
    themes = UNIT_THEMES[settings.unit];
    units = [settings.unit];
  } else if (settings.prof) {
    themes = PROF_THEMES[String(settings.prof).split(':')[0]] || ['work', 'safety'];
  } else if (settings.topic && TOPIC_THEMES[settings.topic]) {
    themes = TOPIC_THEMES[settings.topic];
  }
  if (!units.length) units = [...new Set(themes.flatMap((t) => THEME_UNITS[t] || []))];
  if (settings.level === 'b2' || settings.level === 'b1') units = units.length ? units : ['u8', 'u9', 'u10', 'u11', 'u12'];
  let words = themes.flatMap((t) => b.words[t] || []);
  let sentences = units.flatMap((u) => b.sentences[u] || []);
  if (words.length < 8) words = words.concat(sample(allWords(b), 30));
  if (sentences.length < 6) sentences = sentences.concat(sample(allSentences(b), 20));
  return { words: uniqBy(words, (w) => w[0]), sentences: uniqBy(sentences, (s) => s[0]) };
}

// Gapdan bitta so'zni bo'sh joyga aylantiradi (to'ldirish mashqi uchun).
const TOKEN = /[\p{L}\p{M}'’-]+/gu;
function blank(sentence, lang) {
  if (lang === 'zh' || lang === 'ja') return null; // bo'shliqsiz yozuvda so'z chegarasi aniq emas
  const tokens = [...sentence.matchAll(TOKEN)].map((m) => ({ w: m[0], i: m.index }));
  const cand = tokens.filter((t, k) => k > 0 && t.w.length >= 3);
  if (!cand.length) return null;
  const t = cand[Math.floor(Math.random() * cand.length)];
  return { text: sentence.slice(0, t.i) + '___' + sentence.slice(t.i + t.w.length), answer: t.w };
}
const sentenceTokens = (list) => list.flatMap((s) => [...s[0].matchAll(TOKEN)].map((m) => m[0])).filter((w) => w.length >= 3);

// ---------- o'yinlar ----------

// Test savollari — 7 xil: so'z ma'nosi, tarjimadan so'z, ortiqcha so'z, gap ma'nosi, tarjimadan gap,
// bo'sh joyni to'ldirish va gapdagi so'z ma'nosi. Har testda turlari aralash keladi.
function quizItems(b, lang, words, sentences, n) {
  const trPool = allWords(b).map((w) => w[1]);
  const wPool = allWords(b).map((w) => w[0]);
  const sPool = allSentences(b);
  const tokens = sentenceTokens(sPool);
  const THEME_TITLE = Object.fromEntries(THEMES.THEMES.map((t) => [t.id, t.title]));
  const { meaningsOf, spellingsOf } = senses(b);
  const makers = {
    meaning: (w) => ({ question: `«${w[0]}» so'zining ma'nosi qanday?`, correct: w[1], wrong: distractors(trPool, w[1], 3, meaningsOf(w[0])), explanation: `${w[0]} — ${w[1]}.` }),
    reverse: (w) => ({ question: `«${w[1]}» qanday bo'ladi?`, correct: w[0], wrong: distractors(wPool, w[0], 3, spellingsOf(w[1])), explanation: `${w[1]} — ${w[0]}.` }),
    odd: (w) => {
      const theme = b.themeOf.get(w[0]);
      const inTheme = new Set((b.words[theme] || []).map((x) => x[0].toLowerCase()));
      const others = Object.entries(b.words).filter(([t]) => t !== theme).flatMap(([, l]) => l).filter((x) => !inTheme.has(x[0].toLowerCase()));
      const odd = others[Math.floor(Math.random() * others.length)];
      const mates = sample((b.words[theme] || []).filter((x) => x[0] !== w[0]), 2);
      if (!odd || mates.length < 2) return null;
      return {
        question: `Qaysi so'z boshqalariga mos kelmaydi? (${THEME_TITLE[theme] || 'mavzu'})`,
        correct: odd[0],
        wrong: [w[0], ...mates.map((x) => x[0])],
        explanation: `${odd[0]} — ${odd[1]}; qolganlari «${THEME_TITLE[theme] || theme}» mavzusidan: ${[w, ...mates].map((x) => `${x[0]} — ${x[1]}`).join(', ')}.`,
      };
    },
    sentMeaning: (s) => ({ question: `«${s[0]}» — bu gap nimani anglatadi?`, correct: s[1], wrong: distractors(sPool.map((x) => x[1]), s[1]), explanation: `${s[0]} — ${s[1]}` }),
    sentReverse: (s) => ({ question: `«${s[1]}» — qaysi gap to'g'ri tarjima?`, correct: s[0], wrong: distractors(sPool.map((x) => x[0]), s[0]), explanation: `${s[0]} — ${s[1]}` }),
    blank: (s) => {
      const bl = blank(s[0], lang);
      return bl && { question: `Bo'sh joyni to'ldiring: ${bl.text}\n(${s[1]})`, correct: bl.answer, wrong: distractors(tokens, bl.answer), explanation: `To'liq gap: ${s[0]} — ${s[1]}` };
    },
    inSentence: (s) => {
      const opts = glossFor(s[0], allWords(b).filter((x) => b.themeOf.get(x[0]) !== 'basics'), lang);
      const w = opts[Math.floor(Math.random() * opts.length)];
      return w && { question: `«${s[0]}» gapidagi «${w.form}» so'zi nimani bildiradi?`, correct: w.translation, wrong: distractors(trPool, w.translation, 3, meaningsOf(w.base)), explanation: `${w.base} — ${w.translation}. Gap: ${s[1]}` };
    },
  };
  const wordKinds = ['meaning', 'reverse', 'odd'];
  const sentKinds = ['sentMeaning', 'sentReverse', 'blank', 'inSentence'];
  const items = [];
  const ws = sample(words, n);
  const ss = sample(sentences, n);
  for (let i = 0; items.length < n && i < n * 3; i++) {
    const useWord = i % 2 === 0 ? ws.length : !ss.length;
    const src = useWord ? ws.shift() : ss.shift();
    if (!src) continue;
    const kinds = shuffle(useWord ? wordKinds : sentKinds);
    for (const k of kinds) {
      const q = makers[k](src);
      if (q && q.wrong.length === 3 && !items.some((x) => x.question === q.question)) {
        items.push(q);
        break;
      }
    }
  }
  return shuffle(items).slice(0, n);
}

function game(lang, type, settings = {}) {
  const b = get(lang);
  if (!b) return null;
  const { words, sentences } = scope(b, settings);
  const wPool = allWords(b).map((w) => w[0]);
  if (type === 'quiz') return { items: quizItems(b, lang, words, sentences, 8) };
  if (type === 'match') return { pairs: sample(uniqBy(words, (w) => w[1]), 8).map(([word, translation]) => ({ word, translation })) };
  if (type === 'order') {
    const long = (s) => (s[2] ? s[2].length >= 3 : lang === 'zh' ? s[0].length >= 4 : lang === 'ja' ? false : s[0].split(/\s+/).length >= 3);
    let ok = sample(sentences.filter(long), 6);
    if (ok.length < 6) ok = ok.concat(sample(allSentences(b).filter((s) => long(s) && !ok.includes(s)), 6 - ok.length));
    return { items: ok.map(([sentence, translation, parts]) => ({ sentence, translation, ...(parts ? { parts } : {}) })) };
  }
  if (type === 'listen') {
    return { items: sample(words, 8).map(([text, translation]) => ({ text, translation, wrong: distractors(words.map((w) => w[0]).concat(wPool), text) })).filter((x) => x.wrong.length === 3) };
  }
  if (type === 'speak') {
    const list = sample(sentences.filter((s) => s[0].length <= 70), 4).concat(sample(words, 2));
    return { items: list.map(([text, translation]) => ({ text, translation, tip: "Avval ustoz ovozini tinglang, keyin sekin va aniq takrorlang. Urg'uli bo'g'inga e'tibor bering." })) };
  }
  if (type === 'story') return story(b, lang, settings);
  return null;
}

const ARTICLE = /^(der|die|das|the|to|a|an|le|la|l'|les|el|los|las|un|una)\s+/i;
// Gapdagi lug'atda bor so'zlar (hikoyada bosib tarjimasini ko'rish uchun).
function glossFor(text, dict, lang) {
  const cjk = lang === 'zh' || lang === 'ja';
  const low = text.toLowerCase();
  const tokens = new Set([...low.matchAll(TOKEN)].map((m) => m[0]));
  const out = [];
  for (const [w, uz] of dict) {
    const form = w.replace(ARTICLE, '');
    const f = form.toLowerCase();
    const ok = cjk ? f.length >= (lang === 'ja' && KANA.test(f) ? 3 : 2) && low.includes(f) : f.length >= 3 && (f.includes(' ') ? low.includes(f) : tokens.has(f));
    if (ok && !out.some((x) => x.form.toLowerCase() === f)) out.push({ form: text.substr(low.indexOf(f), form.length), base: w, translation: uz });
    if (out.length >= 3) break;
  }
  return out;
}

// Hikoya: bir bosqichning gaplaridan qisqa matn, so'zlar lug'atdan izohlanadi.
function story(b, lang, settings) {
  const units = Object.keys(b.sentences);
  const unit = settings.unit && b.sentences[settings.unit] ? settings.unit : units[Math.floor(Math.random() * units.length)];
  const list = b.sentences[unit].slice(0, 8);
  const dict = allWords(b);
  const sentences = list.map(([text, translation]) => ({
    text,
    translation,
    words: glossFor(text, dict, lang),
  }));
  const others = allSentences(b).filter((s) => !list.includes(s)).map((s) => s[1]);
  const questions = sample(list, 3).map((s) => ({ question: `Matnda qaysi gap bor edi? (${s[0]})`, correct: s[1], wrong: distractors(others, s[1]) }));
  const u = COURSE.byId(unit);
  return { title: u ? u.title : 'Hikoya', title_uz: u ? u.title : 'Hikoya', sentences, questions: questions.filter((q) => q.wrong.length === 3) };
}

// ---------- lug'at to'plami ----------

// Kelishik/zamon qo'shimchalari bilan uchrasa ham topiladi: квартира → квартиру, arbeiten → arbeite.
function stemHit(text, word, lang) {
  if (lang === 'zh' || lang === 'ja') return false;
  if (lang === 'ko') {
    // Koreyscha: qo'shimchalar so'zga qo'shilib yoziladi (집 → 집에, 일하다 → 일해요).
    const k = word.endsWith('다') && word.length >= 3 ? word.slice(0, -1) : word;
    return k.length >= 2 && !k.includes(' ') && text.split(/\s+/).some((t) => t.startsWith(k));
  }
  const f = word.replace(ARTICLE, '').toLowerCase();
  if (f.includes(' ') || f.length < 5) return false;
  const stem = f.slice(0, f.length - (f.length >= 7 ? 3 : 2));
  return [...text.toLowerCase().matchAll(TOKEN)].some((m) => m[0].startsWith(stem) && m[0].length <= f.length + 3);
}

function vocab(lang, themeId, exclude = []) {
  const b = get(lang);
  if (!b) return null;
  const known = new Set(exclude.map((w) => w.toLowerCase()));
  const list = (b.words[themeId] || []).filter((w) => !known.has(w[0].toLowerCase()));
  // Misol gap: avval mavzuga mos bosqichlardan, topilmasa — butun bazadan (so'z butunligicha uchrashi kerak).
  const own = (THEME_UNITS[themeId] || []).flatMap((u) => b.sentences[u] || []);
  const examples = own.concat(allSentences(b).filter((x) => !own.includes(x)));
  return list.slice(0, THEMES.PACK_SIZE).map(([word, translation]) => {
    const ex = examples.find((x) => glossFor(x[0], [[word, translation]], lang).length) || examples.find((x) => stemHit(x[0], word, lang));
    return { word, translation, example: ex ? ex[0] : '', example_uz: ex ? ex[1] : '' };
  });
}

// ---------- grammatika kartochkasi ----------

function grammar(lang, unitId) {
  const b = get(lang);
  const unit = COURSE.byId(unitId);
  if (!b || !unit) return null;
  const rule = (unit.grammar && unit.grammar[lang]) || '';
  const list = b.sentences[unitId] || [];
  const words = UNIT_THEMES[unitId].flatMap((t) => b.words[t] || []);
  const sections = [
    { heading: 'Bu bosqichda nimani o\'rganamiz', text: rule || unit.topic, examples: list.slice(0, 4).map(([text, uz]) => ({ text, uz })) },
  ];
  if (list.length > 4) sections.push({ heading: 'Yana misollar', text: "Gaplarni ovoz chiqarib o'qing va tarjimasini yopib, o'zingiz tarjima qilib ko'ring.", examples: list.slice(4, 8).map(([text, uz]) => ({ text, uz })) });
  const exercises = quizItems(b, lang, words, list, 6).map((q) => ({ question: q.question, correct: q.correct, wrong: q.wrong, explanation: q.explanation }));
  return {
    title: unit.title,
    intro: `Mavzu: ${unit.topic}.`,
    sections,
    table: { headers: ["So'z", 'Tarjima'], rows: words.slice(0, 10).map((w) => [w[0], w[1]]) },
    tip: "Har kuni shu bosqichdagi 5 ta gapni ovoz chiqarib takrorlang — ertasi kuni ularni tarjimasiz eslab ko'ring.",
    exercises,
  };
}

// ---------- daraja testi ----------

function placement(lang) {
  const b = get(lang);
  if (!b) return null;
  const trPool = allWords(b).map((w) => w[1]);
  const sPool = allSentences(b);
  const easy = ['basics', 'greet', 'numbers', 'family', 'food'].flatMap((t) => b.words[t] || []);
  const harder = ['docs', 'work', 'hospital', 'feelings', 'safety', 'study'].flatMap((t) => b.words[t] || []);
  const mk = (level, list, n) =>
    sample(list, n).map((w) => ({ level, question: `«${w[0]}» so'zining ma'nosi qanday?`, correct: w[1], wrong: distractors(trPool, w[1], 3, senses(b).meaningsOf(w[0])), explanation: `${w[0]} — ${w[1]}.` }));
  const sent = (level, units, n) =>
    sample(units.flatMap((u) => b.sentences[u] || []), n).map((s) => ({ level, question: `«${s[0]}» — bu gap nimani anglatadi?`, correct: s[1], wrong: distractors(sPool.map((x) => x[1]), s[1]), explanation: `${s[0]} — ${s[1]}` }));
  const items = [...mk('A1', easy, 5), ...mk('A2', harder, 5), ...sent('B1', ['u4', 'u5', 'u6', 'u7', 'u8'], 5), ...sent('B2', ['u9', 'u10', 'u11', 'u12'], 5)];
  return { items: items.filter((x) => x.wrong.length >= 2) };
}

// ---------- imtihon bo'limlari ----------

function examSection(lang, exam, section, kind) {
  const b = get(lang);
  if (!b) return null;
  if (b.x[section.id] && kind === 'choice') {
    return { instructions_uz: "Har bir savolga bitta to'g'ri javobni tanlang.", passages: [{ title: '', text: '', questions: sample(b.x[section.id], 10) }] };
  }
  const level = String(exam.level || 'A2').toUpperCase();
  const late = /B|C/.test(level);
  const units = late ? ['u7', 'u8', 'u9', 'u10', 'u11', 'u12'] : ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'];
  if (kind === 'choice') {
    if (section.id === 'grammar') {
      const words = units.flatMap((u) => UNIT_THEMES[u]).flatMap((t) => b.words[t] || []);
      const sentences = units.flatMap((u) => b.sentences[u] || []);
      return { instructions_uz: "Har bir savolga bitta to'g'ri javobni tanlang.", passages: [{ title: '', text: '', questions: quizItems(b, lang, words, sentences, 10) }] };
    }
    const picks = sample(units.filter((u) => (b.sentences[u] || []).length >= 4), 2);
    const passages = picks.map((u) => {
      const list = b.sentences[u].slice(0, 8);
      const others = allSentences(b).filter((s) => !list.includes(s)).map((s) => s[1]);
      const unit = COURSE.byId(u);
      return {
        title: unit ? unit.title : '',
        text: list.map((s) => s[0]).join(lang === 'zh' || lang === 'ja' ? '' : ' '),
        questions: sample(list, 4).map((s) => ({
          question: section.id === 'listening' ? `Matnda nima deyildi? (${s[1].split(' ').slice(0, 3).join(' ')}...)` : `Matnga ko'ra qaysi fikr to'g'ri?`,
          correct: s[1],
          wrong: distractors(others, s[1]),
          explanation: `Matnda: «${s[0]}»`,
        })).filter((q) => q.wrong.length === 3),
      };
    });
    return {
      instructions_uz: section.id === 'listening' ? "Matnni tinglang va savollarga javob bering." : "Matnni o'qing va savollarga javob bering.",
      passages,
    };
  }
  if (kind === 'writing') {
    const w = sample(b.write.filter(Boolean).flat(), 1)[0];
    if (!w) return null;
    return { instructions_uz: "Topshiriqni o'qing va barcha bandlarga javob yozing.", task: w.text, task_uz: w.uz, points: w.bullets, min_words: late ? 80 : 40 };
  }
  const tasks = sample(b.q1.concat(b.q3), 4).map(([prompt, prompt_uz]) => ({ prompt, prompt_uz }));
  return tasks.length ? { instructions_uz: "Har bir savolga 2-4 gap bilan og'zaki javob bering.", tasks } : null;
}

// ---------- imtihonga tayyorgarlik ----------

function speakTest(lang, seen = []) {
  const b = get(lang);
  const tasks = b ? b.tasks.filter(Boolean) : [];
  if (!b || b.q1.length < 3 || !tasks.length) return null;
  const fresh = tasks.filter((t) => !seen.includes(t.text));
  const task = sample(fresh.length ? fresh : tasks, 1)[0];
  const part = (list) => {
    const qs = sample(list, 5);
    return { topic: '', questions: qs.map((q) => q[0]), questions_uz: qs.map((q) => q[1]) };
  };
  return {
    part1: part(b.q1),
    part2: { task: task.text, task_uz: task.uz, bullets: task.bullets, followup: task.followup || '' },
    part3: part(b.q3.length >= 3 ? b.q3 : b.q1),
  };
}

function writeTask(lang, index, seen = []) {
  const b = get(lang);
  const list = b ? b.write[index] || b.write.find(Boolean) || [] : [];
  const fresh = list.filter((w) => !seen.includes(w.text.slice(0, 160)));
  const w = sample(fresh.length ? fresh : list, 1)[0];
  return w ? { task: w.text, task_uz: w.uz, points: w.bullets } : null;
}

// ---------- lug'at qidiruvi va so'z tarjimasi ----------

// Lug'at kitobi uchun bazadagi barcha so'zlar: [so'z, tarjima (bir nechta ma'no «; » bilan), mavzu].
const dictCache = new Map();
function dictionary(lang) {
  if (dictCache.has(lang)) return dictCache.get(lang);
  const b = get(lang);
  if (!b) return null;
  const map = new Map();
  for (const [theme, list] of Object.entries(b.words))
    for (const [word, uz] of list) {
      const e = map.get(word);
      if (!e) map.set(word, [word, uz, theme]);
      else if (!e[1].split('; ').includes(uz)) e[1] += `; ${uz}`;
    }
  const out = [...map.values()];
  dictCache.set(lang, out);
  return out;
}

function lookup(lang, q) {
  const b = get(lang);
  if (!b) return null;
  const s = q.toLowerCase();
  const bare = (w) => w.toLowerCase().replace(/^(der|die|das|the|to|a|an|le|la|l'|les|el|los|las)\s+/, '');
  const hit = allWords(b).find((w) => bare(w[0]) === bare(s) || w[1].toLowerCase().split(/[,;]\s*/).includes(s));
  if (!hit) return null;
  const ex = allSentences(b).find((x) => x[0].toLowerCase().includes(bare(hit[0])));
  const all = [...new Set(senses(b).meaningsOf(hit[0]).flatMap((m) => m.split(/;\s*/)))];
  return { found: true, word: hit[0], translation: all.join('; ') || hit[1], pron: '', note: '', example: ex ? ex[0] : '', example_uz: ex ? ex[1] : '' };
}

// ---------- eslab qolish yo'li (AI'siz) ----------

// Barcha tillardagi tarjimalardan o'zbekcha so'zlar: talaffuzga o'xshash «kalit so'z» shu yerdan olinadi.
let uzWords = null;
function uzPool() {
  if (!uzWords) {
    const set = new Set();
    for (const f of fs.readdirSync(DIR).filter((x) => /^[a-z]{2}\.txt$/.test(x))) {
      const b = get(f.slice(0, 2));
      if (!b) continue;
      for (const [, uz] of allWords(b))
        for (const t of uz.toLowerCase().split(/[^a-z'ʻ’]+/))
          if (t.length >= 4 && t.length <= 9 && !/'$/.test(t) && !/^'/.test(t)) set.add(t.replace(/[ʻ’]/g, "'"));
    }
    uzWords = [...set];
  }
  return uzWords;
}

const VOWELS = /[aeiouy]/;
// Lotin yozuvdagi so'zni taxminiy bo'g'inlarga bo'ladi: «balkon» → «bal-kon».
function syllables(s) {
  // sh, ch, ts, ng, ny — bitta tovush: bo'linmaydi (vaqtincha bitta belgiga almashtiriladi).
  const DI = { sh: '\u0001', ch: '\u0002', ts: '\u0003', ng: '\u0004', sch: '\u0005' };
  const back = Object.fromEntries(Object.entries(DI).map(([k, v]) => [v, k]));
  const t = s.toLowerCase().replace(/sch|sh|ch|ts|ng/g, (m) => DI[m]);
  const out = [];
  let cur = '';
  for (let i = 0; i < t.length; i++) {
    cur += t[i];
    const next = t[i + 1];
    const after = t[i + 2];
    if (VOWELS.test(t[i]) && next && !VOWELS.test(next) && after && VOWELS.test(after)) {
      out.push(cur);
      cur = '';
    } else if (!VOWELS.test(t[i]) && next && !VOWELS.test(next) && VOWELS.test(cur) && after && VOWELS.test(after) && t[i] !== ' ') {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  return out.join('-').replace(/-?\s+-?/g, ' ').replace(/[\u0001-\u0005]/g, (c) => back[c]);
}

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);

function mnemo(lang, word, translation) {
  const b = get(lang);
  const sound = Reading.reading(lang, word) || (/^[\p{Script=Latin}\s'’-]+$/u.test(word) ? word.replace(ARTICLE, '') : '');
  const theme = b && b.themeOf.get(word);
  const emoji = (THEMES.byId(theme) || {}).icon || '🧠';
  const tr = translation.split(/[,;]/)[0].trim();
  const cog = Reading.cognate(lang, word, translation);
  if (cog) {
    return {
      sound,
      emoji: '🤝',
      hook: `Bu so'z o'zbekcha *${cog}* so'ziga o'xshaydi${sound ? ` (o'qilishi: ${sound})` : ''}. Shu o'xshashlikni eslasangiz bas — ${word} = ${tr}.`,
    };
  }
  if (!sound) {
    return {
      sound: '',
      emoji,
      hook: `Ovozini 3 marta tinglang va har safar ovoz chiqarib takrorlang. Shu payt *${tr}* ni aniq rasm qilib ko'z oldingizga keltiring — ovoz bilan rasm birga tez esda qoladi.`,
    };
  }
  const key = Reading.fold(sound);
  const own = new Set(translation.toLowerCase().split(/[^a-z'ʻ’]+/));
  let best = null;
  for (const u of uzPool()) {
    if (own.has(u)) continue;
    const f = Reading.fold(u);
    let n = 0;
    while (n < f.length && n < key.length && f[n] === key[n]) n++;
    if (n >= 3 && (!best || n > best.n || (n === best.n && hash(u + word) < hash(best.u + word)))) best = { u, n };
  }
  const syl = syllables(sound);
  if (best) {
    return {
      sound: syl,
      emoji,
      hook: `«${syl}» boshlanishi o'zbekcha *${best.u}* so'ziga o'xshaydi. Ko'z oldingizga keltiring: ${best.u} va ${tr} bitta rasmda. Keyin «${sound}» desangiz — ${best.u} → *${tr}* esga tushadi.`,
    };
  }
  return {
    sound: syl,
    emoji,
    hook: `Bo'g'inlab, ovoz chiqarib 3 marta ayting: «${syl}». Har safar *${tr}* ni ko'z oldingizga keltiring — ovoz va rasm birga yaxshi esda qoladi.`,
  };
}

const has = (lang) => Boolean(get(lang));

module.exports = { has, get, mnemo, dictionary, game, vocab, grammar, placement, examSection, speakTest, writeTask, lookup, parse };
