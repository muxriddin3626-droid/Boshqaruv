// Tadbir turlari. Turi dizayndan kelib chiqadi (themes.js dagi `event`; yozilmagan bo'lsa, nikoh to'yi).
// Nikohda ikki ism, qolganlarida bitta ism (groom maydonida saqlanadi) va yosh bo'ladi.
(function (root) {
  const plan = (...r) => r.map(([time, text]) => ({ time, text }));
  const EVENTS = {
    nikoh: {
      name: "Nikoh to'yi", inv: "Nikoh to'yiga taklifnoma", og: "to'yga taklifnoma", sizni: "Sizni nikoh to'yimizga taklif qilamiz.", place: "To'yxona nomi", wish: 'Kelin-kuyovga tilagingiz…', demo: ['Jasur', 'Malika', ''],
      welcome: "Hayotimizning eng quvonchli kunini siz bilan birga nishonlashni istaymiz. Tashrifingiz to'yimizga fayz, duoyingiz esa yangi oilamizga baraka olib keladi.",
      schedule: plan(['18:00', 'Mehmonlarni kutib olish'], ['18:30', 'Kelin-kuyovni kutib olish'], ['19:00', "To'y bazmi"], ['21:00', "To'y torti"], ['22:30', 'Tantana yakuni']),
      now: "To'yimiz boshlandi!", past: "To'yimiz bo'lib o'tdi. Biz bilan bo'lganingiz uchun rahmat!",
    },
    tugilgan: {
      name: "Tug'ilgan kun", inv: "Tug'ilgan kunga taklifnoma", og: "tug'ilgan kunga taklifnoma", sizni: "Sizni tug'ilgan kunga taklif qilamiz.", place: 'Joy nomi (kafe yoki uy)', who: 'Kimning tug\'ilgan kuni (ismi)', wish: "Tug'ilgan kun egasiga tilagingiz…", demo: ['Imrona', '', 6],
      welcome: "Bu quvonchli kunni siz bilan birga nishonlashni istaymiz. O'yin-kulgi, shirinliklar va yaxshi kayfiyat sizni kutmoqda!",
      schedule: plan(['15:00', 'Mehmonlarni kutib olish'], ['15:30', "O'yinlar va musobaqalar"], ['16:30', 'Bayram dasturxoni'], ['17:30', "Bayram torti va tilaklar"], ['18:30', 'Bayram yakuni']),
      now: 'Bayram boshlandi!', past: "Bayram bo'lib o'tdi. Biz bilan bo'lganingiz uchun rahmat!", time: '15:00',
    },
    yubiley: {
      name: 'Yubiley', inv: 'Yubileyga taklifnoma', og: 'yubileyga taklifnoma', sizni: 'Sizni yubiley kechasiga taklif qilamiz.', place: "To'yxona yoki restoran nomi", who: 'Yubiley egasining ismi', wish: 'Yubiley egasiga tilagingiz…', demo: ['Anvar Karimov', '', 50],
      welcome: "Hayotning yana bir go'zal marrasini eng yaqin insonlar davrasida nishonlaymiz. Tashrifingiz kechamizga fayz bag'ishlaydi.",
      schedule: plan(['18:00', 'Mehmonlarni kutib olish'], ['18:30', 'Tabrik va tilaklar'], ['19:00', 'Bayram dasturxoni'], ['21:00', 'Bayram torti va tilaklar'], ['22:30', 'Tantana yakuni']),
      now: 'Bayram boshlandi!', past: "Bayram bo'lib o'tdi. Biz bilan bo'lganingiz uchun rahmat!", time: '18:00',
    },
    sunnat: {
      name: "Sunnat to'yi", inv: "Sunnat to'yiga taklifnoma", og: "sunnat to'yiga taklifnoma", sizni: "Sizni sunnat to'yimizga taklif qilamiz.", place: "To'yxona nomi", who: "To'y bolaning ismi (bir nechta bo'lsa: Amir va Umar)", wish: "To'y bolaga tilagingiz…", demo: ['Amirbek', '', 5],
      welcome: "O'g'limizning sunnat to'yi munosabati bilan yozilgan dasturxonimizga lutfan taklif etamiz. Tashrifingiz va duoyingiz biz uchun katta sharaf.",
      schedule: plan(['17:00', 'Mehmonlarni kutib olish'], ['18:00', "To'y bolani kutib olish"], ['18:30', "To'y bazmi"], ['20:30', "Duo va tilaklar"], ['22:00', 'Tantana yakuni']),
      now: "To'yimiz boshlandi!", past: "To'yimiz bo'lib o'tdi. Biz bilan bo'lganingiz uchun rahmat!", time: '17:00',
    },
    beshik: {
      name: "Beshik to'yi", inv: "Beshik to'yiga taklifnoma", og: "beshik to'yiga taklifnoma", sizni: "Sizni beshik to'yimizga taklif qilamiz.", place: 'Joy nomi', who: "Chaqaloqning ismi", wish: 'Chaqaloqqa tilagingiz…', demo: ['Sofiya', '', ''], noAge: true,
      welcome: "Oilamizga quvonch olib kelgan farzandimizning beshik to'yiga lutfan taklif etamiz. Quvonchimizga sherik bo'ling!",
      schedule: plan(['12:00', 'Mehmonlarni kutib olish'], ['13:00', 'Chaqaloqni beshikka belash'], ['13:30', "To'y dasturxoni"], ['15:00', 'Duo va tilaklar']),
      now: "To'yimiz boshlandi!", past: "To'yimiz bo'lib o'tdi. Biz bilan bo'lganingiz uchun rahmat!", time: '12:00',
    },
  };
  const THEMES = root.THEMES || (typeof require === 'function' ? require('./themes.js') : {});
  const API = {
    EVENTS,
    id: (theme) => (THEMES[theme] && THEMES[theme].event) || 'nikoh',
    of: (d) => EVENTS[API.id(typeof d === 'string' ? d : d.theme)],
    names: (d) => (d.bride ? `${d.groom} va ${d.bride}` : d.groom),
    alt: (d) => [d.groom, d.bride].filter(Boolean).join(', '),
  };
  if (typeof module !== 'undefined') module.exports = API;
  else root.Events = API;
})(this);
