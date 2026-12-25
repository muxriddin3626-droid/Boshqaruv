// Obuna tariflari: kunlik ovozli dars daqiqalari va narxlar (so'm). Narxlarni admin panelida
// o'zgartirish mumkin — bu yerdagilar standart qiymatlar. Fayl brauzerda ham, serverda ham ishlatiladi.
(function (root) {
  // Sotuvda bitta tarif.
  const PLANS = [{ id: 'premium', name: 'Premium', title: 'To\'liq', minutes: 10, popular: true }];

  // Eski tariflar: sotilmaydi, lekin ularni avval sotib olganlar muddati tugaguncha shu tarifda qoladi.
  const LEGACY = [
    { id: 'mini', name: 'Mini', title: 'Boshlang\'ich', minutes: 10, economy: true, legacy: true },
    { id: 'light', name: 'Light', title: 'Oddiy', minutes: 10, legacy: true },
    { id: 'standard', name: 'Standard', title: 'Asosiy', minutes: 20, legacy: true },
    { id: 'pro', name: 'Pro', title: 'VIP', minutes: 50, legacy: true },
  ];

  // Muddatlar: oylar soni va beriladigan kunlar.
  const PERIODS = [
    { months: 1, days: 30, label: '1 oy' },
    { months: 3, days: 90, label: '3 oy' },
    { months: 12, days: 365, label: '1 yil' },
  ];

  const DEFAULT_PRICES = {
    premium: { 1: 199000, 3: 537000, 12: 1791000 },
  };

  const byId = (id) => PLANS.find((p) => p.id === id) || LEGACY.find((p) => p.id === id) || null;
  const fmt = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;

  // Chegirmali narx (1000 so'mgacha yaxlitlanadi) — brauzer va server bir xil hisoblaydi.
  const discount = (amount, percent) => (percent > 0 ? Math.round((amount * (100 - percent)) / 100 / 1000) * 1000 : amount);
  const API = { PLANS, LEGACY, PERIODS, DEFAULT_PRICES, byId, fmt, discount, DEFAULT_PLAN: 'premium' };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.PLANS = API;
})(typeof window !== 'undefined' ? window : globalThis);
