# Til Ustoz — 11 tilning ovozli o'qituvchisi (rus, nemis, koreys, ingliz, turk, arab, xitoy, yapon, polyak, fransuz, ispan)

Rus, nemis, koreys, ingliz, turk, arab, xitoy, yapon, polyak, fransuz yoki ispan tilini **ovozli suhbat** orqali o'rgatadigan veb-sayt (goprep.gg
uslubida). Telefonda ham, kompyuterda ham ishlaydi:

- yangi tillar: turk tilida ustoz **Zeynep** (o'zbek tiliga o'xshash so'z va qo'shimchalarni eslatadi,
  Turkiyada ishlash/o'qish va savdo kurslari, TYS sinovi), arab tilida ustoz **Tariq** (fusha + kundalik
  va ish suhbati, har arabcha gap ostida **lotincha o'qilishi**, Fors ko'rfazi davlatlarida ishlash kursi),
  yapon tilida ustoz **Yuki** (kana + oddiy kanji, har gap ostida **romaji**, Yaponiyada ishlash — Tokutei Ginou
  kursi, JFT-Basic va JLPT sinovlari), polyak tilida **Kasia** (Polshada ishlash: zavod, ombor, haydovchi,
  karta pobytu), fransuz tilida **Pierre** va ispan tilida **Sofía** (chet elda o'qish, DELF / DELE sinovlari);
  xitoy tilida ustoz **Mei** (soddalashtirilgan iyerogliflar, har gap ostida **ohangli pinyin**, savdo va
  import-eksport kursi, HSK sinovi). Arabcha matn o'ngdan chapga ko'rsatiladi, xitoycha gap so'zlarga
  ajratiladi (ustiga bosib tarjimasini ko'rish mumkin);
- ustoz qiyofasi: **🐱 Mushukcha** (standart), **🤖 Robotcha** (ekranda yonadigan ko'zlar, antenna),
  **☁️ Bulutcha** yoki **💊 Klassik** — sozlamalarda tanlanadi, har birida 6 ta kayfiyat;
- til tanlanadi: rus tilida ustoz **Anna**, nemis tilida ustoz **Hans**, ingliz
  tilida ustoz **Emma** (IELTS va CEFR sinovlari bilan), koreys tilida ustoz **Minji** (Hangul bilan, hurmatli 해요체 uslubida; qo'shimchalarni
  o'zbek tili qo'shimchalariga qiyoslab tushuntiradi);
  Hangulni bilmaganlar uchun: har bir koreyscha matn ostida **lotincha o'qilishi**
  chiqadi (menyuda o'chirib qo'yish mumkin), menyuda **«Hangul alifbosi»** bo'limi:
  9 bosqichli harflar kursi (har bosqichda yangi harflar, eslab qolish usuli, ovozi,
  so'zlar va 8 savollik mashq — 6 ta to'g'ri bo'lsa keyingi bosqich ochiladi),
  Minji bilan ovozli «harflar darsi», barcha harflar jadvali va aralash test
  (`public/hangul.js`, AI'siz ishlaydi — limitga kirmaydi);
- dars oldidan tanlanadi: ustoz rejimi (**Mehribon** yoki **Qattiqqo'l** — hazil aralash
  koyiydi, lekin so'kinmaydi), mavzu (tanishuv, do'kon, restoran, sayohat, ish
  suhbati yoki erkin suhbat) va daraja ("Bilmayman" desangiz, ustoz o'zi aniqlaydi);
- dars boshlanadi — **10, 20 yoki 30 daqiqa** (tanlanadi; yuqorida taymer va "Stop" tugmasi);
- **«📚 Ko'p so'z yodlash»** mavzusi: ustoz bir darsda 20-40 ta yangi so'z o'rgatadi,
  tez-tez so'roq qilib takrorlatadi, darsdan keyin hammasi daftarga tushadi;
- ekran o'rtasidagi ustoz yuzchasi gapiradi va kayfiyatini ko'rsatadi:
  xotirjam, xursand, yulduz ko'zli, o'ylayotgan, hayron va olovli "jahldor"
  (bir xil xato takrorlansa — hazil tariqasida);
- ustoz gapini tugatgach, mikrofon o'zi yoqiladi — siz javob berasiz;
- xatolar darhol tuzatiladi va **o'zbek tilida** tushuntiriladi;
- pastdagi "O'zbekcha" tugmasi bilan o'zbek tilida ham savol berish mumkin;
- ustoz gapi ekranda **subtitr** bo'lib turadi: istalgan so'z ustiga bossangiz, o'zbekcha
  tarjimasi chiqadi (ustoz javobi bilan birga keladi; bo'lmasa `/api/word` — arzon model, keshlanadi)
  va 🔊 bilan sekin eshitiladi;
- **«🐢 Sekinroq ayt»** — ustozning oxirgi gapi sekin va gapma-gap qayta o'qiladi;
- **«💡 Qanday javob beray?»** — 2 ta tayyor javob (o'zbekcha tarjimasi bilan): eshitish,
  o'zi o'qib berish yoki yuborish; yoki «🇺🇿 O'zbekcha aytaman» — fikrni o'zbekcha aytish;
- ustozning gapi ekranda matn bo'lib ham chiqadi (o'chirib qo'yish mumkin);
- mikrofon ishlamasa, klaviatura tugmasi orqali yozib yuborish mumkin;
- dars oxirida **hisobot** chiqadi: taxminiy daraja, xatolar va ularning to'g'risi,
  yangi so'zlar tarjimasi bilan, keyingi dars uchun maslahat.

### Ro'yxatdan o'tish anketasi

Til tanlangach birinchi marta 9 savollik anketa ochiladi. Savollar **tanlangan
tilda** (rus tili — ruscha, nemis tili — nemischa), ostida o'zbekcha tarjima;
🔊 tugmasi savolni ovozda o'qiydi — anketaning o'zi ham kichik dars. Savollar:
ism, yosh, qayerdan, nima uchun o'rganadi (rus tilida — patent varianti ham),
daraja, kasb, kuniga necha daqiqa, qiziqishlar, qanday ustoz yoqadi.

Javoblar: daraja, mavzu, ustoz rejimi va kunlik maqsad o'zi sozlanadi; ustoz
o'quvchini ismi bilan chaqiradi, misollarni kasbi va qiziqishlaridan oladi;
menyuda maqsadga mos tavsiya chiqadi (masalan patent → patent imtihoni, ish →
kasbiy kurs). Anketani sozlamalardan qayta to'ldirish mumkin (`public/survey.js`).

### Tez o'rganish uchun

- 📰 **Bugungi yangiliklar** — o'rganilayotgan til mamlakatidan (Rossiya, Germaniya, Koreya)
  har kuni 4-5 ta yangilik: sodda tilda (A2-B1) matn, o'zbekcha mazmun, ovoz, so'zlarni
  daftarga olish, manba havolasi va «Ustoz bilan muhokama qilish» darsi. Yangiliklarni
  Claude internetda qidirib topadi (web search); har til uchun kuniga BIR marta tuziladi va
  hamma o'quvchilarga umumiy (qidiruv narxi ~$10 / 1000 qidiruv — kuniga ~15 ta qidiruv).
  Urush, siyosat, jinoyat mavzulari chetlab o'tiladi (`src/fresh.js`, `/api/news`).
- 🌐 **Yangilanadigan qoidalar** — patent (Rossiya), EPS-TOPIK/TOPIK (Koreya), vizalar va
  Goethe (Germaniya) qoidalari haftada bir marta internetdan rasmiy manbalardan tekshiriladi
  va bilim bazasiga yoziladi; ustoz darsda va imtihon savollarida ularga tayanadi
  (o'chirish: `FRESH_AUTO=off`).
- 📚 **Bilim bazasi (admin)** — admin panel → «Bilim bazasi»: o'z ma'lumotlaringizni yozasiz
  (yangi qoida, aksiya, tez-tez beriladigan savollar), avtomatik yangilanganlarni ko'rasiz,
  o'chirasiz/tahrirlaysiz yoki «hozir yangilash». Ustoz darhol biladi.
- 📉 **O'quvchilardan o'rganish** — har dars hisobotidagi qiyin joylar hamma o'quvchilar
  bo'yicha yig'iladi; admin statistikada «eng ko'p qiynaladigan joylar» ko'rinadi, ustoz esa
  yangi o'quvchilarga shu joylarni oldindan mashq qildiradi.

- 🧠 **Ustoz o'quvchini eslab qoladi** — har darsdan keyin o'quvchi o'zi haqida aytganlari
  (ishi, oilasi, shahri, rejalari, qiziqishlari, yaqin voqealar, istaklari) xotiraga
  yoziladi; keyingi darslarda ustoz misollarni uning hayotidan oladi, oldingi gaplarining
  davomini so'raydi, gaplashilgan mavzularni qaytarmaydi va qiyin joylarini mashq qildiradi.
  Akkaunt sahifasida «Ustoz siz haqingizda» — ko'rish, o'chirish, o'zi qo'shish (qo'lda
  qo'shilganlar o'chmaydi). Kirgan foydalanuvchilarda bazaga sinxronlanadi; admin panelda
  ham ko'rinadi. Parol, karta, hujjat raqami va manzil yozilmaydi.

- 🎯 **Bugungi dars** — menyuning tepasida bitta tugma: har kuni 15-25 daqiqalik
  tayyor reja (daraja testi — bir marta, takrorlash, 10 ta yangi so'z, qoida yoki
  test o'yini, ustoz bilan suhbat; koreys tilida avval Hangul bosqichlari). Har qadam
  bajarilganda pastda «✅ Keyingisi: ...» paneli chiqadi; hammasi bajarilsa +30 XP
  (`public/plan.js`).
- 📊 **Daraja aniqlash testi** — 16 savol (A1→B2), qiyinlashganda o'zi to'xtaydi;
  natijaga ko'ra kursning mos bosqichi ochiladi va dars darajasi sozlanadi
  (kurs xaritasida «Darajamni aniqlash», `/api/placement`).
- 📘 **Grammatika kartochkalari** — har kurs bosqichida birinchi qadam: qoida sodda
  o'zbekcha tilda, o'zbek tiliga qiyoslab, ovozli misollar, jadval, eslab qolish
  maslahati va 6 ta mashq. Bir marta tayyorlanib telefonda saqlanadi
  (`public/study.js`, `/api/grammar`).
- 🔔 **Bildirishnomalar** — «⏰ Eslatma»da vaqt tanlanadi; o'sha vaqtda, agar o'sha
  kuni hali dars qilinmagan bo'lsa, telefonga bildirishnoma keladi (Web Push,
  `src/push.js`). Android/kompyuterda Chrome'da ishlaydi; iPhone'da — sayt bosh ekranga
  qo'shilib, ilova sifatida ochilganda (iOS 16.4+). Kalitlar (VAPID) birinchi ishga
  tushganda o'zi yaratilib bazada saqlanadi.

- 📚 **Lug'at** — 26 mavzu (ovqat, ish, qurilish, zavod, xavfsizlik, kasalxona,
  hujjatlar...), har birida 20 talik so'z to'plamlari (misol gaplar bilan, cheksiz —
  har safar yangi so'zlar). Yodlash: 5 tadan tanishtirish → so'z→tarjima va
  tarjima→so'z savollari, xato qilinganlar qayta so'raladi. Yodlanganlar daftarga
  tushib, aqlli takrorlashga qo'shiladi. Kunlik maqsad: 10/20/30/50 ta yangi so'z
  (`public/themes.js`, `public/vocab.js`, `/api/vocab`).

- 🗺️ **Kurs xaritasi (A1 → B1)** — 12 bosqich (salomlashish, raqamlar, oila, kun
  tartibi, ovqat, do'kon, shahar, o'tgan zamon, ob-havo, sog'liq, ish, sayohat).
  Har bosqichning o'z grammatikasi bor (rus va nemis tili uchun alohida) va 4 qadami:
  ovozli dars, yangi so'zlar, talaffuz va imtihon. Imtihondan 75% bilan o'tilsa,
  keyingi bosqich ochiladi. Bosqichlar `public/course.js` faylida.
- 🧠 **Aqlli takrorlash** — darslar, o'yinlar va hikoyalardagi yangi so'zlar va
  xatolar so'z daftariga yig'iladi. Har so'z 1, 3, 7, 16, 35, 80 kundan keyin
  qaytadan so'raladi; bilmagan so'z boshidan boshlanadi.
- 📒 **Ustoz xotirasi** — dars oxiridagi hisobotdan xatolar va xulosa saqlanadi.
  Keyingi darsda ustoz o'quvchini eslaydi, o'tgan darsni eslatadi va oldingi
  xatolarni ataylab qayta mashq qildiradi. Daftarda so'zlar va xatolar ro'yxati bor.
- 🗣️ **Talaffuz** — ustoz iborani aytadi, o'quvchi takrorlaydi; sayt nima
  deganini tanib, to'g'ri aytilgan so'zlarni yashil, xatolarini qizil ko'rsatadi
  (80% dan yuqori — o'tdi, 3 urinish).
- 🎓 **Imtihonga tayyorgarlik** (4 til) — menyuda «IELTS / ТРКИ / Goethe / TOPIK'ga
  tayyorgarlik» kartasi. Ichida:
  - 🎯 **Maqsad**: imtihon, sana va kerakli natija. Menyu va «Bugungi dars» kartasida necha
    kun qolgani ko'rinadi, rejaga har kuni sinov qadami (og'zaki / yozma navbatma-navbat) qo'shiladi.
  - 🎤 **Og'zaki sinov** — imtihonchi savollarni o'rganilayotgan tilda ovozda beradi:
    1-qism (4 savol), 2-qism — mavzu kartasi (1 daqiqa tayyorgarlik + 2 daqiqa nutq,
    qo'shimcha savol), 3-qism (4 savol). Savol ostida o'zbekcha tarjimasi. Sayt har javob
    davomiyligi, daqiqasiga so'z, uzun to'xtashlar va to'ldiruvchi so'zlarni (um, э, äh, 음…)
    o'lchaydi. AI 4 mezon bo'yicha baholaydi: ingliz tilida IELTS band (0-9), boshqalarida
    CEFR daraja (A1-C2, «+» bilan); umumiy baho rasmiy yaxlitlash qoidasi bilan serverda.
    Savollar o'quvchi darajasiga moslanadi (daraja testi → sozlamalar → anketa).
  - ✍️ **Yozma ish tekshiruvi** — har tilda 2 tur (IELTS Task 2 / GT xat; Письмо / Сочинение;
    E-Mail / Meinung; 짧은 글 / 의견 글) yoki o'z topshirig'ingiz. So'z hisoblagich, mo'ljal
    vaqti, avtomatik saqlanadigan qoralama. AI 4 mezon bo'yicha (Task, Coherence, Lexical,
    Grammar) baholaydi, xatolar va to'liq tuzatilgan variantni beradi.
  - Natijada: baho tarixi grafigi, xatolar («Xatolarim»ga tushadi), namunaviy javob /
    tuzatilgan matn, foydali iboralar (bir bosishda daftarga), ulashish kartasi.
  Savol va topshiriqlar umumiy ombordan olinadi (og'zaki — 20, yozma — 15 variant har
  til/daraja uchun); kunlik bepul limitda «imtihon bo'limi» sifatida hisoblanadi.
- 🧮 **Bepul vositalar** (`/tools.html`, ro'yxatdan o'tmasdan, Google uchun sitemap'da):
  IELTS band kalkulyatori (Listening, Academic/GT Reading jadvallari + umumiy band),
  TOPIK I/II ball → daraja, Goethe A1-A2 / B1-B2 modullari va ТРКИ qismlari bo'yicha
  «o'tdimmi?», Speaking va Writing mavzu generatori (ombordagi topshiriqlardan, AI'siz).
- 🔁 **Xatolarim ustida ishlash** — o'quvchining o'z xatolaridan avtomatik mashq
  (AI'siz, bepul): to'g'ri variantni tanlash → gapni so'zlardan yig'ish → ovoz
  chiqarib aytish. Har xato 3 marta ketma-ket to'g'ri bajarilsa «yengildi»
  hisoblanadi; xato qilinsa hisob noldan boshlanadi.
- 🎧 **Tinglab takrorlash** — o'quvchi o'zi o'rgangan gaplar (lug'at misollari,
  qoida misollari, xatolarning to'g'risi, daftar) ustoz ovozida o'qiladi, o'quvchi
  takrorlaydi va har gap uchun talaffuz foizini oladi. 🔊 oddiy va 🐢 sekin tezlik.
- 🔥 **Kunlik odat** — har mashq uchun XP, kunlik maqsad (20 / 50 / 100 XP),
  ketma-ket kunlar (streak) va haftalik ko'rinish. "⏰ Eslatma" tugmasi telefon
  taqvimiga har kungi eslatma (`.ics` fayl) qo'shadi — server kerak emas.
- 📖 **Hikoyalar** — darajaga mos qisqa hikoya: ustoz o'qib beradi, so'z
  bosilsa tarjimasi chiqadi va daftarga qo'shish mumkin, oxirida 3 ta savol.

Bu ma'lumotlarning hammasi foydalanuvchi brauzerida (localStorage) saqlanadi.

### Alifbo (rus, nemis, ingliz, turk, arab, polyak, fransuz, ispan, yapon kana, xitoy pinyin)

Turk alifbosi (C, Ç, Ş, Ğ, I/İ, Ö, Ü), arab alifbosi (shakli o'xshash harflar guruhlari, qalin harflar,
harakatlar, quyosh/oy harflari) va xitoy tili uchun pinyin va 4 ta ohang + birinchi iyerogliflar.
Yapon tili uchun hiragana, katakana va birinchi kanjilar (8 bosqich); polyak (W, C, Ł, cz/sz/rz, ą/ę), fransuz
(o'qilmaydigan harflar, ou/oi/eau, burun unlilari) va ispan (ñ, j, ll, urg'u qoidalari) o'qish darslari.
Xitoy tilida «So'z yozish» mashqida pinyin ohang belgisi bilan yig'iladi (ortiqcha harflar — o'sha
unlining boshqa ohanglari), arab tilida — harakatsiz harflar o'ngdan chapga.

Menyudagi **🔤 Rus / Nemis / Ingliz alifbosi** (koreys tili uchun — alohida «Hangul alifbosi»):
har tilda 8 bosqich — harflar (ovozi, o'zbekcha o'qilishi va izohi), qoidalar va misol so'zlar
(o'zbekcha harflarda o'qilishi, urg'u KATTA harfda). Kartani bossangiz — ovozi eshitiladi
(inglizchada harf nomi ham). Har bosqich oxirida 8 savollik test (harf → tovush, so'z → o'qilishi,
eshitib so'zni tanlash); 6 ta to'g'ri javob bilan keyingi bosqich ochiladi. Barcha harflar
jadvali, aralash test va ustoz bilan ovozli harflar darsi bor. «Noldan boshlayapman» degan
o'quvchining «Bugungi dars» rejasiga alifbo bosqichi avtomatik qo'shiladi.
**⌨️ So'z yozish** — ekranda so'zning o'zbekcha ma'nosi va ovozi beriladi, harflari (bir nechta
ortiqcha harf bilan) aralashtirib ko'rsatiladi: o'quvchi ularni bosib so'zni yig'adi (kompyuterda
oddiy klaviaturadan ham yozish mumkin, ⌫ — o'chirish, 💡 — o'qilishi). Har bosqich testida ham
2 ta shunday savol bor.
Ma'lumotlar: `public/alphabet-data.js`.

### Lug'at kitobi

Menyudagi **📖 Lug'at kitobi** — bazadagi **barcha so'zlar** (har tilda ~1350 ta, 26 mavzu), o'rganilgan
to'plamlar, takrorlash daftari va qidirilgan so'zlar bir ro'yxatda (alifbo tartibida; «Hammasi», «Mening
so'zlarim» va mavzu bo'yicha filtr). Bazadagi so'zlar `/api/dict/all` dan bir marta olinadi (AI
ishlatilmaydi, brauzerda 1 kun saqlanadi); ro'yxatda har so'zning o'qilishi darhol ko'rinadi. So'zni bossangiz — ovozda aytiladi va
**o'zbekcha harflarda qanday o'qilishi** chiqadi (urg'uli bo'g'in KATTA harfda: «собака» →
`sa-BA-ka`, «안녕하세요» → `an-nyon-ha-se-yo`), sekin tinglash, misol gap, eslab qolish yo'li va
takrorlashga qo'shish. Yangi so'zni o'zbekcha yoki o'rganilayotgan tilda qidirish mumkin
(`/api/dict`, natija bazada saqlanadi — har so'z bir marta tuziladi).

### Yaxshi esda qolishi uchun

- **🧠 Mnemonika** — har yangi so'z uchun o'zbekcha tovushdosh bog'lanish va emoji (masalan «дом» → *dom* gumbaz → uy). Lug'atdagi yangi so'z kartasida avtomatik, takrorlashda esa «🧠 Eslab qolish yo'li» tugmasi bilan (qiyin so'zlarda avtomatik). Natija serverda keshlanadi (`/api/mnemo`, arzon model).
- **🔁 Darsni takrorlashdan boshlash** — ustoz dars boshida takrorlash vaqti kelgan 2–3 ta so'z yoki xatoni so'rab, eslab topishga undaydi.
- **📌 Dars yakunida 3 ta asosiy narsa** — hisobotda eng muhim 3 ta xato/so'z va darhol 3 ta tezkor savol. To'g'ri topilgan so'z keyingi takrorlashga suriladi, topilmagani bugun yana chiqadi.
- **🎙️ O'z ovozini solishtirish** — «Tinglab takrorlash»da gapni yozib olib (8 soniyagacha), «Men → Ustoz» tugmasi bilan avval o'z ovozingizni, keyin ustoznikini ketma-ket eshitasiz. Yozuv faqat brauzerda qoladi, serverga yuborilmaydi.

### Imtihonga tayyorgarlik va sertifikat

- 🎓 **Sinov imtihoni** — rasmiy imtihonlar formatida: rus tili uchun **ТРКИ A1**
  va **ТРКИ-1 (B1)**, nemis tili uchun **Goethe A1** va **Goethe B1**, koreys tili
  uchun **EPS-TOPIK** (Koreyaga ishlashga borish uchun) va **TOPIK I**
  (o'qish va tinglash, har savolda 4 variant)
  (`public/exams.js`). Bo'limlar: lug'at va grammatika (ТРКИ), o'qish, tinglash
  (matnni 2 marta eshitish mumkin), yozish va gapirish — har biri vaqt cheklovi
  bilan. Yozish va gapirishni Claude imtihon oluvchidek 0-100 ballga baholaydi,
  kuchli tomonlar, tavsiyalar va to'g'rilangan variantni beradi. Natijada har
  bo'lim balli, o'tish chegarasi (Goethe — jami 60%, ТРКИ — har bo'limdan 66%, EPS-TOPIK — taxminan 40%, TOPIK I 2-daraja — 70%),
  "o'tish ehtimoli" va eng zaif bo'lim uchun mashq tavsiyasi chiqadi.
  To'liq sinov yoki faqat bitta bo'limni mashq qilish mumkin.
- 📜 **Til Ustoz sertifikati** — kursning A1, A2 yoki B1 darajasidagi barcha bosqich
  imtihonlari topshirilsa, ism-familiya yozilgan sertifikat (PNG) chiqadi: yuklab
  olish yoki telefondan ulashish mumkin. Sertifikatda "rasmiy til sertifikati emas"
  deb aniq yozilgan — u ТРКИ yoki Goethe-Zertifikat o'rnini bosmaydi.

- 🛂 **Patent imtihoni** (rus tili) — Rossiyada ishlash uchun patent olishda
  topshiriladigan imtihon formatida: rus tili (o'qish, grammatika, tinglash,
  blanka to'ldirish, gapirish), 📜 Rossiya tarixi va ⚖️ qonunchilik asoslari.
  Tinglash va gapirishdan alohida eng kam ball talab qilinadi. O'tish chegarasi
  taxminiy — qoidalar o'zgarib turadi, rasmiy manbadan tekshiring. Qonunchilik
  savollari faqat barqaror umumiy qoidalar haqida (aniq muddat va jarimalarsiz).
- **Mashq rejimi:** bitta bo'lim tanlansa, har savoldan keyin darhol to'g'ri javob
  va o'zbekcha izoh chiqadi. To'liq sinovda izohlar oxirida, natija bilan birga.
- Ovozli dars va o'yinlar uchun **"🛂 Migrant hayoti"** mavzusi: politsiya hujjat
  tekshiruvi, ish beruvchi, migratsiya xizmati, shifokor, kvartira, bank.

Rasmiy sertifikat faqat imtihon markazida topshirib olinadi: nemis tili —
Goethe-Institut (Toshkentda bor), shuningdek telc, ÖSD, TestDaF; rus tili — ТРКИ
(TORFL) test markazlari. Sana va narxlarni markazning rasmiy saytidan tekshiring.

### Kasbiy kurslar va rolli vaziyatlar

- 💼 **Kasbiy kurslar** — 8 ta kasb: quruvchi, haydovchi, oshpaz va ofitsiant,
  sotuvchi va kassir, kuryer va omborchi, hamshira va parvarishchi, zavod
  ishchisi, tozalash xizmati. Har kasbda 4 ta mavzu (masalan quruvchi: asboblar,
  xavfsizlik, brigadir bilan suhbat, ish haqi), har mavzuda 4 qadam: 🧩 so'zlar,
  📝 test, 🎙️ ustoz bilan dars va 🎭 rolli vaziyat (`public/scenarios.js`). Bajarilgan qadamlar
  menyudagi kartada, kasblar ro'yxatida va har mavzuda progress chizig'i bo'lib to'ladi.
- ⭐ **Maxsus yo'nalishlar** (faqat o'z tilida ko'rinadi, kasblar ro'yxatida birinchi):
  - koreys — **EPS-TOPIK: Koreyada ishlash** (zavod, qurilish, qishloq/baliq xo'jaligi
    atamalari, ish beruvchi bilan 면접, ish haqi va huquqlar);
  - ingliz — **IT mutaxassislar uchun** (HR va texnik intervyu, daily standup, code review)
    va **Trucking dispetcheri (AQSh)** (broker bilan narx kelishish, haydovchi check call,
    shipper/receiver, buzilish va kechikish);
  - nemis — **Ausbildung va tibbiyot (Pflege)** (elchixonada viza suhbati,
    Vorstellungsgespräch, bemor bilan, Übergabe va shifokor).
- 🎭 **Rolli vaziyatlar** — ustoz rol o'ynaydi (politsiyachi, ish beruvchi,
  kvartira egasi, shifokor, migratsiya xizmati xodimi, bank, ishga kirish suhbati,
  do'kon). O'quvchi 5 daqiqada maqsadga erishishi kerak; erishsa — vaziyat
  g'alaba bilan tugaydi. Ustoz xatoni darhol tuzatmaydi (haqiqiy hayotdagidek),
  faqat yordam so'ralsa o'zbekcha maslahat beradi; oxirida 0-100 baho va xatolar.

### Akkaunt, Premium va do'stlar

- 🎁 **Bepul sinov** — yangi ro'yxatdan o'tgan foydalanuvchiga 3 kun Standard tarif beriladi
  (kun soni admin → Sozlamalarda, `TRIAL_DAYS`; 0 — o'chiq), sinovda kuniga 10 daqiqa ovozli dars (`TRIAL_MINUTES`); menyuda va dars paytida bugun qancha gaplashilgani ko'rinib turadi. Bir IP'dan oyiga 2 tagacha
  (qayta-qayta ro'yxatdan o'tishga qarshi). Akkauntda «🎁 Sinov · N kun» ko'rinadi; tugaganda
  bir marta «Tariflarni ko'rish» oynasi chiqadi. Sinovdagilar daromad hisobiga kirmaydi.
- 🌐 **Bosh sahifa (landing)** — til tanlash ostida: afzalliklar, dars namunasi, qadamlar,
  narxlar (sozlamalardan), savol-javoblar. SEO: sarlavha, tavsif, Open Graph, FAQ
  (JSON-LD), `robots.txt`, `/sitemap.xml`.
- 📤 **Natijani ulashish** — streak, daraja testi natijasi va bajarilgan «Bugungi dars»
  chiroyli rasm (1080×1350) bo'lib ulashiladi; rasmda sayt manzili, matnda taklif havolasi
  (`public/share.js`).

- 🔐 **Telegram, Google yoki telefon raqam + parol orqali kirish** — parolsiz. Natijalar (so'zlar, streak, kurs,
  sertifikatlar, sozlamalar) bazaga sinxronlanadi va istalgan qurilmada ochiladi.
  Kirmasdan ham ishlatish mumkin — unda natijalar faqat shu brauzerda qoladi.
- ⭐ **Kunlik bepul limit va obuna** — bepul: kuniga 2 ta ovozli dars, 6 ta
  o'yin/hikoya, 10 ta imtihon bo'limi (sozlanadi). Takrorlash va daftar doim
  cheksiz. Obuna (Light/Standard/Pro) — foydalanuvchi sizga to'laydi, siz admin
  panelida uning akkauntiga obunani yoqasiz (pastda «Obuna tariflari»).
- 👥 **Do'stlar va reyting** — har foydalanuvchining taklif havolasi bor; do'st
  shu havola orqali kirsa, ikkalasi do'st bo'ladi va 3 kun Premium oladi.
  Haftalik XP reytingi: do'stlar orasida va umumiy (dushanba kuni yangilanadi).
- 🏅 **Yutuq nishonlari** — 17 ta nishon (streak, so'zlar, talaffuz, kurs,
  imtihonlar, rolli vaziyatlar...) progress bilan.
- 📲 **Ilova sifatida o'rnatish va oflayn** — sayt telefonga ilova kabi
  o'rnatiladi; internetsiz ham ochiladi (takrorlash, daftar, natijalar ishlaydi).

### O'yinlar va testlar

Menyuda ovozli darsdan tashqari o'yinlar bor:

- 📝 **Test** — grammatika, so'z ma'nosi va bo'sh joyni to'ldirish, har javobdan keyin o'zbekcha izoh;
- 🧩 **So'z juftlash** — so'zni o'zbekcha tarjimasiga ulash (so'z bosilganda ovozda o'qiladi);
- 🔤 **Gap tuzish** — aralash so'zlardan to'g'ri gap terish;
- 🎧 **Eshitib top** — ovozni eshitib, 4 ta o'xshash so'zdan to'g'risini tanlash.

Savollarni har safar Claude yangidan tuzadi — tanlangan mavzu (yoki kurs bosqichi)
va darajaga mos. Xato qilingan so'zlar takrorlash daftariga tushadi.
Ustoz yuzchasi javobga qarab xursand bo'ladi, hayron qoladi yoki (qattiqqo'l
rejimda) jahl qiladi; ball, yulduzlar va har o'yindagi eng yaxshi natija saqlanadi.

O'yin tugagach, 5 soniyadan keyin **keyingi turdagi yangi o'yin o'zi boshlanadi**
(Test → Eshitib top → Gap tuzish → So'z juftlash → Talaffuz → ...; kasbiy kursda —
So'zlar ↔ Test). «To'xtatish» bilan to'xtatiladi, natija oynasidagi belgi bilan o'chiriladi.
Imtihon va kurs bosqichlarida o'yinlar avtomatik almashmaydi.

O'qituvchining qoidalari va o'yin topshiriqlari `src/prompt.js` faylida turadi.

### Tayyor o'quv bazasi (AI'siz)

Ovozli darsdan boshqa hamma bo'lim AI'siz, tayyor bazadan ishlaydi: o'yinlar (test, so'z juftlash, gap
tuzish, eshitib top, talaffuz, hikoya), lug'at to'plamlari, grammatika kartochkalari, daraja testi, imtihon
bo'limlari, og'zaki va yozma sinov topshiriqlari, lug'at qidiruvi va subtitrdagi so'z tarjimasi. Shuning
uchun Claude kreditlari tugasa ham bu bo'limlar ishlayveradi, ularning har bir so'rovi esa bepul.

Baza `data/bank/<til>.txt` fayllarida (11 til). Qo'shimchalarni `<til>.<nom>.txt` fayliga yozish mumkin
(masalan, `de.more.txt`, `de.extra.txt`, `de.plus.txt`, `de.max.txt`, `de.ultra.txt`), ular avtomatik qo'shiladi
(tartibi: asosiy fayl, `more`, `extra`, `plus`, `max`, `ultra`, keyin qolganlari — eng kerakli so'zlar birinchi to'plamga
tushadi). Har tilda 26 mavzu bo'yicha ~1320–1410 so'z (har mavzuda ~50 ta) va kursning 12 bosqichi bo'yicha ~240 gap (tarjimasi bilan) bor. Shuningdek, og'zaki
sinov uchun 35 tadan oddiy va murakkab savol, 10 ta monolog topshirig'i va har yozma ish turi uchun 5 tadan
topshiriq kiritilgan. Rus tili uchun patent imtihonining tarix (30) va qonunchilik (28) savollari
ham bor. Test 7 xil savoldan aralash tuziladi: so'z ma'nosi, tarjimadan so'z, ortiqcha so'z, gap ma'nosi,
tarjimadan gap, bo'sh joyni to'ldirish, gapdagi so'z ma'nosi. Bir xil yozilib, ma'nosi boshqa so'zlar
(yap. はち — sakkiz / ari) noto'g'ri variant sifatida chiqmaydi, lug'atda esa ikkala ma'nosi ko'rsatiladi.
`src/bank.js` shu ma'lumotlardan har safar yangi aralash mashq tuzadi. Omborda avval AI tuzgan variantlar
bo'lsa, ular ham aralashtirib beriladi. Yaponcha gaplarda so'z birikmalari orasiga bo'shliq qo'yiladi:
ekranda u ko'rinmaydi, «Gap tuzish» o'yini esa gapni shu joylardan bo'laklarga ajratadi. AI faqat
ovozli dars, dars hisoboti, eslab qolish yo'li, javoblarni baholash va bazada yo'q so'zlarni tarjima
qilish uchun ishlatiladi.

### Harf yozishni o'rganish

`public/write.js` harflarni barmoq yoki sichqoncha bilan yozishni o'rgatadi. Har alifbo bosqichida va
Hangul bo'limida «✍️ Harflarni qo'lda yozish» tugmasi bor. Har harf uchun 3 qadam:

1. **Qanday yoziladi** — harf asta-sekin chizilib ko'rsatiladi, ovozi eshittiriladi, yozuv qoidasi beriladi
   (lotin/kirill uchun daftar chiziqlari, xitoy/yapon/koreys uchun katakli maydon).
2. **Ustidan yozish** — kulrang namuna ustidan yoziladi.
3. **Xotiradan yozish** — namunasiz yoziladi, keyin to'g'ri shakl ustiga qo'yib ko'rsatiladi.

Yozilgan harf namuna o'lchamiga keltirilib, namuna bilan solishtiriladi: harfning qancha qismi yozilgani va
qancha chiziq chetga chiqqani, harf 3×3 kataklarga bo'linib tekshiriladi (shu tufayli О va С, Ш va Щ
ajratiladi). Natija ⭐–⭐⭐⭐ bilan baholanadi va brauzerda saqlanadi; bosh sahifada «n / N harf yozildi»
ko'rinadi.

Alifbolar to'ldirildi: yapon katakanasining hammasi, fransuz va ispan asosiy undoshlari, ispan
CH/QU/X/Y/W, xitoy qo'shma unlilari (ai, ao, an, ang, ia, üe…), arab harakatlari va tanvin, nemis C/D/Y,
koreys ㅒ ㅙ ㅞ. Yangi bosqich o'rtaga qo'shilsa ham, avval o'tilgan bosqichlar qulflanmaydi.

### So'z yodlashni osonlashtiruvchi yordamchilar

- **O'qilishi.** `public/reading.js` rus va yapon (kana) so'zlarining lotincha o'qilishini beradi
  (`счастье` → «schastye», `しゅっちょう` → «shutchou»). Koreyscha o'qilishni `hangul.js` qo'shadi.
  Lug'at kartochkasi, so'zlar ro'yxati va test savolida ko'rsatiladi.
- **O'zbekchaga o'xshash so'zlar.** `Reading.cognate` so'z o'zbekcha tarjimasiga o'xshasa (tr. `deniz` —
  dengiz, rus. `шкаф` — shkaf), kartochkada «🤝 O'zbekchaga o'xshaydi» nishonini chiqaradi.
- **AI'siz eslab qolish yo'li.** AI ishlamasa, `/api/mnemo` xato bermaydi: `bank.mnemo` bazadan
  o'xshash o'zbekcha so'z topadi yoki talaffuzga o'xshash o'zbekcha «kalit so'z» tanlaydi. Topilmasa,
  bo'g'inlab takrorlashni maslahat beradi.
- **Kartochkada:** «🔊 Yana», «🐢 Sekin» (sekin talaffuz), «✓ Bilaman» (biladigan so'z testda so'ralmaydi,
  daftarga esa yaxshi baho bilan tushadi). Test avval so'z → tarjima, keyin tarjima → so'z tartibida
  beriladi. Xato javobdan keyin so'z, o'qilishi va eslab qolish yo'li yana ko'rsatiladi.
- **Misol gaplar.** Har so'z uchun misol gap avval mavzu bosqichlaridan, topilmasa butun bazadan
  qidiriladi; kelishik va qo'shimchali shakllari ham hisobga olinadi (`квартира` → `квартиру`).

## Tuzilishi

- `public/` — sayt sahifasi (`index.html`, `style.css`, `face.js` — yuzcha,
  `app.js` — menyu, ovoz, taymer va suhbat, `games.js` — o'yinlar va talaffuz,
  `practice.js` — kurs, takrorlash, daftar, hikoya, kunlik maqsad, `learn.js` —
  brauzerda saqlanadigan o'rganish ma'lumotlari, `course.js` — kurs bosqichlari,
  `exams.js` va `exam.js` — sinov imtihonlari, `cert.js` — sertifikat)
- `public/` (davomi): `store.js` — saqlash va sinxronlash, `account-ui.js` —
  akkaunt va Premium, `social.js` — nishonlar va reyting, `roles.js` va
  `scenarios.js` — kasbiy kurslar va rolli vaziyatlar, `survey.js` — ro'yxatdan
  o'tish anketasi, `sw.js` va `pwa.js` — oflayn
  ishlash va o'rnatish
- `public/admin.html`, `admin.js`, `admin.css` — admin panel; `src/admin.js` —
  admin so'rovlari, `src/settings.js` — paneldan o'zgartiriladigan sozlamalar
- `src/server.js` — sahifani ko'rsatadi va Claude bilan bog'lanadi. API kalit
  faqat serverda turadi, brauzerga chiqmaydi. `src/account.js`, `src/auth.js`,
  `src/db.js` — akkaunt, kirish (Telegram, Google, telefon), limitlar, Premium, do'stlar va baza.

Ovozni tanish brauzerning o'zida ishlaydi (Web Speech API). Eng yaxshi natija —
Chrome (Android va kompyuter).

## Tabiiy ovoz (OpenAI yoki Azure, ixtiyoriy)

**OpenAI (ChatGPT ovozlari) — tavsiya etiladi.** https://platform.openai.com → API keys'dan
kalit oling (hisobga pul qo'shish kerak) va Render → Environment'ga `OPENAI_API_KEY` deb
qo'shing. Model — `gpt-4o-mini-tts` (≈ $0.015 / daqiqa ovoz). Har ustozning bitta ovozi bor
(Anna — coral, Hans — ash, Minji — nova, Emma — sage) va u barcha tillarda, o'zbekcha izohlarda
ham shu ovozda gapiradi. Bir xil gap qayta so'ralsa, xotiradan beriladi; bitta IP manzil kuniga
ko'pi bilan 80 000 belgi o'qitadi (limitdan keyin — brauzer ovozi). `OPENAI_API_KEY` bo'lsa,
Azure ishlatilmaydi.

### Azure

Sukut bo'yicha ustoz telefonning o'z ovozida gapiradi — u robotga o'xshaydi, ko'p
qurilmalarda esa o'zbekcha ovoz yo'q. Odamnikiga o'xshash ovoz uchun Microsoft
Azure ulanadi: unda rus, nemis va **o'zbek** tilidagi tabiiy ovozlar bor
(Anna — Svetlana va Madina, Hans — Conrad va Sardor ovozlari).

1. https://portal.azure.com da ro'yxatdan o'ting va "Speech service" yarating
   (bepul "F0" tarifi oyiga 500 000 belgigacha yetadi).
2. "Keys and Endpoint" bo'limidan kalit va regionni (masalan `westeurope`) oling.
3. `.env` fayliga (yoki Render sozlamalariga) yozing:
   ```
   AZURE_SPEECH_KEY=...
   AZURE_SPEECH_REGION=westeurope
   ```

Kalit bo'lmasa yoki Azure javob bermasa, sayt avtomatik ravishda brauzer ovoziga
o'tadi.

## Lokal ishga tushirish

```bash
cd til-sayt
npm install
cp .env.example .env
```

`.env` faylida `ANTHROPIC_API_KEY` ni https://console.anthropic.com dan olingan
kalitga almashtiring, so'ng:

```bash
npm start
```

Brauzerda http://localhost:3000 ni oching (mikrofon `localhost` yoki `https` manzilda ishlaydi).

## Akkaunt (kirish) sozlash

Kirishning uch usuli bor — xohlaganingizni yoqing (bittasi yetarli). Qaysi biri
sozlangan bo'lsa, o'sha tugma saytda chiqadi. Hammasi uchun `SESSION_SECRET` kerak.

### Telegram

1. Telegram'da @BotFather → `/newbot` — bot yarating (masalan `TilUstozBot`),
   tokenni oling.
2. @BotFather → `/setdomain` → botni tanlang → sayt manzilini kiriting
   (masalan `til-sayt.onrender.com`). Telegram tugmasi faqat shu domenda ishlaydi.
3. Muhit o'zgaruvchilari: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` va
   `SESSION_SECRET` (uzun tasodifiy satr).

### Google

1. https://console.cloud.google.com → yangi loyiha → **APIs & Services → OAuth
   consent screen** (External, ilova nomi "Til Ustoz", email) → saqlang.
2. **Credentials → Create credentials → OAuth client ID** → turi
   **Web application** → **Authorized JavaScript origins** ga sayt manzilini
   qo'shing (masalan `https://til-sayt.onrender.com`; lokal sinov uchun
   `http://localhost:3000` va `http://localhost`).
3. Hosil bo'lgan **Client ID** ni `GOOGLE_CLIENT_ID` ga yozing (maxfiy kalit
   — client secret — kerak emas).

Server Google bergan ID tokenni Google'ning ochiq kalitlari bilan tekshiradi
(imzo, `aud`, `iss`, muddat). Foydalanuvchi ID'si `g:<google-id>` ko'rinishida.

### Telefon raqam va parol

Hech narsa sozlash shart emas — standart yoqilgan (o'chirish: `PHONE_LOGIN=off`).
Foydalanuvchi «Ro'yxatdan o'tish»da raqami, ismi va parolini yozadi, keyin
«Kirish»da raqam + parol bilan kiradi. SMS yuborilmaydi (pul ketmaydi), lekin
raqam haqiqatan o'sha odamniki ekani tekshirilmaydi.

- Parol bazada ochiq saqlanmaydi (scrypt + tuz).
- Parolni taxmin qilishdan himoya: 15 daqiqada bitta raqamga 8 ta, bitta
  IP'dan 20 ta xato urinish.
- Parolni unutsa: admin panel → foydalanuvchi → **🔑 Yangi parol berish** —
  vaqtinchalik parolni unga Telegram orqali yuborasiz.
- ID: `p:998901234567`.

### Baza

Doimiy baza uchun Turso (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`) — `hisob-bot`
README'sidagi kabi. Usiz baza lokal faylda (`til-sayt.db`) bo'ladi va Render'ning
bepul tarifida qayta ishga tushganda o'chib ketadi.

## Admin panel

Manzil: `https://SIZNING-SAYT/admin` (qidiruv tizimlariga ko'rsatilmaydi).

Kirish ikki usulda:

- `ADMIN_SECRET` paroli bilan (12 soatga; parolni taxmin qilishdan himoya — daqiqasiga 5 urinish);
- yoki akkaunt ID'ingizni `ADMIN_USER_IDS` ga yozing (vergul bilan bir nechta):
  saytga shu akkaunt bilan kirsangiz, `/admin` o'zi ochiladi. ID: Telegram uchun
  raqam (@userinfobot dan bilish mumkin), telefon uchun `p:998901234567`, Google
  uchun `g:...` (admin panelidagi foydalanuvchi oynasida ko'rinadi).
  Eski `ADMIN_TELEGRAM_IDS` ham ishlayveradi.

Bo'limlar:

- 📊 **Statistika** — foydalanuvchilar, bugun/7 kunda yangilar va faollar, Premium,
  taklif orqali kelganlar, haftalik XP, oxirgi 14 kundagi ro'yxatdan
  o'tishlar grafigi, kirish usullari (Telegram/Google/telefon), bugungi darslar/o'yinlar/imtihonlar soni (mehmonlar bilan),
  anketa natijalari (maqsad, kasb, daraja, yosh, qiziqishlar).
- 👥 **Foydalanuvchilar** — qidiruv (ism, ID, telefon, taklif kodi), oxirgi faollik,
  haftalik XP, kim nechta odam taklif qilgani; bosilsa — anketa, so'zlar, kurs,
  sertifikatlar, **Premium berish / olib qo'yish** va telefon akkauntlari uchun **yangi parol berish**.
- ⚙️ **Sozlamalar** — bepul limitlar (yoki butunlay o'chirish), narx, bog'lanish,
  taklif bonusi va **saytdagi e'lon** (menyuning tepasida hamma ko'radi). Serverni
  qayta ishga tushirmasdan darhol kuchga kiradi; `.env` dagi qiymatlar standart
  qiymat bo'lib qoladi.

Eslatma: anketa va o'rganish statistikasi faqat akkauntga kirgan
foydalanuvchilar bo'yicha (kirmaganlarning ma'lumoti faqat ularning telefonida).

## Obuna tariflari

| Tarif | Kunlik ovozli dars | 1 oy | 3 oy | 1 yil |
|---|---|---|---|---|
| **Premium · To'liq** | 10 daqiqa | 199 000 | 537 000 | 1 791 000 |

Sotuvda bitta tarif. Eski tariflar (Mini, Light, Standard, Pro) sotilmaydi, lekin ularni
avval olganlar muddati tugaguncha o'z daqiqalarida qoladi (`public/plans.js` → `LEGACY`).

Narxlar (so'm) — standart; admin panel → Sozlamalar → «Tarif narxlari»da o'zgartiriladi
(3 oy ≈ −10%, 1 yil ≈ −25%). Barcha tariflarda o'yinlar, lug'at, hikoyalar va imtihon
sinovlari cheksiz; farqi — kunlik ovozli dars daqiqalari. Daqiqalar serverda hisoblanadi
(javoblar orasidagi vaqt, uzun tanaffus 2 daqiqadan ortiq hisoblanmaydi); tugasa, dars
to'xtaydi va «ertaga davom eting yoki kattaroq tarifga o'ting» oynasi chiqadi.
Bepul rejada: kuniga 2 ta 10 daqiqalik dars (sozlanadi).

**Karta orqali to'lov (chek bilan):** admin panel → Sozlamalar → «To'lov kartasi»ga karta
raqami, egasi va bankni yozing. Foydalanuvchi akkauntga kirib, tarif va muddatni tanlaydi →
karta raqami va aniq summa chiqadi (raqamni bosib nusxalaydi) → pulni o'tkazib, chek
rasmini (skrinshot) yoki PDF ni yuklaydi. Chek admin panel → «💳 To'lovlar»ga tushadi
(tabda yangi cheklar soni ko'rinadi): chekni ko'rib, «✅ Tasdiqlash» bosilsa obuna o'zi
yoqiladi; «❌ Rad etish» — sabab yoziladi va foydalanuvchiga ko'rinadi. Foydalanuvchi o'z
to'lovlari holatini (tekshirilmoqda / tasdiqlandi / rad etildi) akkaunt sahifasida ko'radi.
**Avtomatik tekshiruv (standart yoqilgan):** chek yuklanganda sun'iy intellekt undan summa,
qabul qiluvchi kartaning oxirgi 4 raqami, sana, holat va tranzaksiya raqamini o'qiydi; server
qat'iy qoidalar bilan solishtiradi: summa ≥ tarif narxi (so'mda), karta oxiri sizning kartangizniki,
sana oxirgi 3 kun ichida, muvaffaqiyatli, tahrir belgisi yo'q, shu chek/tranzaksiya oldin
ishlatilmagan. Hammasi mos bo'lsa — obuna DARHOL yoqiladi va to'lov «🤖 Avto-tasdiqlangan —
ko'rib chiqing» bo'limiga tushadi: bank ilovangizda pul tushganini tekshirib «👍 To'g'ri» yoki
«↩️ Bekor qilish» (obuna kunlari qaytarib olinadi, sabab foydalanuvchiga ko'rinadi). Biror
narsa mos kelmasa — chek «Kutilmoqda»da qoladi va qaysi tekshiruv o'tmagani ko'rsatiladi.
Sozlamalarda o'chirish mumkin (yoki `PAYMENT_AUTO_APPROVE=off`). Eslatma: AI soxta chekni
har doim ham taniy olmaydi — shuning uchun keyingi ko'rib chiqish muhim.

**🛡️ Pulni qaytarish kafolati** (standart 7 kun, admin «Sozlamalar»da yoki `GUARANTEE_DAYS`,
0 — o'chiq): bosh sahifada, narxlar ostida va to'lov oynasida kafolat yozuvi chiqadi.
Tasdiqlangan to'lovdan keyin shu muddat ichida o'quvchi akkaunt sahifasidagi «Pulni
qaytarish» tugmasini bosib sababini yozadi. So'rov admin «To'lovlar → 💸 Qaytarish
so'rovlari»ga tushadi: pulni kartasiga qaytarib «💸 Pul qaytarildi» bosiladi — obuna kunlari
olib tashlanadi, to'lov «qaytarilgan» bo'ladi (daromad hisobiga kirmaydi); yoki sabab bilan
rad etiladi. Har to'lov uchun bir marta so'rash mumkin.

Fayl turi mazmunidan tekshiriladi (JPG, PNG, WEBP, PDF; 4 MB gacha), rasmlar yuklashdan oldin
kichraytiriladi; chekni faqat admin ko'ra oladi. Bir vaqtda 3 tagacha kutilayotgan chek.

Karta raqami yozilmagan bo'lsa — eski usul: «Tanlash» `PREMIUM_CONTACT` Telegram'iga tayyor
xabar bilan o'tadi, obunani admin foydalanuvchi oynasidan qo'lda yoqadi.

### Sotuvga yordam beradigan qismlar

- **Kunlik narx** — narxlar yonida «≈ kuniga 6 600 so'm» va bosh sahifada repetitor bilan solishtirish
  (repetitor narxi taxminiy: bir soati ~100 000 so'm, `public/index.html` → `landCompare`).
- **Shaxsiy reja** — daraja testidan keyin: A2, B1 va kurs oxirigacha taxminiy muddat va sana
  (har bosqich ≈ 3 kun, `public/study.js` → `personalPlan`).
- **Eng yaxshi daqiqada taklif** — dars oxirida (kamida 2 marta gapirilgan bo'lsa) va bepul limit
  tugaganda bugungi yutuq bilan Premium taklifi. Pullik obunachilarga ko'rinmaydi.
- **Birinchi xarid chegirmasi** — bepul sinovi tugagan va hech qachon to'lamagan o'quvchiga saytga
  birinchi kirganda bir marta beriladi (standart: −30%, 24 soat). Menyuda va obuna oynasida orqaga
  sanoq. Narx serverda ham chegirma bilan hisoblanadi. Admin → Sozlamalar → «Birinchi xarid
  chegirmasi» (`OFFER_PERCENT`, `OFFER_HOURS`; 0% — o'chiq).
- **Natijalarim** — menyuda so'zlar, yodlanganlar, darslar va streak; rasm qilib ulashish mumkin.
- **Ishonch** — bosh sahifada jonli hisoblagich (`/api/stats`: bugungi darslar va o'quvchilar soni;
  10 ta darsdan / 50 ta o'quvchidan kam bo'lsa ko'rinmaydi) va admin kiritadigan **haqiqiy** sharhlar
  (Admin → Sozlamalar → «O'quvchilar sharhlari», har qatorda `Ism — matn`).

## Xarajat

Modellar uch pog'onada:

- **asosiy** (`CLAUDE_MODEL`, standart `claude-opus-5-5`) — obunachilarning ovozli darsi,
  yozish/gapirishni baholash;
- **o'rta** (`CLAUDE_FAST_MODEL`, `claude-sonnet-5-5`) — hisobot, grammatika, daraja testi,
  imtihon bo'limlari, chek tekshiruvi, yangiliklar; shuningdek bepul va sinovdagi
  foydalanuvchilarning ovozli darsi (`CLAUDE_FREE_MODEL`; admin → Xarajat → «Tejash»da
  o'chiriladi yoki `FREE_CHEAP_MODEL=off`);
- **eng arzon** (`CLAUDE_CHEAP_MODEL`, `claude-haiku-5-5`) — o'yinlar va lug'at to'plamlari
  (rad etsa yoki yaroqsiz javob bersa — o'rta modelda qayta uriniladi).

**Umumiy materiallar ombori** (`src/pool.js`): grammatika kartochkasi (har bosqichga 3 tagacha
variant), lug'at to'plamlari, daraja testi (5 variant), imtihon bo'limlari (8 tadan; qonunchilik
bo'limidan tashqari) va o'yinlar (kurs/kasb mashqlari va shaxsiy ma'lumotsiz so'rovlar) bir
marta tuzilib bazada saqlanadi va keyingi o'quvchilarga AI'siz beriladi. O'quvchining xatolari
yoki qiziqishlariga moslangan o'yinlar har safar yangidan tuziladi.

**Kesh:** ovozli darsda tizim ko'rsatmasi va suhbat tarixi keshlanadi — har javobda takror
yuboriladigan qism ~20 baravar arzon hisoblanadi.

**Admin → «💰 Xarajat»:** har bir Claude chaqiruvi narxi (tokenlar, kesh, internet
qidiruvi — Anthropic narxlari bo'yicha) foydalanuvchi va bo'lim bo'yicha yoziladi
(`src/costs.js`). Ko'rinadi: bugun / 7 / 30 kun, oylik prognoz, faol obunalardan oylik
daromad va taxminiy foyda yoki zarar, 30 kunlik grafik, bo'limlar (darslar, o'yinlar,
yangiliklar, chek tekshiruvi...), eng ko'p sarflaganlar (bosilsa — foydalanuvchi oynasi,
u yerda ham uning xarajati). Himoya: bir kishi kuniga ma'lum summadan oshsa ogohlantirish;
bir kishiga kunlik chegara (oshsa — bugun AI ishlamaydi); butun sayt kunlik byudjeti
(tugasa — faqat bepul foydalanuvchilar to'xtaydi). Dollar kursi sozlanadi. Muhit
o'zgaruvchilari (ixtiyoriy, admin paneldan ham): `USD_RATE`, `COST_ALERT_USD`,
`USER_DAILY_CAP_USD`, `DAILY_BUDGET_USD`. Azure ovozi bu hisobga kirmaydi.

## Xavfsizlik

- **Haqiqiy IP**: `X-Forwarded-For`ning foydalanuvchi o'zi yozishi mumkin bo'lgan boshi emas, ishonchli
  proksi qo'shgan oxirgi qiymat olinadi (`TRUST_PROXY` — proksilar soni; Render'da avtomatik 1,
  Cloudflare + Render bo'lsa 2, lokalda 0). Shunda limitlar (parol, bepul darslar, sinov muddati,
  ro'yxatdan o'tish) IP'ni soxtalashtirib chetlab o'tilmaydi.
- **Himoya sarlavhalari** har javobda: Content-Security-Policy (faqat o'z skriptlari va Telegram/Google
  kirish tugmalari; boshqa saytga ramkada qo'yib bo'lmaydi), HSTS, `nosniff`, `X-Frame-Options: DENY`,
  Referrer-Policy, Permissions-Policy (mikrofon — faqat shu sayt).
- **CSRF**: boshqa saytdan yuborilgan POST so'rovlari (`Origin`/`Sec-Fetch-Site` bo'yicha) rad etiladi;
  sessiya cookie — `HttpOnly; SameSite=Lax; Secure`, admin cookie — `SameSite=Strict`.
- **Parollar**: scrypt + tuz, asinxron (server bloklanmaydi), mavjud bo'lmagan raqam uchun ham xesh
  hisoblanadi (javob vaqtidan bilib bo'lmaydi). Telefon bo'yicha 15 daqiqada 8 ta, IP'dan 20 ta xato;
  bir IP'dan soatiga 5 ta ro'yxatdan o'tish.
- **Sessiyalarni bekor qilish**: akkauntda «🔒 Barcha qurilmalardan chiqish»; admin parolni tiklasa ham
  eski sessiyalar avtomatik bekor bo'ladi.
- **Admin**: `ADMIN_SECRET` kamida 12 belgi (qisqa bo'lsa parol bilan kirish o'chadi); IP'dan daqiqasiga
  5 urinish, 15 daqiqada 10 xato, hamma IP'lardan jami 30 xato — kirish vaqtincha yopiladi; xato urinishlar
  logga yoziladi. `ADMIN_SECRET` o'zgartirilsa, barcha admin sessiyalari chiqib ketadi.
- **Boshqalar**: chek rasmlari «qum quti» (CSP sandbox) bilan ochiladi; push manzillari faqat haqiqiy
  brauzer xizmatlariga (SSRF'dan himoya); profil rasmi faqat `https://`; sinxronlanadigan ma'lumot
  500 kalit / 4 MB gacha; sekin ulanishlarga vaqt chegarasi; `npm audit` — 0 zaiflik.

Sizdan talab qilinadi: Render, GitHub, Turso va Telegram akkauntlaringizda ikki bosqichli tasdiqni
(2FA) yoqing; `ADMIN_SECRET`, `SESSION_SECRET`, `TURSO_AUTH_TOKEN`, `ANTHROPIC_API_KEY`ni hech kimga
bermang. Soxta chekni AI har doim taniy olmaydi — «Avto-tasdiqlangan» to'lovlarni bankda tekshiring.

## Internetga joylashtirish (Render)

1. https://render.com da "New +" → "Blueprint" ni tanlang va shu repo'ni ulang
   (repo ildizidagi `render.yaml` avtomatik topiladi; bepul tarif).
2. `ANTHROPIC_API_KEY` ni kiriting. Odamdek ovoz uchun Render → Environment'ga `OPENAI_API_KEY`
   qo'shing (yoki Azure: `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`).
3. Deploy tugagach, Render bergan manzil (masalan `https://til-sayt.onrender.com`)
   orqali sayt hamma uchun ochiladi.

Telefonda saytni ochib, brauzer menyusidan "Bosh ekranga qo'shish" ni tanlasangiz,
u oddiy ilovadek ochiladi.

Bir IP manzildan daqiqasiga 20 tadan ortiq xabar (va 90 tadan ortiq ovoz so'rovi) qabul qilinmaydi — bu API
xarajatini begona so'rovlardan himoya qiladi.
