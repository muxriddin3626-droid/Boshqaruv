// «Sevgi va tabriklar»: bir kishiga yuboriladigan ismli sahifalar. Brauzer ham, server ham shu fayldan oladi.
// och: ochilish o'yini (tabrik.js); tur: javob turi va tayyor matnlar shundan; font: ism shrifti;
// ac/to/yo/fon: tugma, to'q, yozuv va qog'oz ranglari; fx: fon animatsiyasi (fx.js); music: tunes.js dagi kuy;
// matn: shu dizaynning o'z matni, ro'yxatda birinchi turadi.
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
    // Zarrali maktublar (tabrik-zarra.js)
    tilsoz: { name: "Ming tilda sevgi", tur: 'izhor', demo: ["Farida", "Jasur"], font: 'Marck Script', ac: '#f0b04e', to: '#1c1230', yo: '#3a2a52', fon: '#fffaf0', fx: { kind: 'dust', colors: ['#ffd98a', '#fff1cf', '#f7c266'] }, music: 'ishq', izoh: "Turli tildagi sevgi so'zlari yurak, keyin ism bo'ladi", matn: "Dunyoda minglab til bor.\nLekin sening isming menga hammasidan yoqimli eshitiladi.\nQaysi tilda aytsam ham, ma'nosi bitta: sen." },
    yulduzism: { name: "Yulduzlardan ism", tur: 'izhor', demo: ["Munira", "Aziz"], font: 'Marck Script', ac: '#8fb0ff', to: '#0e1738', yo: '#26325e', fon: '#fbfcff', fx: { kind: 'star', colors: ['#ffffff', '#b9ceff', '#ffe9b0'] }, music: 'oydin', izoh: "Galaktika aylanib, ismingizga aylanadi", matn: "Kechasi osmonga qarasam, eng yorug' yulduzni qidiraman.\nKeyin eslayman:\nu osmonda emas, yonimda." },
    gulboron: { name: "Atirgul bo'roni", tur: 'izhor', demo: ["Shirin", "Farhod"], font: 'Great Vibes', ac: '#e2395c', to: '#4a0c1c', yo: '#5e2331', fon: '#fffafa', fx: { kind: 'petal', colors: ['#e63a5c', '#ff9fb2', '#d3123f'] }, music: 'visol', izoh: "Gulbarglar uyurmasi atirgul bo'lib yig'iladi", matn: "Senga bitta gul olmoqchi edim.\nKeyin o'yladim: bittasi kam.\nShuning uchun butun bo'ronni yubordim." },
    olovyurak: { name: "Yurak olovi", tur: 'izhor', demo: ["Zarina", "Timur"], font: 'Marck Script', ac: '#f07a2a', to: '#35110a', yo: '#5a2a1a', fon: '#fff9f2', fx: { kind: 'dust', colors: ['#ffb04a', '#ff7a2c', '#ffe0a0'] }, music: 'vals', izoh: "Uchqunlar ko'tarilib, olovli yurak bo'ladi", matn: "Hammasi bitta qarashdan boshlandi.\nEndi bu olovni o'chirib bo'lmaydi.\nO'chirgim ham kelmaydi." },
    kodyomgir: { name: "Kod yomg'iri", tur: 'izhor', demo: ["Sitora", "Kamron"], font: 'Comfortaa', ac: '#ff4f9a', to: '#1c0820', yo: '#4a2350', fon: '#fffafd', fx: { kind: 'dot', colors: ['#ff8fc0', '#ff4f9a', '#ffffff'] }, music: 'zarb', izoh: "Ismingiz harflari yomg'irdek yog'adi", matn: "Hayotimda ko'p xatoni tuzatdim.\nLekin seni sevish xato emas.\nBu mening eng to'g'ri qarorim." },
    puls: { name: "Yurak urishi", tur: 'izhor', demo: ["Nargiza", "Bekzod"], font: 'Pacifico', ac: '#f0527e', to: '#3a0b1f', yo: '#5c2438', fon: '#fffafb', fx: { kind: 'dust', colors: ['#ff9fb8', '#ffffff', '#ff5f8f'] }, music: 'tun', izoh: "Yurak urishi tezlashib, yurakka aylanadi", matn: "Shifokor yuragim sog'lom dedi.\nLekin seni ko'rganda nega bunchalik tez urishini tushuntira olmadi.\nMen esa bilaman." },
    mozaika: { name: "Mozaika surat", tur: 'izhor', demo: ["Ruxshona", "Amir"], font: 'Pacifico', ac: '#e79a52', to: '#12343a', yo: '#2a4a50', fon: '#fffcf6', fx: { kind: 'dust', colors: ['#ffd9a0', '#ffffff', '#7cc6c0'] }, music: 'umr', izoh: "Bo'laklar yig'ilib, siz qo'ygan suratga aylanadi", matn: "Kunlar mayda bo'laklarga o'xshaydi.\nSen kelgach, ular bir suratga aylandi.\nEng chiroylisiga." },
    nurdengiz: { name: "Nurli dengiz", tur: 'uchrashuv', demo: ["Sevara", "Ozod"], font: 'Bad Script', ac: '#3fb4e6', to: '#0a2440', yo: '#1f4260', fon: '#f8fdff', fx: { kind: 'bubble', colors: ['#8fe6ff', '#ffffff', '#4fc8ff'] }, music: 'tolqin', izoh: "To'lqinlar yonib, ism yozadi", matn: "Bugun dengizga sening ismingni aytdim.\nU javob berdi: «nega haliyam o'zing aytmading?»\nShuning uchun so'rayapman." },
    oltinuzuk: { name: "Oltin zarralar", tur: 'taklif', demo: ["Lobar", "Sarvar"], font: 'Great Vibes', ac: '#d9ae4c', to: '#0b3226', yo: '#1c4a3a', fon: '#fdfbf0', fx: { kind: 'dust', colors: ['#ffe9a8', '#ffcf5c', '#ffffff'] }, music: 'olmos', izoh: "Oltin chang uzukka, keyin ismga aylanadi", matn: "Bu so'zlarni ko'p mashq qildim.\nLekin senga qarasam, hammasini unutaman.\nFaqat bittasi qoladi: yonimda bo'l." },
    cheksiz: { name: "Cheksizlik", tur: 'taklif', demo: ["Kamila", "Diyor"], font: 'Great Vibes', ac: '#a67be8', to: '#1d1140', yo: '#3c2a66', fon: '#fcfaff', fx: { kind: 'star', colors: ['#cda4ff', '#ffffff', '#ff9ad6'] }, music: 'arfa', izoh: "Cheksizlik belgisi yurakka aylanadi", matn: "Hamma narsaning oxiri bor deyishadi.\nMen bunga ishonmayman.\nChunki seni uchratdim." },
    sayyora: { name: "Bayram sayyorasi", tur: 'tabrik', demo: ["Hurmatli ustoz", "Shogirdlaringiz"], font: 'Pacifico', ac: '#f0b03a', to: '#14234c', yo: '#2a3c68', fon: '#fffef8', fx: { kind: 'dot', colors: ['#ff8fb3', '#ffd23f', '#7fd0ff'] }, music: 'bayram', izoh: "Sayyora aylanib, tort va ism chiqadi", matn: "Bugun butun sayyora siz uchun aylanyapti.\nYo'lingiz yorug', kuningiz quvonchli bo'lsin.\nTabriklaymiz!" },
    qoryurak: { name: "Erigan muz", tur: 'kechir', demo: ["Nigina", "Laziz"], font: 'Bad Script', ac: '#5fa8e0', to: '#122a48', yo: '#2a4666', fon: '#fafdff', fx: { kind: 'snow', colors: ['#ffffff', '#dcecff', '#a8d4ff'] }, music: 'qish', izoh: "Singan yurak qor zarralaridan qayta butun bo'ladi", matn: "Oramizga sovuq tushdi, buning sababchisi menman.\nLekin muz ham eriydi.\nBirinchi iliq so'zni men aytay: kechir." },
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
    chiroq: { name: "Yorug' qo'ng'izlar", tur: 'izhor', demo: ['Mohira', 'Sanjar'], font: 'Marck Script', ac: '#f2c14e', to: '#14263a', yo: '#23394f', fon: '#fffaf0', fx: { kind: 'star', colors: ['#ffe9a8', '#fff6d0', '#cfe6a8'] }, music: 'tun', izoh: "Qo'ng'izlar idishga yig'ilib, chiroq bo'ladi", matn: "Qorong'i kunlarim ham bo'lgan.\nSen kelding va hammasi yorishib ketdi.\nMening eng yorug' odamim sensan." },
    kitob: { name: 'Bizning kitob', tur: 'izhor', demo: ['Gulnoza', 'Farrux'], font: 'Marck Script', ac: '#c99a45', to: '#5c1426', yo: '#5b2632', fon: '#fffaf0', fx: { kind: 'dust', colors: ['#ffe2a6', '#fff3d6', '#e9b96a'] }, music: 'baxmal', izoh: 'Kitob ochilib, ichidan yurak chiqadi', matn: "Hikoyamizning birinchi betini eslaysanmi?\nO'shandan beri har bir betda sen borsan.\nDavomini birga yozamiz." },
    moychechak: { name: 'Sevadi, sevmaydi', tur: 'izhor', demo: ['Robiya', 'Islom'], font: 'Pacifico', ac: '#f0a81e', to: '#2f5a2b', yo: '#3b5634', fon: '#fffef6', fx: { kind: 'petal', colors: ['#ffffff', '#fff6d2', '#eef6ff'] }, music: 'bal', izoh: "Barglar uzilib, oxirida \"Sevadi!\" chiqadi", matn: "Moychechakdan so'rab o'tirma, o'zim aytaman:\nsevaman.\nBugun ham, ertaga ham, har kuni." },
    qulf: { name: 'Yurak qulfi', tur: 'izhor', demo: ['Iroda', 'Jahongir'], font: 'Great Vibes', ac: '#cf9a35', to: '#5a2438', yo: '#5a3040', fon: '#fffaf3', fx: { kind: 'petal', colors: ['#f5a9bd', '#ffd6df', '#e2718f'] }, music: 'kalit', izoh: 'Kalit buralib, yurak qulfi ochiladi', matn: "Yuragimning kaliti bitta edi.\nUni hech kimga bermagandim.\nEndi u senda. Ehtiyot qil." },
    kapalak: { name: 'Ming kapalak', tur: 'izhor', demo: ['Asal', 'Shoxrux'], font: 'Great Vibes', ac: '#8f6bd0', to: '#3b2466', yo: '#49366e', fon: '#fdfaff', fx: { kind: 'petal', colors: ['#c9b2f2', '#e9dcff', '#f3c5dc'] }, music: 'arfa', izoh: "Yurak bo'lib qo'ngan kapalaklar uchadi", matn: "Seni har ko'rganimda ichimda kapalaklar uchadi.\nBugun ularni senga yubordim.\nTushungandirsan… seni sevaman." },
    kino: { name: 'Kino kechasi', tur: 'uchrashuv', demo: ['Kamola', 'Bekzod'], font: 'Pacifico', ac: '#e0a63c', to: '#5b1420', yo: '#5a2530', fon: '#fff9ee', fx: { kind: 'dust', colors: ['#ffd98a', '#fff1cf', '#f0a860'] }, music: 'zarb', izoh: 'Chipta yirtilib, popkorn sochiladi', matn: "Ikkita chipta oldim, joylar eng zo'ri.\nFilm qanaqaligi muhim emas.\nYonimda sen o'tirsang bo'ldi." },
    qayiq: { name: 'Oy ostida qayiq', tur: 'uchrashuv', demo: ['Oydin', 'Humoyun'], font: 'Marck Script', ac: '#d9b96a', to: '#12243f', yo: '#263a58', fon: '#fbfaf4', fx: { kind: 'star', colors: ['#fff3c9', '#ffffff', '#bcd0ff'] }, music: 'kecha', izoh: "Qayiq oy yo'lagiga suzib boradi", matn: "Bir kecha telefonlarni o'chirib qo'yaylik.\nFaqat oy, suv va ikkimiz.\nBorasanmi?" },
    xarita: { name: 'Yurak xaritasi', tur: 'uchrashuv', demo: ['Diyora', 'Azizbek'], font: 'Comfortaa', ac: '#e23b56', to: '#263d57', yo: '#33485e', fon: '#fffcf4', fx: { kind: 'dust', colors: ['#ffe2a6', '#ffffff', '#ffb9c4'] }, music: 'dutor', izoh: "Sendan mengacha yo'l chiziladi", matn: "Shaharda minglab yo'l bor.\nMenga faqat sen tomonga olib boradigani kerak.\nQayerda uchrashamiz?" },
    muzqaymoq: { name: 'Uch qavat muzqaymoq', tur: 'uchrashuv', demo: ['Nozima', 'Otabek'], font: 'Pacifico', ac: '#ee7d9c', to: '#2d6b78', yo: '#3c5c66', fon: '#fffdfb', fx: { kind: 'dot', colors: ['#ffb3c7', '#bfe8cf', '#ffe3a3'] }, music: 'jungli', izoh: "Muzqaymoq qavatma-qavat yig'iladi", matn: "Muzqaymoq erib ketmasidan aytib qolay:\nsen bilan sayr qilgim kelyapti.\nTa'mini o'zing tanlaysan!" },
    eshik: { name: 'Baxt eshigi', tur: 'taklif', demo: ['Madinabonu', 'Abdulloh'], font: 'Great Vibes', ac: '#c9a04c', to: '#5b4524', yo: '#5a4a30', fon: '#fffdf6', fx: { kind: 'petal', colors: ['#ffffff', '#ffe3ea', '#f6d7a0'] }, music: 'umr', izoh: 'Saroy eshigi gulzorga ochiladi', matn: "Bu eshik ortida bizning uyimiz, bizning kunlarimiz bor.\nMen uni yolg'iz ochgim kelmaydi.\nBirga kiramizmi?" },
    salyut: { name: 'Osmondagi yurak', tur: 'taklif', demo: ['Sabina', 'Doston'], font: 'Marck Script', ac: '#ff7d9c', to: '#141a3c', yo: '#2b2f58', fon: '#fffafc', fx: { kind: 'star', colors: ['#ffe9a8', '#ffc0d0', '#bcd0ff'] }, music: 'parvoz', izoh: "Mushaklar otilib, oxirgisi yurak bo'ladi", matn: "Buni butun shahar ko'rsin dedim.\nChunki bunday savol umrda bir marta beriladi.\nTayyormisan?" },
    oqqush: { name: 'Ikki oqqush', tur: 'taklif', demo: ['Maftuna', 'Javohir'], font: 'Great Vibes', ac: '#d98aa0', to: '#54394f', yo: '#5b4256', fon: '#fffafb', fx: { kind: 'petal', colors: ['#ffd6df', '#ffffff', '#f3b9c8'] }, music: 'oqqush', izoh: "Ikki oqqush yurak bo'lib uchrashadi", matn: "Oqqushlar juftini bir marta tanlaydi va bir umr birga bo'ladi.\nMen ham tanlab bo'ldim.\nU sensan." },
    sovga: { name: "Sovg'a qutisi", tur: 'tabrik', demo: ['Shahzoda', 'Dugonalaring'], font: 'Pacifico', ac: '#ec6c96', to: '#7a2248', yo: '#663049', fon: '#fffafc', fx: { kind: 'dot', colors: ['#ffb3cc', '#ffe08a', '#c5e4ff'] }, music: 'quticha', izoh: "Quti qopqog'i uchib, sharlar chiqadi", matn: "Tug'ilgan kuningiz muborak!\nBu qutiga eng yaxshi tilaklarimizni joyladik.\nHammasi birin-ketin amalga oshsin." },
    pufak: { name: 'Tilakli sharlar', tur: 'tabrik', demo: ['Akmal aka', 'Jamoangiz'], font: 'Comfortaa', ac: '#f08a3c', to: '#1f5a8a', yo: '#2d4f6b', fon: '#fffefb', fx: { kind: 'dot', colors: ['#ffffff', '#ffd76a', '#ff9fbd'] }, music: 'multfilm', izoh: 'Har shar yorilganda bitta tilak chiqadi', matn: "Bugun sizning kuningiz!\nHar bir sharda bitta tilak bor edi.\nEndi ularning hammasi sizniki." },
    qorshar: { name: 'Qor shari', tur: 'tabrik', demo: ["Aziz do'stim", 'Rustam'], font: 'Marck Script', ac: '#e2b25a', to: '#1d3454', yo: '#2c425f', fon: '#fbfdff', fx: { kind: 'snow', colors: ['#ffffff', '#e8f2ff', '#d3e6ff'] }, music: 'qish', izoh: "Shar silkinib, qor yog'a boshlaydi", matn: "Yangi yil muborak!\nUyingiz iliq, dasturxoningiz to'kin bo'lsin.\nBu yil eng ezgu niyatlaringiz ushalsin." },
    choy: { name: 'Bir piyola choy', tur: 'tabrik', demo: ['Dadajon', 'Farzandlaringiz'], font: 'Marck Script', ac: '#c98f2e', to: '#1f3f73', yo: '#2c4468', fon: '#fffcf4', fx: { kind: 'petal', colors: ['#cfe3a0', '#f4e3a1', '#ffffff'] }, music: 'alla', izoh: 'Choynakdan piyolaga choy quyiladi', matn: "Dadajon, bir piyola choy ustida aytadigan gapim bor:\nsiz borsiz, shuning uchun biz bexavotirmiz.\nUmringiz uzoq bo'lsin." },
    quyosh: { name: 'Kungaboqar tongi', tur: 'tabrik', demo: ['Ustozim', 'Shogirdlaringiz'], font: 'Marck Script', ac: '#e59a1c', to: '#6b3d10', yo: '#5e4220', fon: '#fffcf1', fx: { kind: 'petal', colors: ['#ffd45c', '#ffe9a0', '#ffb53c'] }, music: 'samarqand', izoh: "Quyosh ko'tarilib, kungaboqarlar ochiladi", matn: "Kungaboqar quyoshga qaraganidek, biz ham sizga qaraymiz.\nBergan bilimingiz va mehringiz uchun rahmat.\nDoimo sog' bo'ling." },
    ayiq: { name: 'Uzrchi ayiqcha', tur: 'kechir', demo: ['Zarina', 'Sherzod'], font: 'Comfortaa', ac: '#d8694f', to: '#5a3a2c', yo: '#5f4435', fon: '#fffaf3', fx: { kind: 'petal', colors: ['#f3a5a5', '#ffd3c4', '#ffffff'] }, music: 'ertak', izoh: "Ayiqcha uzr so'rab, yuragini beradi", matn: "O'zim aytishga uyaldim, shuning uchun ayiqchani yubordim.\nU ham men kabi xafa.\nYarashsak, ikkovimiz ham quvonamiz." },
    yara: { name: 'Tikilgan yurak', tur: 'kechir', demo: ['Munisa', 'Nodir'], font: 'Bad Script', ac: '#dd4a63', to: '#6a2036', yo: '#60303f', fon: '#fffafa', fx: { kind: 'petal', colors: ['#f3b2bd', '#ffdfe3', '#e88b9c'] }, music: 'nafis', izoh: 'Singan yurak birga tikiladi', matn: "Ko'nglingni sindirib qo'ydim.\nGap bilan tuzalmasligini bilaman.\nLekin har kuni bittadan chok solishga tayyorman." },
    samolyot: { name: "Qog'oz samolyot", tur: 'kechir', demo: ['Feruza', "Ulug'bek"], font: 'Bad Script', ac: '#e88aa8', to: '#3c4a78', yo: '#455178', fon: '#fdfdff', fx: { kind: 'bird', colors: ['#ffffff', '#f6dff0'] }, music: 'qogoz', izoh: "Samolyotcha aylanib uchib, xat bo'lib ochiladi", matn: "Qo'ng'irog'imga javob bermading, shuning uchun samolyotcha uchirdim.\nIchida bitta so'z bor:\nkechir." },
  };
  // «Lola bahori» da 8-mart matni birinchi turadi
  const API = {
    TURLAR, CARDS,
    has: (id) => typeof id === 'string' && Object.hasOwn(CARDS, id),
    tur: (id) => TURLAR[CARDS[id].tur],
    matnlar: (id) => [CARDS[id].matn, ...(id === 'lola' ? [1, 2, 0] : [0, 1, 2]).map((i) => TURLAR[CARDS[id].tur].matn[i])].filter(Boolean),
  };
  if (typeof module !== 'undefined') module.exports = API;
  else root.Cards = API;
})(this);
