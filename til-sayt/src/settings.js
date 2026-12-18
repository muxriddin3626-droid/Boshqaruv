// Sayt sozlamalari: standart qiymatlar muhit o'zgaruvchilaridan (.env), admin panelida
// o'zgartirilganlari bazadan olinadi. O'zgarish serverni qayta ishga tushirmasdan kuchga kiradi.
const db = require('./db');
const P = require('../public/plans.js');

const DEFAULTS = {
  limitsOn: process.env.FREE_LIMITS !== 'off',
  freeLessons: Number(process.env.FREE_LESSONS || 2),
  freePractice: Number(process.env.FREE_PRACTICE || 6),
  freeExam: Number(process.env.FREE_EXAM_SECTIONS || 10),
  refBonusDays: Number(process.env.REF_BONUS_DAYS || 3),
  trialDays: Number(process.env.TRIAL_DAYS || 3),
  trialMinutes: Number(process.env.TRIAL_MINUTES || 10),
  premiumPrice: process.env.PREMIUM_PRICE || '',
  premiumContact: process.env.PREMIUM_CONTACT || '',
  announcement: '',
  prices: P.DEFAULT_PRICES,
  cardNumber: process.env.PAYMENT_CARD_NUMBER || '',
  cardHolder: process.env.PAYMENT_CARD_HOLDER || '',
  cardBank: process.env.PAYMENT_CARD_BANK || '',
  autoApprove: process.env.PAYMENT_AUTO_APPROVE !== 'off',
  // Pulni qaytarish kafolati: to'lovdan keyin shuncha kun ichida so'rash mumkin (0 — o'chiq).
  guaranteeDays: Number(process.env.GUARANTEE_DAYS || 7),
  // Sinov tugagach birinchi xarid uchun chegirma: foiz (0 — o'chiq) va necha soat amal qilishi.
  offerPercent: Number(process.env.OFFER_PERCENT || 30),
  offerHours: Number(process.env.OFFER_HOURS || 24),
  // Bosh sahifadagi haqiqiy sharhlar: har qatorda «Ism — matn».
  reviews: '',
  cheapFreeModel: process.env.FREE_CHEAP_MODEL !== 'off',
  usdRate: Number(process.env.USD_RATE || 12800),
  costAlertUsd: Number(process.env.COST_ALERT_USD || 1),
  userDailyCapUsd: Number(process.env.USER_DAILY_CAP_USD || 0),
  dailyBudgetUsd: Number(process.env.DAILY_BUDGET_USD || 0),
};

// Narxlar: har tarif uchun { 1: so'm, 3: so'm, 12: so'm }.
function validPrices(v) {
  return (
    v &&
    typeof v === 'object' &&
    P.PLANS.every((p) => v[p.id] && P.PERIODS.every((d) => Number.isInteger(v[p.id][d.months]) && v[p.id][d.months] >= 0 && v[p.id][d.months] <= 100000000))
  );
}

// Har sozlama uchun tekshiruv: noto'g'ri qiymat qabul qilinmaydi.
const VALIDATE = {
  limitsOn: (v) => typeof v === 'boolean',
  freeLessons: (v) => Number.isInteger(v) && v >= 0 && v <= 1000,
  freePractice: (v) => Number.isInteger(v) && v >= 0 && v <= 1000,
  freeExam: (v) => Number.isInteger(v) && v >= 0 && v <= 1000,
  refBonusDays: (v) => Number.isInteger(v) && v >= 0 && v <= 365,
  trialDays: (v) => Number.isInteger(v) && v >= 0 && v <= 30,
  trialMinutes: (v) => Number.isInteger(v) && v >= 1 && v <= 120,
  premiumPrice: (v) => typeof v === 'string' && v.length <= 100,
  premiumContact: (v) => typeof v === 'string' && v.length <= 100,
  announcement: (v) => typeof v === 'string' && v.length <= 300,
  prices: validPrices,
  cardNumber: (v) => typeof v === 'string' && v.length <= 40,
  cardHolder: (v) => typeof v === 'string' && v.length <= 80,
  cardBank: (v) => typeof v === 'string' && v.length <= 80,
  autoApprove: (v) => typeof v === 'boolean',
  guaranteeDays: (v) => Number.isInteger(v) && v >= 0 && v <= 60,
  offerPercent: (v) => Number.isInteger(v) && v >= 0 && v <= 90,
  offerHours: (v) => Number.isInteger(v) && v >= 1 && v <= 720,
  reviews: (v) => typeof v === 'string' && v.length <= 3000,
  cheapFreeModel: (v) => typeof v === 'boolean',
  usdRate: (v) => typeof v === 'number' && v >= 1000 && v <= 100000,
  costAlertUsd: (v) => typeof v === 'number' && v >= 0 && v <= 1000,
  userDailyCapUsd: (v) => typeof v === 'number' && v >= 0 && v <= 1000,
  dailyBudgetUsd: (v) => typeof v === 'number' && v >= 0 && v <= 100000,
};

let current = { ...DEFAULTS };

async function load() {
  const saved = await db.getSettings();
  current = { ...DEFAULTS };
  for (const [k, v] of Object.entries(saved)) {
    // Narxlar: keyin qo'shilgan tariflar (masalan Mini) uchun saqlanmagan bo'lsa — standart narx.
    const val = k === 'prices' && v && typeof v === 'object' ? { ...P.DEFAULT_PRICES, ...v } : v;
    if (Object.hasOwn(VALIDATE, k) && VALIDATE[k](val)) current[k] = val;
  }
  return current;
}

// patch: { kalit: qiymat }. Faqat ma'lum va to'g'ri qiymatlar saqlanadi.
async function update(patch) {
  const clean = {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (Object.hasOwn(VALIDATE, k) && VALIDATE[k](v)) clean[k] = typeof v === 'string' ? v.trim() : v;
  }
  if (Object.keys(clean).length) await db.setSettings(clean);
  return load();
}

const get = () => current;
const freeLimits = () => ({ lesson: current.freeLessons, practice: current.freePractice, exam: current.freeExam });

module.exports = { load, update, get, freeLimits, DEFAULTS };
