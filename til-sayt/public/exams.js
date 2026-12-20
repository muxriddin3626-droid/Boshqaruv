// Sinov imtihonlari: rasmiy imtihonlar (Goethe, ТРКИ, TOPIK, EPS-TOPIK, IELTS, CEFR, TYS, HSK) formatiga o'xshatilgan mashq.
// Bu fayl ham brauzerda, ham serverda ishlatiladi.
(function (root) {
  const SECTION_INFO = {
    grammar: { title: "Lug'at va grammatika", icon: '🔤', kind: 'choice' },
    reading: { title: "O'qish", icon: '📖', kind: 'choice' },
    listening: { title: 'Tinglash', icon: '🎧', kind: 'choice' },
    writing: { title: 'Yozish', icon: '✍️', kind: 'writing' },
    speaking: { title: 'Gapirish', icon: '🗣️', kind: 'speaking' },
    history: { title: 'Rossiya tarixi', icon: '📜', kind: 'choice' },
    law: { title: 'Qonunchilik asoslari', icon: '⚖️', kind: 'choice' },
  };

  const EXAMS = {
    de: [
      {
        id: 'goethe-a1',
        name: 'Goethe-Zertifikat A1 (Start Deutsch 1)',
        short: 'Goethe A1',
        level: 'A1',
        pass: 0.6,
        rule: 'total',
        about: "Nemis tilining boshlang'ich darajasi. Ko'pincha oila birlashuvi vizasi uchun so'raladi.",
        sections: [
          { id: 'listening', minutes: 8, format: "Hören: qisqa dialoglar, telefon xabarlari va e'lonlar (vokzal, do'kon). Har biriga 1-2 savol, 3 variantli (a/b/c) yoki richtig/falsch." },
          { id: 'reading', minutes: 10, format: "Lesen: qisqa xat yoki e-mail, e'lonlar, ko'rsatkichlar. richtig/falsch va a/b/c savollar." },
          { id: 'writing', minutes: 10, format: "Schreiben: qisqa xabar yoki xat (30-40 so'z) — 3 ta berilgan nuqtaga javob, masalan do'stga taklif yoki uzr." },
          { id: 'speaking', minutes: 6, format: "Sprechen: o'zini tanishtirish (ism, yosh, qayerdan, tillar, kasb, hobbi), kundalik mavzuda savol berish va javob berish, iltimos qilish." },
        ],
      },
      {
        id: 'goethe-b1',
        name: 'Goethe-Zertifikat B1',
        short: 'Goethe B1',
        level: 'B1',
        pass: 0.6,
        rule: 'total',
        about: "Mustaqil foydalanuvchi darajasi. Ish, o'qish va doimiy yashash uchun keng so'raladi.",
        sections: [
          { id: 'reading', minutes: 14, format: "Lesen: blog yozuvi, gazeta maqolasi, e'lonlar va qoidalar matni. richtig/falsch va a/b/c savollar." },
          { id: 'listening', minutes: 10, format: "Hören: radio e'lonlari, suhbatlar, munozara. Asosiy fikr va tafsilotlarni tushunish, a/b/c va ja/nein savollar." },
          { id: 'writing', minutes: 15, format: "Schreiben: do'stga e-mail (80 so'z atrofida) — voqea haqida yozish, fikr bildirish va taklif qilish; 3 ta nuqta." },
          { id: 'speaking', minutes: 8, format: "Sprechen: sherik bilan reja tuzish, mavzu bo'yicha qisqa taqdimot (fikr, tajriba, afzallik va kamchiliklar), savollarga javob." },
        ],
      },
    ],
    ru: [
      {
        id: 'patent',
        name: 'Patent imtihoni (rus tili, tarix, qonunchilik)',
        short: 'Patent',
        level: 'A1-A2',
        pass: 0.8,
        rule: 'total',
        // Haqiqiy imtihonda tinglash va gapirishdan alohida eng kam ball kerak (aniq qiymati rasmiy manbada).
        required: { listening: 0.5, speaking: 0.5 },
        about: "Rossiyada ishlash uchun patent olishda topshiriladigan imtihon: rus tili, Rossiya tarixi va qonunchilik asoslari. 2026 yildan faqat kompyuterda.",
        note: "O'tish chegarasi taxminiy (≈80% va tinglash/gapirishdan alohida minimum). Qoidalar, muddat va jarimalar o'zgarib turadi — imtihondan oldin rasmiy manbadan (МВД, Рособрнадзор, test markazi) tekshiring.",
        sections: [
          { id: 'reading', minutes: 8, format: "Чтение: kundalik hayotdagi qisqa matnlar — e'lon, yozuv, jadval (dorixona, avtobus, ish e'loni, do'kon). Matndan aniq ma'lumotni topish, 3 variantli savollar." },
          { id: 'grammar', minutes: 8, format: "Лексика и грамматика: kundalik va ish hayotiga oid gaplarda bo'sh joyga to'g'ri shaklni tanlash (kelishiklar: на стройке, в магазине; fe'l shakli; sonlar), 3 variant." },
          { id: 'listening', minutes: 8, format: "Аудирование: 4 ta qisqa dialog yoki e'lon (ish beruvchi bilan suhbat, do'kon, transport e'loni, shifokor). Har biriga 1-2 savol, 3 variantli." },
          { id: 'writing', minutes: 8, format: "Письмо: anketa yoki blankani to'ldirish (Фамилия, Имя, Гражданство, Дата рождения, Адрес, Профессия) va 3-4 gaplik qisqa xabar yozish (masalan, ish beruvchiga yoki do'stga)." },
          { id: 'speaking', minutes: 5, format: "Говорение: imtihon oluvchining savollariga javob (ism, qayerdan, kim bo'lib ishlaydi, oila) va vaziyatda gapirish (do'konda narsa so'rash, shifokorga nima og'riyotganini aytish, yo'l so'rash)." },
          { id: 'history', minutes: 6, format: "История России: davlat ramzlari (bayroq, gerb, madhiya), poytaxt, asosiy bayramlar (9 May — G'alaba kuni, 12 Iyun — Rossiya kuni, Yangi yil), mashhur shaxslar (Pyotr I, Gagarin, Pushkin), muhim tarixiy voqealar. 3 variantli savollar." },
          { id: 'law', minutes: 6, format: "Основы законодательства: chet el fuqarosining huquq va majburiyatlari, ishlash uchun patent kerakligi, mehnat shartnomasi, patent uchun soliq to'lash, migratsiya hisobiga turish, favqulodda telefon raqamlari (112), qonunlarga rioya qilish. 3 variantli savollar." },
        ],
      },
      {
        id: 'trki-a1',
        name: 'ТРКИ — Элементарный уровень (A1)',
        short: 'ТРКИ A1',
        level: 'A1',
        pass: 0.66,
        rule: 'each',
        about: "Rus tilining boshlang'ich darajasi bo'yicha davlat testi. Har bir qismdan 66% to'plash kerak.",
        sections: [
          { id: 'grammar', minutes: 10, format: "Лексика. Грамматика: gapdagi bo'sh joyga to'g'ri so'z yoki shaklni tanlash (kelishiklar, fe'l shakli, predloglar), 3-4 variant." },
          { id: 'reading', minutes: 10, format: "Чтение: qisqa matn (o'zi haqida, shahar, oila) va uning mazmuni bo'yicha savollar, 3 variantli." },
          { id: 'listening', minutes: 8, format: "Аудирование: qisqa dialoglar va monolog, mazmun bo'yicha savollar, 3 variantli." },
          { id: 'writing', minutes: 10, format: "Письмо: o'zi haqida yoki do'stga qisqa xat (8-10 gap) berilgan savollar asosida." },
          { id: 'speaking', minutes: 6, format: "Говорение: savollarga javob berish, dialogda qatnashish (do'kon, ko'cha), o'zi haqida gapirish." },
        ],
      },
      {
        id: 'trki-b1',
        name: 'ТРКИ-1 — Первый уровень (B1)',
        short: 'ТРКИ-1 (B1)',
        level: 'B1',
        pass: 0.66,
        rule: 'each',
        about: "Rossiya oliy o'quv yurtlariga kirish va fuqarolik uchun so'raladigan daraja.",
        sections: [
          { id: 'grammar', minutes: 12, format: "Лексика. Грамматика: kelishiklar, fe'l turlari (вид), harakat fe'llari, sifatdosh va ravishdoshlar, bog'lovchilar — to'g'ri shaklni tanlash." },
          { id: 'reading', minutes: 14, format: "Чтение: publitsistik yoki badiiy matn parchasi, asosiy fikr va tafsilotlar bo'yicha savollar." },
          { id: 'listening', minutes: 10, format: "Аудирование: radio e'loni, suhbat, intervyu parchasi, mazmun bo'yicha savollar." },
          { id: 'writing', minutes: 15, format: "Письмо: matn asosida xat yoki o'z fikrini bildiruvchi yozma ish (20 gap atrofida)." },
          { id: 'speaking', minutes: 8, format: "Говорение: dialog-vaziyatlarda qatnashish, mavzu bo'yicha monolog (o'z fikri va misollar)." },
        ],
      },
    ],
  };

  EXAMS.ko = [
    {
      id: 'eps-topik',
      name: 'EPS-TOPIK (Koreyada ishlash uchun koreys tili testi)',
      short: 'EPS-TOPIK',
      level: 'A1-A2',
      pass: 0.4,
      rule: 'total',
      options: 4,
      about:
        "Janubiy Koreyaga ishlash tizimi (EPS) orqali borish uchun topshiriladigan koreys tili testi: o'qish va tinglash, har savolda 4 variant. Kundalik hayot va ish joyidagi vaziyatlar.",
      note:
        "Haqiqiy imtihonda 200 balldan kamida 80 ball kerak (taxminan 40%), lekin ishga tanlov ball bo'yicha raqobatli — qancha yuqori bo'lsa, shuncha yaxshi. Qoidalar o'zgarib turadi: O'zbekistonda Tashqi mehnat migratsiyasi agentligi va HRD Korea rasmiy manbalaridan tekshiring.",
      sections: [
        { id: 'reading', minutes: 12, format: "읽기 (o'qish): so'z va grammatika (bo'sh joyni to'ldirish), ish joyidagi belgilar va ogohlantirishlar (안전모 착용, 금연, 위험), e'lon, ish tartibi, ish haqi varaqasi, qisqa matnlar. Har savolda 4 variant." },
        { id: 'listening', minutes: 12, format: "듣기 (tinglash): qisqa savol-javoblar, ish joyidagi ko'rsatmalar (rahbar ishchiga topshiriq beradi), kundalik vaziyatlar (do'kon, kasalxona, bank, transport), e'lonlar. Har savolda 4 variant." },
      ],
    },
    {
      id: 'topik-1',
      name: 'TOPIK I (1–2-daraja)',
      short: 'TOPIK I',
      level: 'A1-A2',
      pass: 0.7,
      rule: 'total',
      options: 4,
      about:
        "Koreys tilini bilish darajasi bo'yicha rasmiy test (boshlang'ich). 200 balldan 80+ — 1-daraja, 140+ — 2-daraja. Koreyada o'qish va vizalar uchun so'raladi.",
      note: "Bu sinovda 70% — taxminan 2-daraja (140/200) chegarasiga mos.",
      sections: [
        { id: 'listening', minutes: 12, format: "듣기 (tinglash): qisqa dialoglar va savollar — to'g'ri javobni yoki keyingi gapni tanlash, suhbat qayerda bo'layotganini, mavzuni va tafsilotni aniqlash. Har savolda 4 variant." },
        { id: 'reading', minutes: 15, format: "읽기 (o'qish): mavzuni topish, bo'sh joyga mos so'z yoki grammatikani (조사, 어미) tanlash, e'lon va xabarlar, qisqa matn mazmuni bo'yicha savollar, gaplar tartibi. Har savolda 4 variant." },
      ],
    },
  ];

  EXAMS.en = [
    {
      id: 'ielts',
      name: 'IELTS Academic (sinov)',
      short: 'IELTS',
      level: 'B1-C1',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about:
        "Xalqaro ingliz tili imtihoni: chet elda va O'zbekistondagi xalqaro universitetlarga kirish, grant va vizalar uchun. To'rt bo'lim: tinglash, o'qish, yozish va gapirish.",
      note: "Bu qisqartirilgan sinov. 60% taxminan 6.0 ball (band) atrofiga to'g'ri keladi. Haqiqiy imtihon narxi, sanalari va formati — British Council yoki IDP rasmiy saytida.",
      sections: [
        { id: 'listening', minutes: 12, format: "Listening: 4 qism — kundalik suhbat (masalan, ijaraga uy so'rash), monolog (shahar haqida ma'lumot), o'quv suhbati (talabalar va o'qituvchi), akademik ma'ruza. Bo'sh joyni to'ldirish va 4 variantli savollar." },
        { id: 'reading', minutes: 15, format: "Reading: 2 ta akademik matn (fan, tarix, jamiyat mavzularida) — asosiy fikr, tafsilot, True/False/Not Given ma'nosidagi savollar, 4 variantli savollar." },
        { id: 'writing', minutes: 20, format: "Writing Task 2: insho (taxminan 250 so'z) — fikr bildirish yoki muammo va yechim (masalan, «Some people think... Discuss both views and give your opinion»). Kirish, 2 ta asosiy paragraf, xulosa." },
        { id: 'speaking', minutes: 8, format: "Speaking: 1-qism — o'zi haqida savollar (ish/o'qish, uy, qiziqishlar); 2-qism — kartochka bo'yicha 1-2 daqiqalik nutq (masalan, «Describe a place you visited»); 3-qism — mavzu bo'yicha chuqurroq munozara." },
      ],
    },
    {
      id: 'cefr-uz',
      name: 'CEFR (Multilevel) — ingliz tili (sinov)',
      short: 'CEFR',
      level: 'B1-B2',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about: "O'zbekistonda topshiriladigan ingliz tili darajasini aniqlash imtihoni (CEFR, Multilevel): tinglash, o'qish, yozish va gapirish. Natija OTMga kirish va boshqa imtiyozlar uchun ishlatiladi.",
      note: "Format va ball chegaralari taxminiy — imtihondan oldin rasmiy manbadan (Bilim va malakalarni baholash agentligi) tekshiring.",
      sections: [
        { id: 'listening', minutes: 10, format: "Listening: qisqa dialoglar va e'lonlar, keyin uzunroq suhbat yoki intervyu. To'g'ri javobni tanlash (4 variant)." },
        { id: 'reading', minutes: 14, format: "Reading: qisqa e'lon va xabarlar, keyin uzunroq matn (maqola). Mazmun, tafsilot va so'z ma'nosi bo'yicha savollar (4 variant)." },
        { id: 'writing', minutes: 15, format: "Writing: xat yoki e-mail (rasmiy yoki norasmiy, 120-150 so'z) — berilgan vaziyatga javob, 3 ta nuqta bilan." },
        { id: 'speaking', minutes: 6, format: "Speaking: o'zi haqida savollar, rasmni tasvirlash yoki ikki narsani solishtirish, mavzu bo'yicha fikr bildirish." },
      ],
    },
  ];

  EXAMS.tr = [
    {
      id: 'tys-a2',
      name: 'TYS — Türkçe Yeterlik Sınavı (A1-A2, sinov)',
      short: 'TYS A2',
      level: 'A1-A2',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about: "Yunus Emre instituti o'tkazadigan turk tili darajasi imtihoni (TYS). Turkiyada ishlash, o'qish (TÖMER, universitet) va hujjatlar uchun foydali.",
      note: "Format taxminiy. Imtihon sanalari va narxi — Yunus Emre instituti (Toshkent) rasmiy saytida.",
      sections: [
        { id: 'listening', minutes: 8, format: "Dinleme: qisqa dialoglar va e'lonlar (do'kon, avtobus, ish joyi, mehmonxona). Har biriga 1 savol, 4 variant." },
        { id: 'reading', minutes: 10, format: "Okuma: e'lon, SMS, menyu, qisqa matn — aniq ma'lumotni topish, 4 variant." },
        { id: 'grammar', minutes: 8, format: "Dil bilgisi: qo'shimchalar (-de/-da, -den, -e, -i), zamonlar (-yor, -dı, -ecek), unli uyg'unligi — bo'sh joyga to'g'ri shakl, 4 variant." },
        { id: 'writing', minutes: 10, format: "Yazma: do'stga yoki ish beruvchiga qisqa xat yoki e-posta (40-60 so'z), 3 ta nuqta." },
        { id: 'speaking', minutes: 5, format: "Konuşma: o'zi haqida savollar (ism, qayerdan, ish, oila) va kundalik vaziyat (do'kon, yo'l so'rash)." },
      ],
    },
    {
      id: 'tys-b1',
      name: 'TYS — B1-B2 (sinov)',
      short: 'TYS B1',
      level: 'B1-B2',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about: "O'rta daraja: Turkiya universitetlariga kirish (ko'pincha B2/C1 talab qilinadi) va ishda erkin muloqot uchun.",
      note: "Format taxminiy, rasmiy talablarni universitet yoki Yunus Emre institutidan tekshiring.",
      sections: [
        { id: 'reading', minutes: 14, format: "Okuma: gazeta maqolasi, blog, ish e'loni — asosiy fikr va tafsilot, 4 variant." },
        { id: 'listening', minutes: 10, format: "Dinleme: radio, intervyu, suhbat — mazmun bo'yicha savollar, 4 variant." },
        { id: 'writing', minutes: 15, format: "Yazma: mavzu bo'yicha o'z fikri (100-150 so'z) — sabab va misollar bilan." },
        { id: 'speaking', minutes: 6, format: "Konuşma: mavzu bo'yicha monolog va savollarga javob (fikr, solishtirish, tajriba)." },
      ],
    },
  ];

  EXAMS.ar = [
    {
      id: 'arabic-a2',
      name: 'Arab tili — A1-A2 darajasi (sinov)',
      short: 'Arab A2',
      level: 'A1-A2',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about: "Kundalik va ish muloqoti uchun arab tili darajasini tekshirish: o'qish, tinglash, grammatika va gapirish (fusha asosida).",
      note: "Bu CEFR darajasiga o'xshatilgan mashq sinovi, rasmiy sertifikat emas.",
      sections: [
        { id: 'reading', minutes: 10, format: "القراءة (o'qish): e'lon, belgi, menyu, qisqa xabar — harakatli matn, aniq ma'lumotni topish, 4 variant." },
        { id: 'listening', minutes: 8, format: "الاستماع (tinglash): qisqa dialoglar (do'kon, taksi, ish joyi, mehmonxona). Har biriga 1 savol, 4 variant." },
        { id: 'grammar', minutes: 8, format: "القواعد (grammatika): olmosh va egalik qo'shimchalari, rod (muzakkar/muannas), hozirgi va o'tgan zamon fe'llari, sonlar — bo'sh joyga to'g'ri shakl, 4 variant." },
        { id: 'speaking', minutes: 5, format: "المحادثة (gapirish): o'zini tanishtirish, ish va oila haqida savollar, oddiy kundalik vaziyat." },
      ],
    },
    {
      id: 'arabic-b1',
      name: 'Arab tili — B1 darajasi (sinov)',
      short: 'Arab B1',
      level: 'B1',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about: "Ish joyida va rasmiy vaziyatlarda erkin muloqot darajasi: maqola, e'lon, ish yozishmalari.",
      note: "Bu CEFR darajasiga o'xshatilgan mashq sinovi, rasmiy sertifikat emas.",
      sections: [
        { id: 'reading', minutes: 14, format: "القراءة: qisqa maqola yoki ish xati — asosiy fikr va tafsilot, 4 variant." },
        { id: 'listening', minutes: 10, format: "الاستماع: suhbat yoki e'lon — mazmun bo'yicha savollar, 4 variant." },
        { id: 'writing', minutes: 15, format: "الكتابة: ish beruvchiga yoki do'stga xat (60-100 so'z), 3 ta nuqta bilan." },
        { id: 'speaking', minutes: 6, format: "المحادثة: mavzu bo'yicha qisqa monolog va savollarga javob." },
      ],
    },
  ];

  EXAMS.zh = [
    {
      id: 'hsk-2',
      name: 'HSK 1–2 (sinov)',
      short: 'HSK 2',
      level: 'A1-A2',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about: "Xitoy tilini bilish darajasi bo'yicha xalqaro imtihon (boshlang'ich). Savdo, ishga kirish va Xitoyda o'qish uchun birinchi qadam.",
      note: "HSK 1-2 da 200 balldan 120 ball kerak (60%). Sanalar va narx — Toshkentdagi Konfutsiy instituti rasmiy manbalarida.",
      sections: [
        { id: 'listening', minutes: 10, format: "听力 (tinglash): qisqa gaplar va dialoglar — rasm yoki javobni tanlash, to'g'ri/noto'g'ri. Variantlarda iyeroglif va pinyin. 4 variant." },
        { id: 'reading', minutes: 10, format: "阅读 (o'qish): oddiy gaplar (iyeroglif + pinyin), savol-javob juftligini topish, bo'sh joyga so'z tanlash, 4 variant." },
      ],
    },
    {
      id: 'hsk-3',
      name: 'HSK 3 (sinov)',
      short: 'HSK 3',
      level: 'B1',
      pass: 0.6,
      rule: 'total',
      options: 4,
      about: "Kundalik hayot, ish va savdoda oddiy muloqot darajasi. Xitoy granti (CSC) va ko'p ish o'rinlari uchun kamida HSK 3-4 so'raladi.",
      note: "HSK 3 da 300 balldan 180 ball kerak (60%).",
      sections: [
        { id: 'listening', minutes: 10, format: "听力: dialoglar (do'kon, ish, telefon) — mazmun bo'yicha savollar, 4 variant." },
        { id: 'reading', minutes: 12, format: "阅读: qisqa matnlar va gaplar (faqat iyeroglif), bo'sh joyga so'z, mazmun savollari, 4 variant." },
        { id: 'grammar', minutes: 8, format: "语法: 了, 过, 着, 把, 被, 比, hisob so'zlari (量词) — to'g'ri variantni tanlash, 4 variant." },
        { id: 'writing', minutes: 10, format: "书写: berilgan so'zlardan gap tuzish va mavzu bo'yicha qisqa matn (≈40 so'z)." },
      ],
    },
  ];

  function find(lang, id) {
    return (EXAMS[lang] || []).find((e) => e.id === id) || null;
  }

  const EXAMS_API = { EXAMS, SECTION_INFO, find };

  if (typeof module !== 'undefined' && module.exports) module.exports = EXAMS_API;
  else root.EXAMS = EXAMS_API;
})(typeof window !== 'undefined' ? window : globalThis);
