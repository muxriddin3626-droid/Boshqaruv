// Telefon raqam, Telegram/Instagram niki va havolalar: suhbatlarda yuborilmaydi, anketada koʻrinmaydi.
const TEXT = '🔒 Telefon raqam, Telegram yoki Instagram nikini va havolani yuborib boʻlmaydi. Shu yerning oʻzida yozishing 🙂';

const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ы: 'i', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h', ъ: '', ь: '' };
const WORDS = { nol: 0, nul: 0, bir: 1, ikki: 2, uch: 3, tort: 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, toqqiz: 9, on: 10, yigirma: 20, ottiz: 30, qirq: 40, ellik: 50, oltmish: 60, yetmish: 70, sakson: 80, toqson: 90, yuz: 100 };
const NUMBER = new RegExp(`\\b(${Object.keys(WORDS).join('|')})\\b`, 'g');

// Emoji raqamlar, bezakli harflar, kirillcha va koʻrinmas belgilar bitta koʻrinishga keltiriladi.
const plain = (text) =>
  String(text ?? '').slice(0, 4000).normalize('NFKC').toLowerCase()
    .replace(/[\u200b-\u200f\u2060\ufeff\ufe0f\u20e3\u00ad]/g, '')
    .replace(/[ʻʼ‘’'`´]/g, '')
    .replace(/[а-яёўқғҳ]/g, (c) => CYR[c] ?? c);

// Sana va soat telefon emas. Soʻz bilan yozilgan raqam ("toʻqson bir...") ham raqam.
const numbers = (text) =>
  text
    .replace(/\b(?:0?[1-9]|[12]\d|3[01])[./-](?:0?[1-9]|1[0-2])[./-](?:19|20)\d\d\b/g, ' x ')
    .replace(/(?<![\d:]\s*)\b(?:[01]?\d|2[0-3]):[0-5]\d\b(?!\s*[:\d-])/g, ' x ')
    .replace(NUMBER, (w) => ` ${WORDS[w]} `)
    .replace(/(?<=\d\s*)o(?=[\do\s]|$)/g, '0');
const GAP = '[\\s().,:;*/|+_–—-]*';
const LONG = new RegExp(`\\d(?:${GAP}\\d){8,}`);

const APP = '(?:telegram+|telegrm|teleg|tg|instagram+|insta|inst|ig|whats?app?|watsap|vatsap|votsap|imo|tik ?tok|snapchat|facebook|fb|nik|nick|username|yuzer)(?:im|ing|m|ng|si|i|da|dan|dagi|ga|ni|niki)?';
const NICK = '(?=[a-z0-9_.]*[a-z])(?:[a-z0-9.]*[0-9_][a-z0-9_.]*|[a-z0-9]+\\.[a-z0-9_.]+)';
const RULES = [
  /@\s?[a-z0-9_.]{3,}/, // @nik, pochta
  /https?:|www\./,
  /\b[a-z0-9-]+\s?\.\s?(?:com|ru|uz|me|net|org|io|link|ly|dog)\b/,
  /\b(?=[a-z0-9_]{5})[a-z0-9]+_[a-z0-9_]+/, // ali_valiyev
  new RegExp(`\\b${APP}\\b[\\s:=>,-]*(?:(?:nik|nick|nikim|nickim|bu|mana|meniki)\\b[\\s:=>,-]*)*(?=[a-z0-9_.]{4})${NICK}`),
  new RegExp(`\\b${APP}\\s?[:=]\\s?[a-z][a-z0-9_.]{2,}`),
];
// "tg sardorbek" - nik, "tg bormi" - oddiy gap.
const PAIR = new RegExp(`^${APP}[\\s,-]+([a-z][a-z0-9]{3,})[.!)]*$`);
const TALK = /^(?:bor|yoq|ber|bera|kerak|yoz|kir|qosh|ayt|tashl|och|nima|qani|qana|qays|kim|qil|ishla|orqali|emas|ham|kanal|guruh|bot|olam|olish|tur|yaxshi|yomon|zor|sevim|video|rasm|sizda|menda|senda|bilan|uchun|chiqa|chiqi|oʻchir|ochir|story|storis|aka|opa)/;

function contact(raw) {
  const text = plain(raw);
  if (RULES.some((r) => r.test(text))) return true;
  const word = text.trim();
  if (/^[a-z][a-z.]{2,}\d{2,}[a-z0-9]*$/.test(word) && word.length > 5) return true; // yolgʻiz "sardor2003"
  const pair = word.match(PAIR);
  if (pair && !TALK.test(pair[1])) return true;
  const n = numbers(text);
  return LONG.test(n) || /\d{7,}/.test(n) || /\b\d{3}[ .-]\d\d[ .-]\d\d\b/.test(n);
}

// Raqamni boʻlib-boʻlib yuborish: faqat raqamdan iborat ketma-ket xabarlar qoʻshib koʻriladi.
const WINDOW = 3 * 60 * 1000;
const tails = new Map(); // kalit -> { digits, at }
function leaks(key, raw, now = Date.now()) {
  if (contact(raw)) return true;
  const n = numbers(plain(raw));
  if (!/\d/.test(n) || /\p{L}/u.test(n)) {
    if (/\p{L}/u.test(n)) tails.delete(key);
    return false;
  }
  const before = tails.get(key);
  const digits = (before && now - before.at < WINDOW ? before.digits : '') + n.replace(/\D/g, '');
  if (digits.length >= 9) return true;
  tails.delete(key);
  tails.set(key, { digits, at: now });
  if (tails.size > 2000) tails.delete(tails.keys().next().value);
  return false;
}

module.exports = { TEXT, contact, leaks };
