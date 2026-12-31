// «Sevgi va tabriklar»: bir kishiga yuboriladigan ismli sahifalar. Brauzer ham, server ham shu fayldan oladi.
// och: ochilish o'yini (tabrik.js); tur: javob turi va tayyor matnlar shundan; font: ism shrifti;
// ac/to/yo/fon: tugma, to'q, yozuv va qog'oz ranglari; fx: fon animatsiyasi (fx.js); music: tunes.js dagi kuy.
(function (root) {
  const TURLAR = {
    izhor: {
      name: 'Sevgi izhori', bosh: 'Senga atalgan', savol: 'Javobing qanday?', javob: ['Men ham seni ❤️', 'Yuragim urib ketdi 🙈', 'Yuzma-yuz aytaman'],
      matn: [
        "Buni ko'zingga qarab aytishga yuragim dov bermadi.\nShuning uchun yozyapman: men seni yaxshi ko'raman.\nSen borsan, shuning uchun har kunim chiroyli.",
        "Kuning qanday o'tganini birinchi bo'lib men eshitgim keladi.\nKulganingda dunyo bir zum to'xtab qoladi.\nSeni sevaman. Bugun ham, ertaga ham.",
        "Necha yil o'tsa ham, seni ko'rganda yuragim o'sha birinchi kundagidek uradi.\nYonimda bo'lganing uchun rahmat.\nSeni juda sevaman.",
      ],
    },
    uchrashuv: {
      name: 'Uchrashuvga taklif', bosh: 'Senga taklifnoma', savol: 'Men bilan uchrashasanmi?', javob: ['Ha, boraman!', "Yo'q"],
      joy: ['Kafe ☕', 'Sayr 🌳', 'Kino 🎬', "O'zing tanla ✨"],
      matn: [
        "Ikkita joy band qildim: biri menga, biri senga.\nFaqat bitta narsa yetishmayapti: sening «ha»ing.",
        "Telefonda yozishish yaxshi, lekin yuzma-yuz gaplashish undan ham yaxshi.\nBir oqshomingni menga bera olasanmi?",
        "Rejam oddiy: sen, men va uzoq suhbat.\nQolganini yo'l-yo'lakay o'ylab topamiz.",
      ],
    },
    taklif: {
      name: 'Turmush taklifi', bosh: 'Hayotimdagi eng muhim savol', savol: 'Menga turmushga chiqasanmi?', javob: ['Ha! 💍', "Menga biroz vaqt ber"],
      matn: [
        "Sen bilan o'tgan har kunim uyga qaytgandek iliq.\nMen shu tuyg'uni bir umr saqlamoqchiman.\nQolgan umrimni sen bilan o'tkazishni istayman.",
        "Ko'p o'yladim va bir narsani tushundim:\nkelajagimni qanday tasavvur qilsam ham, yonimda sen turibsan.",
        "Quvonchimni ham, tashvishimni ham sen bilan bo'lishgim keladi.\nBir dasturxon, bir uy, bir umr.",
      ],
    },
    tabrik: {
      name: 'Tabrik', bosh: 'Sizga tabrik keldi', savol: 'Javob yozasizmi?', javob: ['Katta rahmat! 🌷', "Ko'zimga yosh keldi 🥹", 'Quchoqlab qolaman 🤗'],
      matn: [
        "Tug'ilgan kuningiz muborak!\nUmringiz uzoq, sog'lig'ingiz mustahkam bo'lsin.\nYuzingizdan tabassum hech qachon ketmasin.",
        "8-mart muborak!\nSiz bor joyda uy ham, yurak ham iliq.\nHar kuningiz bahordek o'tsin.",
        "Onajon, bugun sizning kuningiz.\nBizga bergan mehringizni hech narsa bilan qaytarib bo'lmaydi.\nSizni juda yaxshi ko'ramiz.",
      ],
    },
    kechir: {
      name: 'Kechir', bosh: 'Senga aytmoqchi edim…', savol: 'Kechirasanmi?', javob: ['Kechirdim 🤍', 'Shirinlik evaziga 🍫', 'Hali xafaman'],
      matn: [
        "Men xato qildim va buni tushundim.\nSeni xafa qilish eng oxirgi istagim edi.\nIltimos, kechir.",
        "O'sha gaplarni aytmasligim kerak edi.\nSening ko'ngling men uchun haq bo'lishdan muhimroq.\nKechirasanmi?",
        "Sensiz kun uzun, uy jim.\nKel, yarashaylik. Men birinchi qadamni qo'ydim.",
      ],
    },
  };
  const CARDS = {
    yulduz: { name: 'Yulduz yuragi', tur: 'izhor', demo: ['Malika', 'Jasur'], font: 'Marck Script', ac: '#f0c75a', to: '#0d1640', yo: '#22306b', fon: '#fffaf0', fx: { kind: 'star', colors: ['#ffe9a8', '#ffffff', '#b9c8ff'] }, music: 'oydin', izoh: 'Yulduzlar ulanib, yurak bo\'ladi' },
    shisha: { name: 'Dengizdan maktub', tur: 'izhor', demo: ['Sevinch', 'Bobur'], font: 'Bad Script', ac: '#e07a6a', to: '#1d5a68', yo: '#27525c', fon: '#fbf3e2', fx: { kind: 'dust', colors: ['#ffffff', '#ffe3cf', '#cdeef0'] }, music: 'tolqin', izoh: "Shishaning tiqini ochilib, xat chiqadi" },
    daraxt: { name: 'Sevgi daraxti', tur: 'izhor', demo: ['Nilufar', 'Aziz'], font: 'Marck Script', ac: '#d8456b', to: '#7a2440', yo: '#6b2b40', fon: '#fffaf6', fx: { kind: 'petal', colors: ['#f48aa5', '#ffb9c8', '#e2506f'] }, music: 'ishq', izoh: "Bosib turilsa, yurak daraxti o'sadi" },
    qahva: { name: 'Ikki finjon', tur: 'uchrashuv', demo: ['Shahlo', 'Temur'], font: 'Pacifico', ac: '#c9783c', to: '#38211a', yo: '#4b2d22', fon: '#fdf4e7', fx: { kind: 'dust', colors: ['#ffd9a0', '#ffe9c9', '#e7a86f'] }, music: 'pianino', izoh: "Finjonlardan bug' ko'tarilib, ism yoziladi" },
    shar: { name: 'Osmon sayri', tur: 'uchrashuv', demo: ['Madina', 'Sardor'], font: 'Comfortaa', ac: '#e2553d', to: '#27506f', yo: '#27506f', fon: '#fffdf8', fx: { kind: 'bird', colors: ['#ffffff', '#fbe6cf'] }, music: 'shar', izoh: "Shar uchib, bulutlar ustidagi taklifni olib chiqadi" },
    uzuk: { name: 'Baxmal quticha', tur: 'taklif', demo: ['Dildora', 'Shohruh'], font: 'Marck Script', ac: '#d8b25a', to: '#0b3427', yo: '#184a39', fon: '#fbf8ee', fx: { kind: 'dust', colors: ['#f3d98f', '#fff6dc', '#d9b25c'] }, music: 'olmos', izoh: 'Quticha ochilib, uzuk chaqnaydi' },
    sham: { name: "Shamlar yo'li", tur: 'taklif', demo: ['Zilola', "Ulug'bek"], font: 'Great Vibes', ac: '#d98a4a', to: '#231a3a', yo: '#3d2a55', fon: '#fff8f0', fx: { kind: 'petal', colors: ['#c22f45', '#e2566a', '#8f1f35'] }, music: 'visol', izoh: 'Beshta sham birin-ketin yonadi' },
    lola: { name: 'Lola bahori', tur: 'tabrik', demo: ['Onajon', 'Farzandlaringiz'], font: 'Marck Script', ac: '#dc5277', to: '#7b2b4a', yo: '#5b2f42', fon: '#fffafc', fx: { kind: 'petal', colors: ['#ffc2d3', '#ffffff', '#f79ab4'] }, music: 'bahor', izoh: "Har bosganda lolalar ochiladi" },
    tort: { name: 'Tort va shamlar', tur: 'tabrik', demo: ['Sevara opa', 'Singlingiz Lola'], font: 'Pacifico', ac: '#e2628a', to: '#4c2338', yo: '#5d2b45', fon: '#fffaf5', fx: { kind: 'dot', colors: ['#ffd76a', '#ff9fbd', '#9fd8f2'] }, music: 'bayram', izoh: 'Tilak tilab, shamlar o\'chiriladi' },
    yomgir: { name: "Yomg'irdan keyin", tur: 'kechir', demo: ['Laylo', 'Doniyor'], font: 'Bad Script', ac: '#3f8fc0', to: '#25465c', yo: '#2c4b60', fon: '#fbfdff', fx: { kind: 'petal', colors: ['#ffffff', '#fff1b8', '#d8efff'] }, music: 'nay', izoh: "Oyna artilsa, kamalak ko'rinadi" },
  };
  // «Lola bahori» da 8-mart matni birinchi turadi
  const API = {
    TURLAR, CARDS,
    has: (id) => typeof id === 'string' && Object.hasOwn(CARDS, id),
    tur: (id) => TURLAR[CARDS[id].tur],
    matnlar: (id) => (id === 'lola' ? [1, 2, 0] : [0, 1, 2]).map((i) => TURLAR[CARDS[id].tur].matn[i]),
  };
  if (typeof module !== 'undefined') module.exports = API;
  else root.Cards = API;
})(this);
