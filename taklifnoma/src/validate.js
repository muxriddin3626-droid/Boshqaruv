// Tashqaridan kelgan taklifnoma ma'lumotini tozalaydi. Xato bo'lsa, { error } qaytaradi.
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isDate = (v) => {
  if (!/^20\d\d-\d\d-\d\d$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !isNaN(d) && d.toISOString().slice(0, 10) === v;
};
const httpsUrl = (v) => {
  try {
    const u = new URL(str(v, 500));
    return u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
};
const TUNES = require('../public/tunes.js');
const THEMES = require('../public/themes.js');
const Events = require('../public/events.js');
const Cards = require('../public/cards.js');
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

// «Sevgi va tabriklar» sahifasi: kimga, kimdan va matn
function cleanCard(b) {
  if (!Cards.has(b.theme)) return { error: 'Dizayn topilmadi' };
  const d = { kind: 'tabrik', theme: b.theme, groom: str(b.groom, 30), from: str(b.from, 40), text: str(b.text, 700), music: b.music === 'none' || (typeof b.music === 'string' && Object.hasOwn(TUNES, b.music)) ? b.music : 'auto' };
  if (!d.groom) return { error: 'Kimga yuborishingizni yozing' };
  if (!d.text) return { error: 'Matnni yozing' };
  // O'yinning o'z mazmuni: savollar yoki sovg'alar
  const o = b.oyin && typeof b.oyin === 'object' ? b.oyin : {};
  if (d.theme === 'bilasan') {
    const savollar = list(o.savollar, 8)
      .map((q) => ({ s: str(q && q.s, 120), v: list(q && q.v, 4).map((x) => str(x, 50)), t: Number(q && q.t) }))
      .filter((q) => q.s && q.v.length > 1 && q.v.every(Boolean) && Number.isInteger(q.t) && q.t >= 0 && q.t < q.v.length);
    if (o.savollar && !savollar.length) return { error: 'Kamida bitta savol va ikkita javob yozing' };
    d.oyin = { savollar: o.savollar ? savollar : Cards.SAVOLLAR };
  }
  if (d.theme === 'gildirak') {
    const sovgalar = list(o.sovgalar, 8).map((x) => str(x, 28)).filter(Boolean);
    if (o.sovgalar && sovgalar.length < 2) return { error: "Kamida ikkita sovg'a yozing" };
    d.oyin = { sovgalar: o.sovgalar ? sovgalar : Cards.SOVGALAR };
  }
  return { data: d };
}
// Oluvchining javobi: tugmadagi so'zlardan biri va ixtiyoriy matn, kun, vaqt, joy
function cleanAnswer(d, b) {
  const t = Cards.tur(d.theme);
  const javob = t.javob.includes(b.javob) ? b.javob : '';
  const matn = str(b.matn, 500);
  const natija = t === Cards.TURLAR.oyin ? str(b.natija, 90) : ''; // o'yin natijasi
  if (natija && !javob && !matn) return { yes: false, list: [`🎮 ${natija}`] };
  if (!javob && !matn) return null;
  const kun = isDate(str(b.kun, 10)) ? b.kun.trim().split('-').reverse().join('.') : '';
  const vaqt = isTime(str(b.vaqt, 5)) ? b.vaqt.trim() : '';
  const joy = t.joy && t.joy.includes(b.joy) ? b.joy : '';
  return { yes: javob === t.javob[0], list: [javob, [kun, vaqt].filter(Boolean).join(', '), joy, matn && `«${matn}»`].filter(Boolean) };
}

function cleanInvitation(b) {
  if (!b || typeof b !== 'object') return { error: "Ma'lumot noto'g'ri" };
  if (b.kind === 'tabrik') return cleanCard(b);
  const d = {
    theme: typeof b.theme === 'string' && Object.hasOwn(THEMES, b.theme) ? b.theme : 'bordo',
    groom: str(b.groom, 40),
    bride: str(b.bride, 40),
    date: str(b.date, 10),
    time: str(b.time, 5),
    title: str(b.title, 60),
    welcome: str(b.welcome, 800),
    venue: str(b.venue, 100),
    address: str(b.address, 200),
    mapUrl: httpsUrl(b.mapUrl),
    schedule: list(b.schedule, 12)
      .map((r) => ({ time: str(r && r.time, 5), text: str(r && r.text, 80) }))
      .filter((r) => isTime(r.time) && r.text),
    dress: str(b.dress, 300),
    colors: list(b.colors, 5).filter((c) => /^#[0-9a-f]{6}$/i.test(c)),
    rsvpBy: str(b.rsvpBy, 10),
    prefQ: str(b.prefQ, 120),
    prefs: list(b.prefs, 10).map((p) => str(p, 40)).filter(Boolean),
    verse: b.verse !== false, // «Kino» dizaynidagi oyat
    card: str(b.card, 24).replace(/[^\d ]/g, ''),
    cardOwner: str(b.cardOwner, 60),
    // 'auto': dizaynga mosi, 'own': yuklangan qo'shiq, 'none': musiqasiz, yoki kuy nomi
    music: ['own', 'none'].includes(b.music) || (typeof b.music === 'string' && Object.hasOwn(TUNES, b.music)) ? b.music : 'auto',
  };
  const nikoh = Events.id(d.theme) === 'nikoh';
  if (!nikoh) { // bitta ism va yosh
    d.bride = '';
    const n = Number(b.age);
    d.age = !Events.of(d).noAge && Number.isInteger(n) && n > 0 && n < 121 ? n : '';
  }
  if (nikoh && (!d.groom || !d.bride)) return { error: 'Kuyov va kelin ismini yozing' };
  if (!d.groom) return { error: 'Ismni yozing' };
  if (!isDate(d.date)) return { error: nikoh ? "To'y sanasini tanlang" : 'Sanani tanlang' };
  if (!isTime(d.time)) return { error: 'Boshlanish vaqtini tanlang' };
  if (!d.venue) return { error: nikoh ? "To'yxona nomini yozing" : 'Joy nomini yozing' };
  if (d.rsvpBy && !isDate(d.rsvpBy)) d.rsvpBy = '';
  return { data: d };
}

// Brauzer yuborgan surat (data URL). Turi fayl boshidagi baytlardan aniqlanadi.
function cleanPhoto(v) {
  const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(v || '');
  if (!m) return null;
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length < 12 || buf.length > 1_500_000) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return { buf, type: 'image/jpeg' };
  if (buf.subarray(0, 4).toString('hex') === '89504e47') return { buf, type: 'image/png' };
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return { buf, type: 'image/webp' };
  return null;
}

module.exports = { str, cleanInvitation, cleanAnswer, cleanPhoto };
