// «Sevgi va tabriklar»: bir kishiga yuboriladigan ismli sahifalar. Brauzer ham, server ham shu fayldan oladi.
// och: ochilish o'yini (tabrik.js); tur: javob turi va tayyor matnlar shundan; font: ism shrifti;
// ac/to/yo/fon: tugma, to'q, yozuv va qog'oz ranglari; fx: fon animatsiyasi (fx.js); music: tunes.js dagi kuy;
// matn: shu dizaynning o'z matni, ro'yxatda birinchi turadi.
(function (root) {
  const TURLAR = {
    oyin: {
      name: "Sevishganlar o'yini 🎮", bosh: "Senga o'yin bor", savol: "Yana o'ynaymizmi?", javob: ["Ha, yana! 😍", 'Keyingi safar yutaman 😄', "Yuzma-yuz o'ynaylik ❤️"],
      matn: [
        "O'yin bahona edi.\nAslida bir necha daqiqa faqat meni o'ylashingni xohlagandim.\nSeni yaxshi ko'raman.",
        "Sen bilan zerikarli narsa ham o'yinga aylanadi.\nShunday quvnoq bo'lib qolaver.\nYoningda bo'lish mening omadim.",
        "Yutding!\nSovrini: mening butun e'tiborim, quchog'im va vaqtim.\nXohlagan payting olib ketasan.",
      ],
    },
    // Ikki telefonda o'ynaladigan o'yinlar: xat yo'q, tagida bir-biriga yoziladi. matn: yuborganning birinchi xabari
    taxta: {
      name: "Ikki kishilik o'yinlar 💞", bosh: "Senga o'yin bor", savol: '', javob: [],
      matn: [
        "Qani, kim kuchli ekan? Yutqazgan quchoqlaydi 🤗",
        "Sog'indim. Yur, bir partiya o'ynaymiz ❤️",
        "Birinchi sen yur. Lekin yon bermayman 😄",
      ],
    },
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
    // O'yinlar (tabrik-oyin.js)
    bilasan: { name: "Meni bilasanmi?", tur: 'oyin', demo: ['Madina', 'Sardor'], font: 'Marck Script', ac: '#e0588f', to: '#6b1d4e', yo: '#4e2a44', fon: '#fffafc', fx: { kind: 'petal', colors: ['#ffb3cd', '#ffffff', '#ff8fb5'] }, music: 'savol', izoh: "O'zingiz haqingizda savol yozasiz, u javob topadi, natijasi sizga keladi", matn: "Savollar tugadi, lekin meni bilib olishing endi boshlandi.\nHar bir javobingni ko'rib kuldim.\nSeni sevaman." },
    yurakov: { name: "Yuraklarni tut", tur: 'oyin', demo: ['Laylo', 'Jasur'], font: 'Marck Script', ac: '#f0709a', to: '#7a2455', yo: '#57314a', fon: '#fffafb', fx: { kind: 'petal', colors: ['#ffd3e2', '#ffffff'] }, music: 'tutqich', izoh: "Osmondan yurak yog'adi, savatga tutadi. 30 soniya", matn: "Bu yuraklarning hammasi senga yog'di.\nEng kattasini esa osmondan kutma:\nu allaqachon senda." },
    juftini: { name: "Juftini top", tur: 'oyin', demo: ['Nigora', 'Bobur'], font: 'Marck Script', ac: '#c99a45', to: '#0c3b2d', yo: '#2f4a40', fon: '#fffdf6', fx: { kind: 'dust', colors: ['#ffe9a8', '#ffffff'] }, music: 'juftlik', izoh: "Xotira o'yini. Surat qo'shsangiz, bitta juft siz bo'lasiz", matn: "Har kartaning bitta jufti bor ekan.\nMen o'zimnikini topib bo'lganman.\nQidirishni to'xtatdim." },
    sirli: { name: "Sirli surat", tur: 'oyin', demo: ['Zilola', 'Umid'], font: 'Marck Script', ac: '#e0a457', to: '#4a2813', yo: '#54392a', fon: '#fffbf4', fx: { kind: 'dust', colors: ['#ffd99a', '#fff1d6'] }, music: 'sirli', izoh: "Suratingiz 9 bo'lakka bo'linadi, u yig'ib chiqadi", matn: "Bo'laklar joyiga tushdi, surat chiqdi.\nSen kelganingda mening hayotim ham shunday bo'lgan." },
    gildirak: { name: "Sevgi g'ildiragi", tur: 'oyin', demo: ['Kamola', 'Aziz'], font: 'Marck Script', ac: '#e6b24c', to: '#3b1458', yo: '#4b2f5e', fon: '#fffbf5', fx: { kind: 'star', colors: ['#ffe9a8', '#ffffff', '#ffb8d8'] }, music: 'aylanma', izoh: "Sovg'alarni o'zingiz yozasiz, unga bittasi chiqadi", matn: "Nima chiqsa ham, va'damda turaman.\nAslida eng katta yutuq meniki:\nsen borsan." },
    ikkimiz: { name: "Ikkimizga savollar", tur: 'oyin', demo: ['Sevara', 'Otabek'], font: 'Marck Script', ac: '#f2a65a', to: '#1f2a5c', yo: '#37406b', fon: '#fffcf7', fx: { kind: 'dust', colors: ['#ffd99a', '#ffffff'] }, music: 'suhbat', izoh: "Bitta telefonda ikkovingiz: savol yoki topshiriq, 40 ta", matn: "Savollar tugasa ham, sen bilan suhbatim tugamaydi.\nYonimda bo'lganing uchun rahmat." },
    // Ikki kishilik o'yinlar: taxta.js, tabrik-taxta.js va topish.js, tabrik-topish.js.
    shashka: { name: "Shashka", tur: 'taxta', demo: ['Dilnoza', 'Sherzod'], font: 'Marck Script', ac: '#e0894a', to: '#5a1a1f', yo: '#55342c', fon: '#fffaf3', fx: { kind: 'petal', colors: ['#c8203f', '#8f1230', '#ffb0bd'] }, music: 'shashka', izoh: "Har biringiz o'z telefonida o'ynaysiz, pastida yozishasiz" },
    shaxmat: { name: "Shaxmat", tur: 'taxta', demo: ['Malika', 'Javohir'], font: 'Marck Script', ac: '#c9a75f', to: '#1c2148', yo: '#3a3f63', fon: '#fbfaff', fx: { kind: 'dust', colors: ['#ffe3a3', '#ffffff'] }, music: 'shaxmat', izoh: "Uzoqdan birga o'ynaysiz, taxta tagida yozishasiz" },
    yurak4: { name: "4 ta yurak", tur: 'taxta', demo: ['Nigora', 'Bekzod'], font: 'Marck Script', ac: '#e27fb0', to: '#4a2268', yo: '#4b3a5c', fon: '#fffafd', fx: { kind: 'dust', colors: ['#ffd9ec', '#ffffff'] }, music: 'yurak4', izoh: "Navbat bilan yurak tashlaysiz, kim 4 tasini birinchi tizadi?" },
    soz: { name: "So'z topish", tur: 'taxta', demo: ['Sevara', 'Jasur'], font: 'Marck Script', ac: '#7fb08a', to: '#1f4a38', yo: '#35493f', fon: '#fcfffb', fx: { kind: 'petal', colors: ['#ffffff', '#f6f3e6'] }, music: 'harf', izoh: "Biringiz so'z yashirasiz, ikkinchingiz harflab topasiz" },
    rasm: { name: "Rasm chizib topish", tur: 'taxta', demo: ['Zarina', 'Aziz'], font: 'Marck Script', ac: '#f08a5d', to: '#6a2c5c', yo: '#573a4f', fon: '#fffdf8', fx: { kind: 'dust', colors: ['#ffb58a', '#8ad0ff', '#ffe08a'] }, music: 'boyoq', izoh: "Biringiz chizasiz, ikkinchingiz nima ekanini topasiz" },
    // Jonli kinosahnalar (tabrik-jilva.js)
    atirgul3d: { name: "Jonli atirgul", tur: 'izhor', demo: ["Gulruh", "Sardor"], font: 'Great Vibes', ac: '#e63a55', to: '#2c0610', yo: '#5a1f2c', fon: '#fffafa', fx: { kind: 'dust', colors: ['#ffb9a0', '#ff8f9f', '#ffe3c9'] }, music: 'mingtil-asl', izoh: "Haqiqiydek 3D guncha ochiladi, barmoq bilan aylantirsa bo'ladi", matn: "Oddiy gul bir haftada so'liydi.\nShuning uchun senga so'lmaydiganini topdim.\nMehrim ham xuddi shunday." },
    galaktika: { name: "Suratlar galaktikasi", tur: 'izhor', demo: ["Mohinur", "Asad"], font: 'Marck Script', ac: '#ff7ab8', to: '#120a2c', yo: '#3a2458', fon: '#fdfaff', fx: { kind: 'star', colors: ['#ffd3e6', '#ffffff', '#cfe0ff'] }, music: 'mingtil-asl', izoh: "Suratingiz va ism yulduzlar orasida aylanadi, oxirida yurak bo'ladi", matn: "Olam juda katta deyishadi.\nMeniki esa kichkina: unda bitta sen borsan.\nVa menga shu yetadi." },
    nurgul: { name: "Nurli bog'", tur: 'izhor', demo: ["Lola", "Umid"], font: 'Marck Script', ac: '#8fe0ff', to: '#071f2c', yo: '#1f4652', fon: '#f8fffe', fx: { kind: 'dust', colors: ['#c9fff0', '#ffe9a8', '#ffc0e4'] }, music: 'mingtil-asl', izoh: "Qorong'i bog'da nurli gullar birin-ketin ochiladi", matn: "Sen kelmasingdan oldin bu yer qorong'i edi.\nBitta tabassuming yetdi.\nEndi har kuni gul ochadi." },
    sakurakol: { name: "Sakura ko'li", tur: 'izhor', demo: ["Yulduz", "Anvar"], font: 'Marck Script', ac: '#f58ab0', to: '#2a1838', yo: '#553a5e', fon: '#fffafc', fx: { kind: 'petal', colors: ['#ffd9e6', '#ffffff', '#f7b6cb'] }, music: 'mingtil-asl', izoh: "Oy, sakura va jonli suv: tegsa to'lqin yuradi, ism suvda aks etadi", matn: "Ko'lga qarasam oyni ko'raman.\nOyga qarasam seni.\nBaribir hamma yo'l senga olib keladi." },
    neonyurak: { name: "Neon yurak", tur: 'izhor', demo: ["Madina", "Shaxzod"], font: 'Pacifico', ac: '#ff3f8f', to: '#14061f', yo: '#48204e', fon: '#fffafd', fx: { kind: 'dot', colors: ['#ff8fc0', '#8fb8ff', '#ffffff'] }, music: 'mingtil-asl', izoh: "Neon yuraklar yo'lagi, yomg'ir va yonib chiqadigan ism", matn: "Shahar chiroqlari o'chganda ham,\nbittasi yonib turadi.\nU sen uchun." },
    vinil: { name: "Bizning qo'shiq", tur: 'izhor', demo: ["Nilufar", "Jamshid"], font: 'Marck Script', ac: '#ff9f8a', to: '#2c120d', yo: '#5c3528', fon: '#fff9f3', fx: { kind: 'petal', colors: ['#e2566a', '#ff9fb2', '#c22f45'] }, music: 'mingtil-asl', izoh: "Nina qo'yiladi, plastinka aylanib qo'shiq boshlanadi", matn: "Ba'zi qo'shiqlarni bir marta eshitasan-u, umr bo'yi eslaysan.\nBa'zi odamlar ham shunday.\nSen mening eng sevimli qo'shig'imsan." },
    ipak: { name: "Ipak va oltin", tur: 'taklif', demo: ["Durdona", "Jahongir"], font: 'Great Vibes', ac: '#e2b04a', to: '#4a0712', yo: '#5c2028', fon: '#fffaf2', fx: { kind: 'dust', colors: ['#ffe2a0', '#f5c25a', '#ffffff'] }, music: 'mingtil-asl', izoh: "Qizil ipakka oltin ip bilan yurak va ism tikiladi", matn: "Onamlar sandiqdagi eng chiroyli ipakni saqlab qo'ygan edi.\n«Kerakli kuni keladi» derdi.\nMenimcha, o'sha kun keldi." },
    billuryurak: { name: "Billur yurak", tur: 'taklif', demo: ["Sabrina", "Akbar"], font: 'Great Vibes', ac: '#ff7f9f', to: '#1d0a1c', yo: '#54283f', fon: '#fffafc', fx: { kind: 'star', colors: ['#ffd0dc', '#ffffff', '#ffe3b8'] }, music: 'mingtil-asl', izoh: "Billur yurak aylanib, ichidan nur chiqadi", matn: "Yuragim shaffof: ichida nima borligi ko'rinib turadi.\nU yerda faqat sen borsan.\nUni senga bir umrga bermoqchiman." },
    fonar: { name: "Ming fonar", tur: 'uchrashuv', demo: ["Shabnam", "Elyor"], font: 'Marck Script', ac: '#ffb04a', to: '#0e1a38', yo: '#33405f', fon: '#fffbf3', fx: { kind: 'dust', colors: ['#ffd59a', '#ffb45c', '#fff1d6'] }, music: 'mingtil-asl', izoh: "Ko'l ustida yuzlab fonar uchadi, suvda aks etadi", matn: "Bitta fonarga bitta tilak yozdim.\nU tilakning ismi senikiga o'xshaydi.\nKel, qolganini birga uchiramiz." },
    guldasta: { name: "Jonli guldasta", tur: 'tabrik', demo: ["Onajonim", "Qizingiz"], font: 'Marck Script', ac: '#e2708c', to: '#8a2f4a', yo: '#6b3442', fon: '#fffbf8', fx: { kind: 'petal', colors: ['#ffd3dc', '#ffffff', '#f7b9a8'] }, music: 'bahor', izoh: "Haqiqiy gullar birin-ketin ochilib, yurak bo'ladi", matn: "Bu guldastadagi har bir gulni o'zim tanladim.\nBittasi sog'liq uchun, bittasi baxt uchun.\nQolgani shunchaki tabassum qilishingiz uchun." },
    // Zarrali maktublar (tabrik-zarra.js)
    tilsoz: { name: "Ming tilda sevgi", tur: 'izhor', demo: ["Farida", "Jasur"], font: 'Marck Script', ac: '#f0b04e', to: '#1c1230', yo: '#3a2a52', fon: '#fffaf0', fx: { kind: 'dust', colors: ['#ffd98a', '#fff1cf', '#f7c266'] }, music: 'mingtil-asl', izoh: "Turli tildagi sevgi so'zlari yurak, keyin ism bo'ladi", matn: "Dunyoda minglab til bor.\nLekin sening isming menga hammasidan yoqimli eshitiladi.\nQaysi tilda aytsam ham, ma'nosi bitta: sen." },
    yulduzism: { name: "Yulduzlardan ism", tur: 'izhor', demo: ["Munira", "Aziz"], font: 'Marck Script', ac: '#8fb0ff', to: '#0e1738', yo: '#26325e', fon: '#fbfcff', fx: { kind: 'star', colors: ['#ffffff', '#b9ceff', '#ffe9b0'] }, music: 'mingtil-asl', izoh: "Galaktika aylanib, ismingizga aylanadi", matn: "Kechasi osmonga qarasam, eng yorug' yulduzni qidiraman.\nKeyin eslayman:\nu osmonda emas, yonimda." },
    gulboron: { name: "Atirgul bo'roni", tur: 'izhor', demo: ["Shirin", "Farhod"], font: 'Great Vibes', ac: '#e2395c', to: '#4a0c1c', yo: '#5e2331', fon: '#fffafa', fx: { kind: 'petal', colors: ['#e63a5c', '#ff9fb2', '#d3123f'] }, music: 'mingtil-asl', izoh: "Gulbarglar uyurmasi atirgul bo'lib yig'iladi", matn: "Senga bitta gul olmoqchi edim.\nKeyin o'yladim: bittasi kam.\nShuning uchun butun bo'ronni yubordim." },
    olovyurak: { name: "Yurak olovi", tur: 'izhor', demo: ["Zarina", "Timur"], font: 'Marck Script', ac: '#f07a2a', to: '#35110a', yo: '#5a2a1a', fon: '#fff9f2', fx: { kind: 'dust', colors: ['#ffb04a', '#ff7a2c', '#ffe0a0'] }, music: 'mingtil-asl', izoh: "Uchqunlar ko'tarilib, olovli yurak bo'ladi", matn: "Hammasi bitta qarashdan boshlandi.\nEndi bu olovni o'chirib bo'lmaydi.\nO'chirgim ham kelmaydi." },
    kodyomgir: { name: "Kod yomg'iri", tur: 'izhor', demo: ["Sitora", "Kamron"], font: 'Comfortaa', ac: '#ff4f9a', to: '#1c0820', yo: '#4a2350', fon: '#fffafd', fx: { kind: 'dot', colors: ['#ff8fc0', '#ff4f9a', '#ffffff'] }, music: 'mingtil-asl', izoh: "Ismingiz harflari yomg'irdek yog'adi", matn: "Hayotimda ko'p xatoni tuzatdim.\nLekin seni sevish xato emas.\nBu mening eng to'g'ri qarorim." },
    puls: { name: "Yurak urishi", tur: 'izhor', demo: ["Nargiza", "Bekzod"], font: 'Pacifico', ac: '#f0527e', to: '#3a0b1f', yo: '#5c2438', fon: '#fffafb', fx: { kind: 'dust', colors: ['#ff9fb8', '#ffffff', '#ff5f8f'] }, music: 'mingtil-asl', izoh: "Yurak urishi tezlashib, yurakka aylanadi", matn: "Shifokor yuragim sog'lom dedi.\nLekin seni ko'rganda nega bunchalik tez urishini tushuntira olmadi.\nMen esa bilaman." },
    mozaika: { name: "Mozaika surat", tur: 'izhor', demo: ["Ruxshona", "Amir"], font: 'Pacifico', ac: '#e79a52', to: '#12343a', yo: '#2a4a50', fon: '#fffcf6', fx: { kind: 'dust', colors: ['#ffd9a0', '#ffffff', '#7cc6c0'] }, music: 'mingtil-asl', izoh: "Bo'laklar yig'ilib, siz qo'ygan suratga aylanadi", matn: "Kunlar mayda bo'laklarga o'xshaydi.\nSen kelgach, ular bir suratga aylandi.\nEng chiroylisiga." },
    nurdengiz: { name: "Nurli dengiz", tur: 'uchrashuv', demo: ["Sevara", "Ozod"], font: 'Bad Script', ac: '#3fb4e6', to: '#0a2440', yo: '#1f4260', fon: '#f8fdff', fx: { kind: 'bubble', colors: ['#8fe6ff', '#ffffff', '#4fc8ff'] }, music: 'mingtil-asl', izoh: "To'lqinlar yonib, ism yozadi", matn: "Bugun dengizga sening ismingni aytdim.\nU javob berdi: «nega haliyam o'zing aytmading?»\nShuning uchun so'rayapman." },
    oltinuzuk: { name: "Oltin zarralar", tur: 'taklif', demo: ["Lobar", "Sarvar"], font: 'Great Vibes', ac: '#d9ae4c', to: '#0b3226', yo: '#1c4a3a', fon: '#fdfbf0', fx: { kind: 'dust', colors: ['#ffe9a8', '#ffcf5c', '#ffffff'] }, music: 'mingtil-asl', izoh: "Oltin chang uzukka, keyin ismga aylanadi", matn: "Bu so'zlarni ko'p mashq qildim.\nLekin senga qarasam, hammasini unutaman.\nFaqat bittasi qoladi: yonimda bo'l." },
    cheksiz: { name: "Cheksizlik", tur: 'taklif', demo: ["Kamila", "Diyor"], font: 'Great Vibes', ac: '#a67be8', to: '#1d1140', yo: '#3c2a66', fon: '#fcfaff', fx: { kind: 'star', colors: ['#cda4ff', '#ffffff', '#ff9ad6'] }, music: 'mingtil-asl', izoh: "Cheksizlik belgisi yurakka aylanadi", matn: "Hamma narsaning oxiri bor deyishadi.\nMen bunga ishonmayman.\nChunki seni uchratdim." },
    sayyora: { name: "Bayram sayyorasi", tur: 'tabrik', demo: ["Hurmatli ustoz", "Shogirdlaringiz"], font: 'Pacifico', ac: '#f0b03a', to: '#14234c', yo: '#2a3c68', fon: '#fffef8', fx: { kind: 'dot', colors: ['#ff8fb3', '#ffd23f', '#7fd0ff'] }, music: 'bayram', izoh: "Sayyora aylanib, tort va ism chiqadi", matn: "Bugun butun sayyora siz uchun aylanyapti.\nYo'lingiz yorug', kuningiz quvonchli bo'lsin.\nTabriklaymiz!" },
    qoryurak: { name: "Erigan muz", tur: 'kechir', demo: ["Nigina", "Laziz"], font: 'Bad Script', ac: '#5fa8e0', to: '#122a48', yo: '#2a4666', fon: '#fafdff', fx: { kind: 'snow', colors: ['#ffffff', '#dcecff', '#a8d4ff'] }, music: 'qish', izoh: "Singan yurak qor zarralaridan qayta butun bo'ladi" },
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
  // «Meni bilasanmi?» savollari (t: to'g'ri javob raqami) va g'ildirak sovg'alari: mijoz o'zinikiga almashtiradi
  const SAVOLLAR = [
    { s: "Men qaysi ichimlikni ko'proq yaxshi ko'raman?", v: ['Choy', 'Qahva', 'Sharbat'], t: 0 },
    { s: 'Sevimli faslim qaysi?', v: ['Bahor', 'Yoz', 'Kuz', 'Qish'], t: 0 },
    { s: "Xafa bo'lsam, meni nima xursand qiladi?", v: ["Sening qo'ng'irog'ing", 'Shirinlik', 'Uyqu'], t: 0 },
    { s: 'Dam olish kuni nimani tanlayman?', v: ['Sen bilan sayr', 'Uyda kino', "Do'stlarim"], t: 0 },
    { s: 'Birga qayerga borishni orzu qilaman?', v: ['Dengizga', "Tog'ga", 'Samarqandga'], t: 0 },
  ];
  const SOVGALAR = ['Kechki ovqat mendan', 'Uzoq quchoq', 'Kino va popkorn', 'Gul olib kelaman', 'Bir kun faqat senga', 'Istagan tilaging', 'Shirinlik mendan', 'Birga sayohat'];
  const API = {
    TURLAR, CARDS, SAVOLLAR, SOVGALAR,
    has: (id) => typeof id === 'string' && Object.hasOwn(CARDS, id),
    tur: (id) => TURLAR[CARDS[id].tur],
    matnlar: (id) => [CARDS[id].matn, ...(id === 'lola' ? [1, 2, 0] : [0, 1, 2]).map((i) => TURLAR[CARDS[id].tur].matn[i])].filter(Boolean),
  };
  if (typeof module !== 'undefined') module.exports = API;
  else root.Cards = API;
})(this);
