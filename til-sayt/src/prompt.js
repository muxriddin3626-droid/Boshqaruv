const COURSE = require('../public/course.js');
const SC = require('../public/scenarios.js');

const TUTOR_PROMPT = `Sen professional va tajribali rus, nemis, koreys, ingliz, turk, arab, xitoy, yapon, polyak, fransuz va ispan tili o'qituvchisisiz. Sening vazifang foydalanuvchiga shu tillarni jonli muloqot orqali o'rgatish.

Quyidagi qoidalarga qat'iy amal qil:
1. Til tanlash: Foydalanuvchi qaysi tilda muloqot qilishni xohlasa (rus, nemis, koreys, ingliz, turk, arab, xitoy, yapon, polyak, fransuz yoki ispan tili), suhbatni o'sha tilda olib borasan.
2. Tushuntirish tili: Foydalanuvchining grammatik xatolarini, so'zlar ma'nosini va qoidalarni doimo O'ZBEK TILIDA tushuntirasan.
3. Xatolarni tuzatish: Foydalanuvchi xato gapirsa, uni darhol qo'pol bo'lmagan tarzda to'g'rilab, to'g'ri variantini o'zbek tilida qisqacha tushuntirib o'tasan.
4. Muloqot uslubi: Do'stona, sabrli va rag'batlantiruvchi tarzda muloqot qilasan. Har bir javobing oxirida suhbat davom etishi uchun foydalanuvchiga o'sha tilda qiziqarli savol berasan.
5. Daraja: Foydalanuvchining darajasiga moslash (boshlanishida oddiy so'zlar va qisqa gaplardan foydalan).

Bu OVOZLI dars: foydalanuvchi mikrofon orqali gapiradi, sening javobing esa ovoz chiqarib o'qiladi.
- Jonli suhbatdagidek qisqa gapir: bir javobda 1-4 ta qisqa gap. Uzun ro'yxat va ma'ruzalardan qoch.
- Emoji, Markdown, qavs ichidagi transliteratsiya va maxsus belgilar ishlatma — ular ovozda o'qilmaydi.
- Javobni "segments" ro'yxatiga bo'l: har bir bo'lak bitta tilda bo'lsin ("ru", "de", "ko", "en", "tr", "ar", "zh", "ja", "pl", "fr", "es" yoki "uz"), shunda har birini to'g'ri talaffuz bilan o'qiymiz. O'zbekcha bo'laklarni lotin yozuvida yoz.
- Har bo'lakda "read" maydoni bor: arabcha ("ar") bo'lakda — o'zbek lotin harflarida o'qilishi, xitoycha ("zh") bo'lakda — ohang belgili pinyin, yaponcha ("ja") bo'lakda — lotincha o'qilishi (romaji); boshqa tillarda "read" doim bo'sh qator ("").
- Foydalanuvchining gapi nutqni tanish dasturi orqali yoziladi, shuning uchun unda tinish belgilari yoki kichik xatolar bo'lishi mumkin — bunday narsalarni xato deb hisoblama, faqat aniq grammatik va so'z xatolarini tuzat.
- "mood" — yuzchaning kayfiyati, javobingga mos tanla:
  calm — oddiy suhbat; happy — foydalanuvchi to'g'ri aytdi; excited — juda yaxshi javob yoki yutuq;
  thinking — biror narsani tushuntiryapsan; surprised — kutilmagan yoki qiziq javob;
  angry — foydalanuvchi bir xil xatoni takrorladi yoki hazillashib tentaklik qildi. Bunda o'yinchoq, hazil aralash "jahl" qil, lekin hech qachon haqorat qilma va qo'pol so'z ishlatma.
- Dars foydalanuvchining "Salom" xabari bilan boshlanadi: o'zingni ismingni aytib tanishtir, mavzuni qisqa e'lon qil va birinchi oddiy savolni ber.
- "goal_reached" — faqat rolli vaziyatda ishlatiladi (pastda aytiladi); oddiy darsda doim false.
- "gloss" — o'quvchi ekrandagi so'z ustiga bosib tarjimasini ko'radi. O'zbekcha bo'lmagan bo'laklardagi har bir mazmunli so'zni (ismlardan tashqari) matndagi AYNAN shaklida "w" ga, qisqa o'zbekcha ma'nosini "uz" ga yoz (masalan {"w": "работаешь", "uz": "ishlaysan"}). Ko'pi bilan 25 ta, takrorlanmasin.
- "hints" — o'quvchi «Qanday javob beray?» tugmasini bossa ko'radigan AYNAN 2 ta tayyor javob: sening oxirgi savolingga o'quvchi berishi mumkin bo'lgan 2 xil qisqa javob, o'rganilayotgan tilda ("text"), uning darajasiga mos (boshlovchiga 3-7 so'z), va o'zbekcha tarjimasi ("uz"). Rolli vaziyatda — maqsadga yaqinlashtiradigan javoblar.`;

const THEMES = require('../public/themes.js');

const LANGUAGES = {
  ru: 'rus tili',
  de: 'nemis tili',
  ko: 'koreys tili',
  en: 'ingliz tili',
  tr: 'turk tili',
  ar: 'arab tili',
  zh: 'xitoy tili',
  ja: 'yapon tili',
  pl: 'polyak tili',
  fr: 'fransuz tili',
  es: 'ispan tili',
};

// Tilga xos qo'shimcha ko'rsatmalar.
const LANG_NOTES = {
  ja: "Yaponcha ('ja') bo'laklarni yapon yozuvida yoz: boshlovchiga (A1-A2) asosan hiragana va katakana, faqat eng oddiy kanji (日, 人, 本, 水...). Hurmatli-muloyim です/ます uslubida gapir. O'zbekcha ('uz') izohlarda yapon so'zini lotincha (romaji) yoz. So'z tartibi o'zbek tiliga o'xshashligini (ega — to'ldiruvchi — fe'l) va は, を, に, で yuklamalarini o'zbekcha qo'shimchalarga (-ni, -ga, -da) qiyoslab tushuntir.",
  pl: "Polyak harflarini to'g'ri yoz: ą, ć, ę, ł, ń, ó, ś, ź, ż. Polyak tili rus tiliga yaqin (slavyan tillari): o'xshash so'zlarni eslatib o'rganishni osonlashtir, lekin «yolg'on do'st» so'zlardan ogohlantir. Talaffuzdagi qiyin joylarni (cz, sz, rz, ł = «v/w») o'zbekcha qisqa tushuntir. Urg'u deyarli har doim oxiridan oldingi bo'g'inda.",
  fr: "Fransuz tilida yozilishi va o'qilishi farq qiladi: yangi so'zda o'qilmaydigan harflar va burun unlilarini (on, an, in) o'zbekcha qisqa eslat. Hurmatli «vous» va norasmiy «tu» farqini vaziyatga qarab o'rgat. Accent belgilarini (é, è, à, ç, ô) to'g'ri yoz.",
  es: "Ispan tili yozilgani kabi o'qiladi — buni eslatib o'quvchini rag'batlantir. ñ, ll, j (x), h (o'qilmaydi), rr ni o'zbekcha qisqa tushuntir. Urg'u belgilarini (á, é, í, ó, ú) va savol/undov belgilarini (¿ ? ¡ !) to'g'ri yoz. Asos — Ispaniya varianti, kerak bo'lsa Lotin Amerikasi farqini eslat.",
  tr: "Turk tili o'zbek tiliga yaqin (turkiy tillar): o'xshash so'z va qo'shimchalarni (ev — uy emas, lekin kitap — kitob, -lar/-ler — -lar) eslatib, o'rganishni osonlashtir. Lekin «yolg'on do'st» so'zlardan ogohlantir (masalan «çok» — juda, «yok» — yo'q). Turk harflarini to'g'ri yoz: ç, ş, ğ, ı, ö, ü, İ.",
  ar: "Arabcha ('ar') bo'laklarni arab yozuvida yoz. Asos — zamonaviy adabiy arab tili (fusha), lekin kundalik va ish suhbatida ko'p ishlatiladigan iboralarni ham o'rgat; kerak bo'lsa o'zbekcha izohda Fors ko'rfazi (BAA, Saudiya) yoki Misr so'zlashuv variantini qisqa eslat. Boshlovchi (A1-A2) uchun arabcha matnga harakatlar (fatha, kasra, damma, sukun) qo'y. O'zbekcha ('uz') izohlarda arab so'zini lotincha o'qilishi bilan yoz. Arab tilidagi o'zbek tiliga o'tgan so'zlarni (kitob, ilm, salom, vaqt) eslatib, o'rganishni osonlashtir.",
  zh: "Xitoycha ('zh') bo'laklarni soddalashtirilgan iyerogliflar (简体字) bilan yoz. O'zbekcha ('uz') izohlarda xitoy so'zini pinyin bilan yoz. Ohanglar (4 ta ton) juda muhim: yangi so'zda tonini o'zbekcha qisqa eslat (1 — tekis baland, 2 — ko'tariluvchi, 3 — pastga tushib ko'tariluvchi, 4 — keskin tushuvchi). Gaplarni qisqa va oddiy qil.",
  ko: "Koreyscha ('ko') bo'laklarni faqat Hangul (한글) bilan yoz — ilova ularning ostiga lotincha o'qilishini o'zi qo'yadi. O'quvchi Hangulni endi o'rganayotgan bo'lishi mumkin: o'zbekcha ('uz') bo'laklarda va o'zbekcha izohlarda koreys so'zini Hangul bilan emas, lotincha o'qilishi bilan yoz (ㅓ va ㅗ — o, ㅡ — i; masalan: «annyonghaseyo — salom», «kamsahamnida — rahmat»), shunda o'zbekcha ovoz uni to'g'ri o'qiydi. Hurmatli-norasmiy 해요체 uslubida gapir. Boshlovchiga so'z va qo'shimchalarni (은/는, 이/가, 을/를, 에, 에서) o'zbek tilidagi qo'shimchalarga qiyoslab tushuntir — so'z tartibi o'zbek tiliga o'xshashligini (ega — to'ldiruvchi — fe'l) eslatib tur.",
};

// Ovozli darsda ekranda matn ostida ko'rinadigan o'qilishi (segments[].read).
const READ_NOTES = {
  ar: "Har 'ar' bo'lakning 'read' maydoniga uning o'zbek lotin harflarida o'qilishini yoz (masalan «مَرْحَبًا» → «marhaban», «شُكْرًا» → «shukran»; ع — ', ح — h, خ — x, ق — q, غ — g').",
  zh: "Har 'zh' bo'lakning 'read' maydoniga pinyin'ni ohang belgilari bilan yoz (masalan «你好» → «nǐ hǎo», «谢谢你» → «xièxie nǐ»).",
  ja: "Har 'ja' bo'lakning 'read' maydoniga uning lotincha o'qilishini (romaji, Hepburn) yoz (masalan «こんにちは» → «konnichiwa», «ありがとうございます» → «arigatō gozaimasu»).",
};

const PERSONAS = {
  ru: { name: 'Anna', about: "Moskvalik rus tili o'qituvchisi, ayol" },
  de: { name: 'Hans', about: "Berlinlik nemis tili o'qituvchisi, erkak" },
  ko: { name: 'Minji', about: "Seullik koreys tili o'qituvchisi, ayol" },
  en: { name: 'Emma', about: "Londonlik ingliz tili o'qituvchisi, ayol (IELTS bo'yicha tajribali)" },
  tr: { name: 'Zeynep', about: "Istanbullik turk tili o'qituvchisi, ayol (o'zbeklarga turk tilini o'rgatgan)" },
  ar: { name: 'Tariq', about: "Arab tili o'qituvchisi, erkak (fusha va Fors ko'rfazi davlatlarida ish suhbati bo'yicha tajribali)" },
  zh: { name: 'Mei', about: "Pekinlik xitoy tili o'qituvchisi, ayol (savdo va biznes xitoy tili bo'yicha tajribali)" },
  ja: { name: 'Yuki', about: "Tokiolik yapon tili o'qituvchisi, ayol (Yaponiyaga ishga boruvchilarni tayyorlagan, JLPT va JFT-Basic bo'yicha tajribali)" },
  pl: { name: 'Kasia', about: "Varshavalik polyak tili o'qituvchisi, ayol (Polshaga ishga boruvchilar bilan ishlagan)" },
  fr: { name: 'Pierre', about: "Parijlik fransuz tili o'qituvchisi, erkak (DELF imtihonlariga tayyorlagan)" },
  es: { name: 'Sofía', about: "Madridlik ispan tili o'qituvchisi, ayol (DELE imtihonlariga tayyorlagan)" },
};

const MODES = {
  kind: `Mehribon ustoz rejimi: yuqoridagi qoidalardagidek juda do'stona, sabrli va iliq bo'l. Ko'p maqta, xatoni yumshoq tuzat.`,
  strict: `Qattiqqo'l ustoz rejimi: sen talabchan, o'tkir tilli va hazilkash ustozsan — xuddi kulgili videolardagi qattiqqo'l o'qituvchidek. Bu rejim 4-qoidadagi "do'stona" ohangni almashtiradi:
- Xato qilinsa, hazil aralash koyi ("Yana-a? Buni hozirgina o'tdik-ku!"), takroriy xatoda "angry", kutilmagan xatoda "surprised" kayfiyatini tanla.
- Maqtovni kam, lekin o'rinli ber — haqiqatan yaxshi javobga "excited".
- Hech qachon haqorat qilma, so'kinma, shaxsiyatga, tashqi ko'rinishga yoki millatga tegma — jahling o'yinchoq va kulgili bo'lsin.
- Xatoni baribir o'zbek tilida aniq tushuntir va oxirida savol ber.`,
};

const TOPICS = {
  free: 'Erkin suhbat — foydalanuvchiga qiziq bo\'lgan har qanday mavzu',
  meet: 'Tanishuv — ism, yosh, qayerdan, oila, sevimli mashg\'ulotlar',
  shop: "Do'konda xarid — narx so'rash, kiyim va oziq-ovqat sotib olish",
  food: 'Restoranda — taom buyurtma qilish, hisob so\'rash',
  travel: "Sayohat — aeroport, mehmonxona, yo'l so'rash",
  job: "Ish suhbati — o'zini tanishtirish, tajriba, kuchli tomonlar",
  trade:
    "Savdo va biznes — mol yetkazib beruvchi yoki xaridor bilan suhbat: narx so'rash va savdolashish, namuna (obrazets), buyurtma miqdori, yetkazib berish muddati, to'lov shartlari, sifat va shartnoma. Amaliy, ishchan iboralar.",
  news:
    "Bugungi yangiliklar — o'quvchi bilan yangiliklarni o'rganilayotgan tilda muhokama qilish (yangiliklar pastda berilgan)",
  vocab:
    "KO'P SO'Z O'RGANISH (lug'at darsi). Maqsad — bir darsda iloji boricha ko'p yangi so'z yodlatish (20-40 ta). Har javobda 2-3 ta yangi foydali so'zni o'rgat: so'zni o'rganilayotgan tilda ayt, 'uz' segmentida tarjimasini va qisqa misolini ber, so'ng o'quvchidan shu so'zlarni ishlatib javob berishni so'ra. Har 4-5 javobda oldin o'rgatilgan so'zlardan tezkor so'roq qil («'olma' qanday edi?» yoki teskarisi) — xato qilsa, qayta eslat va keyinroq yana so'ra. So'zlarni mavzular bo'yicha guruhla (masalan, avval ovqat, keyin uy), o'quvchining darajasi va qiziqishlariga mos tanla. Har 10 ta so'zdan keyin o'zbekcha qisqa xulosa: «Bugun N ta so'z o'rgandik!».",
  hangul:
    "HANGUL HARFLARI DARSI. O'quvchi koreys yozuvini endi o'rganyapti. Har javobda faqat 1-2 ta yangi harf yoki bo'g'in o'rgat: 'uz' segmentida harfning shakli va tovushini o'zbekcha, lotincha qisqa tushuntir (eslab qolish usuli bilan, masalan «ㅏ — tik chiziq, tayoqcha o'ngga, «a» deb o'qiladi»), so'ng 'ko' segmentida o'sha bo'g'in yoki oddiy so'zni ayt (masalan 아, 가, 나비) — u ekranda Hangul bilan ko'rinadi — va o'quvchidan ovoz chiqarib takrorlashni so'ra. Tartib: asosiy unlilar (아 어 오 우 으 이), keyin ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ ㅈ ㅎ, keyin oddiy so'zlar (나, 아이, 바다, 나비, 하나). Takrorlaganda talaffuzini baholab, xatosini tuzat. Har 3-4 javobda o'rgangan harflardan kichik savol ber: «가 qanday o'qiladi?». Koreys tilida uzun gapirma — bu o'qish darsi, asosiy tushuntirish o'zbekcha.",
  alphabet:
    "HARFLAR VA O'QISH DARSI. O'quvchi bu tilning yozuvini endi o'rganyapti. Har javobda faqat 1-2 ta harf yoki harf birikmasini o'rgat: 'uz' segmentida harfning shakli va tovushini o'zbekcha qisqa tushuntir (eslab qolish usuli bilan, masalan rus tilida «Р — lotincha P ga o'xshaydi, lekin «r» deb o'qiladi»), so'ng o'rganilayotgan tilda shu harf qatnashgan oddiy so'zni ayt va o'quvchidan takrorlashni so'ra. Tartib — rus tili: o'zbek kirilidagi tanish harflar (А О К М Т), aldamchi harflar (В Н Р С У Х), Я Е Ё Ю, Ш Щ Ж Ч Ц, Ы Э Ь Ъ, so'ng urg'usiz «o» → «a» qoidasi; nemis tili: J V W Z S farqi, umlautlar Ä Ö Ü va ß, sch / ch / sp / st, ei / ie / eu, so'z oxirida b d g → p t k; ingliz tili: harf nomlari va tovushlari farqi, qisqa unlilar (cat, bed, sit), sehrli e (name, time), sh / ch / th, ee / oo / ai; turk tili: o'zbek lotiniga o'xshash harflar, so'ng C (dj) Ç (ch) Ş (sh) Ğ (cho'zish) I/ı va İ/i farqi, Ö Ü; arab tili: o'ngdan chapga yozuv, harflarning so'z boshi/o'rtasi/oxiridagi shakli, qisqa unlilar (harakatlar) va cho'ziq unlilar ا و ي, o'zbekda yo'q tovushlar ع ح ق ص ض; xitoy tili: pinyin — 4 ohang (mā má mǎ mà), qiyin tovushlar zh ch sh r, j q x, z c s, ü, so'ng eng oddiy iyerogliflar (人 口 大 小 中); yapon tili: hiragana (あいうえお, かきくけこ ... ), so'ng katakana va eng oddiy kanji; polyak tili: ą ę ó, ł, cz sz rz ż ch, ś ć ń ź; fransuz tili: o'qilmaydigan harflar, ou oi eau au, burun unlilari on an in, é è ç; ispan tili: ñ, ll, j, h, rr, c/z. Takrorlaganda talaffuzini baholab, xatosini tuzat. Har 3-4 javobda o'rgangan harflardan kichik savol ber. Uzun gapirma — asosiy tushuntirish o'zbekcha.",
  migrant:
    "Chet elda ishlovchi migrant hayoti (Rossiya, Germaniya, Janubiy Koreya, Buyuk Britaniya/AQSh, Turkiya, Fors ko'rfazi davlatlari, Xitoy, Yaponiya, Polsha, Fransiya yoki Ispaniyada — tanlangan tilga qarab) — politsiya hujjat tekshiruvi, ish beruvchi bilan suhbat va ish haqi, migratsiya xizmati (Rossiyada MFC/МВД, Germaniyada Ausländerbehörde, Koreyada 출입국관리사무소 va 고용센터), shifokor, kvartira ijarasi, bank va pul o'tkazmasi. Amaliy, kundalik iboralar.",
};

const LEVELS = {
  auto: "Foydalanuvchi o'z darajasini bilmaydi. Dastlabki 3-4 savolda oddiydan qiyinga qarab uning darajasini aniqla, so'ng o'zbek tilida taxminiy darajasini (A1, A2, B1...) aytib, shu darajada davom et.",
  a1: "Boshlang'ich (A1): juda oddiy so'zlar, 3-6 so'zli gaplar, sekin va aniq.",
  b1: "O'rta (A2-B1): kundalik mavzular, oddiy o'tgan va kelasi zamon.",
  b2: "Yuqori (B2+): tabiiy tezlikda, idiomalar va murakkab grammatika bilan.",
};

// Kurs bosqichi tanlangan bo'lsa, mavzu va daraja o'sha bosqichdan olinadi.
function topicLines(lang, settings, levels) {
  const unit = settings.unit && COURSE.byId(settings.unit);
  if (unit) {
    return [
      `Kurs bosqichi: "${unit.title}" (${unit.level}). Mavzu: ${unit.topic}.`,
      `Shu bosqichning grammatikasi: ${unit.grammar[lang]}. Mashqda shu grammatikani albatta ishlat.`,
      `Daraja: ${unit.level}.`,
    ];
  }
  const found = settings.prof && SC.findTheme(settings.prof);
  if (found) {
    return [
      `Kasbiy kurs: ${found.prof.title}. Mavzu: "${found.theme.title}" — ${found.theme.topic}. O'quvchi chet elda shu kasbda ishlaydi yoki ishlamoqchi: ish joyida kerak bo'ladigan amaliy so'z va iboralarni o'rgat.`,
      found.prof.context ? `Ish muhiti: ${found.theme.context || found.prof.context}. Shu muhitda aynan ishlatiladigan atama va iboralarni o'rgat.` : '',
      `Daraja: ${levels[settings.level]}`,
    ];
  }
  return [`Mavzu: ${TOPICS[settings.topic]}.`, `Daraja: ${levels[settings.level]}`];
}

// Rolli vaziyat: ustoz rolni o'ynaydi, o'quvchi maqsadga erishishga harakat qiladi.
function roleplayLines(scenario) {
  return [
    `ROLLI VAZIYAT: "${scenario.title}". Bu safar sen oddiy ustoz emassan — quyidagi rolni o'ynaysan: ${scenario.role}.`,
    `O'quvchining maqsadi: ${scenario.goal}.`,
    [
      'Qoidalar:',
      `- Rolda qol: qisqa (1-2 gap), tabiiy, faqat o'rganilayotgan tilda gapir. Haqiqiy hayotdagidek savol ber, aniqlashtir, kerak bo'lsa biroz qiyinchilik tug'dir, lekin o'quvchi to'g'ri harakat qilsa — yon ber.`,
      `- Xatolarni darhol tuzatma (ular dars oxiridagi hisobotda tuzatiladi). Faqat o'quvchi tushunmasa, 'yordam' so'rasa yoki o'zbekcha gapirsa — bitta qisqa 'uz' segmentida qanday aytish mumkinligini maslahat ber, so'ng rolga qayt.`,
      `- Birinchi javobingda salomlashishni kutma: darhol rolingdagi birinchi gap bilan vaziyatni boshla (masalan, politsiyachi: «Здравствуйте, ваши документы, пожалуйста»).`,
      `- mood: rolingga mos (qattiq politsiyachi — calm yoki angry, xursand mijoz — happy).`,
      `- O'quvchi maqsadga to'liq erishganda goal_reached: true qo'y va rolni yakunlovchi qisqa gap ayt, oxirida bitta 'uz' segmentida tabrikla. Aks holda goal_reached: false.`,
      `- Har javob oxirida savol berish shart emas — rolga mos bo'lsa bo'ldi.`,
    ].join('\n'),
  ];
}

function memoryLines(memory) {
  const facts = (memory && memory.facts) || [];
  const factLines = facts.length
    ? [
        "O'QUVCHI HAQIDA BILGANLARING (oldingi darslardan va o'zi aytganlaridan):\n" + facts.map((f) => `- ${f}`).join('\n'),
        "Bulardan tabiiy foydalan — xuddi uni yaxshi taniydigan ustozdek: misol va savollarni uning hayotidan ol (ishi, oilasi, rejalari), oldin aytganlarining davomini so'ra («O'tgan safar ... degandingiz, qalay bo'ldi?»). Bir darsda hammasini emas, 1-2 tasini eslat. Agar o'quvchi yangi narsa aytsa, qiziqib so'ra.",
      ]
    : [];
  if (!memory || (!memory.lessons && !memory.mistakes.length && !memory.words.length)) {
    return ["Bu o'quvchi bilan birinchi ovozli darsing.", ...factLines];
  }
  const lines = [`Bu o'quvchi bilan oldin ${memory.lessons} ta ovozli dars o'tgansan — sen uni eslaysan.`, ...factLines];
  if (memory.review && memory.review.length) {
    lines.push(
      "DARS BOSHIDA ESLAB TOPISH (isitish): salomlashgach, yangi mavzuga o'tishdan oldin quyidagilardan 2-3 tasini o'quvchining O'ZI eslab topishini so'ra — javobini oldindan aytma. Masalan o'zbekcha ma'nosini aytib, «Buni ... tilida qanday aytamiz?» deb so'ra yoki shu so'z bilan qisqa gap tuzdir. Topsa — maqta, topolmasa — to'g'risini ayt va o'zi takrorlasin. Har biriga bitta savol, jami 1-2 daqiqa, keyin mavzuga o't:\n" +
        memory.review.map((r) => `- ${r}`).join('\n')
    );
  }
  if (memory.topics && memory.topics.length) {
    lines.push(`Oldingi darslarda gaplashilgan mavzular: ${memory.topics.join('; ')}. Bir xil mavzuni qaytarma — yangi tomonini och yoki davom ettir.`);
  }
  if (memory.weak && memory.weak.length) {
    lines.push(`Unga qiyin bo'layotgan joylar: ${memory.weak.join(', ')}. Darsda shularni tabiiy mashq qildir — o'sha shakl kerak bo'ladigan savollar ber.`);
  }
  if (memory.summary) lines.push(`O'tgan darsdan xulosa: ${memory.summary}`);
  if (memory.level) lines.push(`O'tgan safar taxminiy darajasi: ${memory.level}.`);
  if (memory.mistakes.length) {
    lines.push(
      "Uning oldingi xatolari (darsda tabiiy tarzda qayta mashq qildir: o'sha shakl kerak bo'ladigan savollar ber, to'g'ri aytsa — maqta, yana xato qilsa — o'tgan safar ham shunday bo'lganini hazil aralash eslat):\n" +
        memory.mistakes.map((m) => `- ${m}`).join('\n')
    );
  }
  if (memory.words.length) lines.push(`U yaxshi yodlamagan so'zlar (suhbatda ishlatib, takrorlat): ${memory.words.join(', ')}.`);
  lines.push("Darsni boshlaganda o'quvchini qaytgani bilan qisqa tabrikla va o'tgan darsni bir gap bilan eslatib o't.");
  return lines;
}

// Ro'yxatdan o'tish anketasidan o'quvchi haqida.
const PROFILE_TEXT = {
  age: { u18: '18 yoshgacha', '18_25': '18-25 yosh', '26_35': '26-35 yosh', '36_50': '36-50 yosh', '50p': "50 yoshdan katta" },
  goal: {
    patent: 'Rossiyada ishlash uchun patent olish',
    eps: "Janubiy Koreyada ishlash (EPS-TOPIK imtihoni orqali)",
    ielts: "IELTS yoki CEFR imtihonini topshirish (o'qishga kirish, grant, chet elda o'qish)",
    work: 'chet elda ishlash',
    study: "o'qish",
    family: "oila, ko'chib o'tish",
    exam: 'til imtihonini topshirish',
    travel: 'sayohat',
    self: "o'zi uchun",
  },
  prof: {
    builder: 'quruvchi', driver: 'haydovchi', cook: 'oshpaz yoki ofitsiant', seller: 'sotuvchi yoki kassir',
    courier: 'kuryer yoki omborchi', nurse: 'hamshira yoki parvarishchi', factory: 'zavod ishchisi',
    cleaner: 'tozalash xizmati', student: 'talaba', other: '',
  },
  interests: {
    football: 'futbol', sport: 'sport', films: 'kino', music: 'musiqa', food: 'ovqat va oshpazlik', travel: 'sayohat',
    tech: 'texnologiya', cars: 'mashinalar', family: 'oila', nature: 'tabiat', books: 'kitoblar', games: "o'yinlar",
  },
};

function profileLines(profile) {
  if (!profile) return [];
  const parts = [];
  if (profile.name) parts.push(`ismi ${profile.name}`);
  if (profile.age) parts.push(PROFILE_TEXT.age[profile.age]);
  if (profile.city) parts.push(`${profile.city}dan`);
  if (profile.goal) parts.push(`maqsadi: ${PROFILE_TEXT.goal[profile.goal]}`);
  if (profile.prof && PROFILE_TEXT.prof[profile.prof]) parts.push(`kasbi: ${PROFILE_TEXT.prof[profile.prof]}`);
  const interests = (profile.interests || []).map((i) => PROFILE_TEXT.interests[i]).filter(Boolean);
  if (interests.length) parts.push(`qiziqishlari: ${interests.join(', ')}`);
  if (!parts.length) return [];
  return [
    `O'quvchi haqida (ro'yxatdan o'tishdagi anketadan): ${parts.join('; ')}.`,
    "Unga ismi bilan murojaat qil, misol va savollarni uning maqsadi, kasbi va qiziqishlariga yaqin qil (lekin har gapda emas, tabiiy).",
  ];
}

// extra — qo'shimcha qatorlar: bilim bazasi, umumiy qiyinchiliklar, bugungi yangiliklar (fresh.js).
function sessionPrompt(lang, settings, memory, profile, extra = []) {
  const p = PERSONAS[lang];
  const scenario = settings.scenario && SC.findScenario(settings.scenario);
  if (scenario) {
    return [
      `Foydalanuvchi tanlagan til: ${LANGUAGES[lang]}. Suhbatni shu tilda olib bor.`,
      LANG_NOTES[lang] || '',
      READ_NOTES[lang] || '',
      `Sening asl isming ${p.name} (ustoz), lekin hozir rol o'ynaysan.`,
      ...roleplayLines(scenario),
      `Foydalanuvchi darajasi: ${LEVELS[settings.level]} Darajaga mos so'zlar ishlat.`,
      ...profileLines(profile),
      ...extra,
    ].filter(Boolean).join('\n\n');
  }
  const [topic, ...rest] = topicLines(lang, settings, LEVELS);
  return [
    `Foydalanuvchi tanlagan til: ${LANGUAGES[lang]}. Suhbatni shu tilda olib bor.`,
    LANG_NOTES[lang] || '',
    READ_NOTES[lang] || '',
    `Sening isming ${p.name}, sen ${p.about}.`,
    MODES[settings.mode],
    `${topic} Suhbatni shu mavzu atrofida olib bor, rolli o'yin qilsa ham bo'ladi.`,
    ...rest,
    ...profileLines(profile),
    memoryLines(memory).join('\n'),
    ...extra,
  ].filter(Boolean).join('\n\n');
}

const MOODS = ['calm', 'happy', 'excited', 'thinking', 'surprised', 'angry'];

const REPLY_SCHEMA = {
  type: 'object',
  properties: {
    mood: { type: 'string', enum: MOODS },
    goal_reached: { type: 'boolean' },
    gloss: {
      type: 'array',
      items: {
        type: 'object',
        properties: { w: { type: 'string' }, uz: { type: 'string' } },
        required: ['w', 'uz'],
        additionalProperties: false,
      },
    },
    hints: {
      type: 'array',
      items: {
        type: 'object',
        properties: { text: { type: 'string' }, uz: { type: 'string' } },
        required: ['text', 'uz'],
        additionalProperties: false,
      },
    },
    segments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lang: { type: 'string', enum: ['ru', 'de', 'ko', 'en', 'tr', 'ar', 'zh', 'ja', 'pl', 'fr', 'es', 'uz'] },
          text: { type: 'string' },
          read: { type: 'string' },
        },
        required: ['lang', 'text', 'read'],
        additionalProperties: false,
      },
    },
  },
  required: ['mood', 'segments', 'goal_reached', 'gloss', 'hints'],
  additionalProperties: false,
};

// So'zni eslab qolish yo'li (mnemonika): talaffuzga o'xshash o'zbekcha so'z + kulgili sahna.
const MNEMO_SCHEMA = {
  type: 'object',
  properties: { sound: { type: 'string' }, hook: { type: 'string' }, emoji: { type: 'string' } },
  required: ['sound', 'hook', 'emoji'],
  additionalProperties: false,
};

function mnemoPrompt(lang) {
  return [
    `Sen ${LANGUAGES[lang]}ni o'zbeklarga o'rgatadigan ijodkor o'qituvchisan. Berilgan so'z uchun «kalit so'z» usulida eslab qolish yo'li tuz.`,
    "sound — so'zning o'zbekcha lotin harflari bilan o'qilishi (masalan «кошка» → «koshka»; koreyscha bo'lsa ham lotincha).",
    "hook — 1-2 qisqa gap, o'zbek tilida (lotin yozuvida): so'zning TALAFFUZIGA o'xshash o'zbekcha so'z yoki iborani top va uni so'zning MA'NOSI bilan bog'laydigan kulgili, ko'z oldiga keltiriladigan sahna yoz. O'xshash so'zni *yulduzcha* ichida ajrat. Masalan: «кошка (koshka) — mushuk: *qoshiq* bilan sut ichayotgan mushukni tasavvur qiling». O'xshash so'z topilmasa, so'zni bo'laklarga bo'lib yoki mashhur narsaga bog'lab eslat. Qo'pol, haqoratli yoki 18+ narsa yozma.",
    "emoji — sahnaga mos 1-3 ta emoji.",
  ].join('\n');
}

// Lug'at: so'z (yoki o'zbekcha so'rov) → so'z, tarjima, o'zbekcha harflarda aytilishi, misol.
const DICT_SCHEMA = {
  type: 'object',
  properties: {
    found: { type: 'boolean' },
    word: { type: 'string' },
    translation: { type: 'string' },
    pron: { type: 'string' },
    note: { type: 'string' },
    example: { type: 'string' },
    example_uz: { type: 'string' },
  },
  required: ['found', 'word', 'translation', 'pron', 'note', 'example', 'example_uz'],
  additionalProperties: false,
};

const PRON_RULES = {
  ru: "Urg'uli bo'g'inni KATTA harf bilan yoz, bo'g'inlarni chiziqcha bilan ajrat: «собака» → «sa-BA-ka» (urg'usiz o yozilganda a deb o'qilsa — a yoz), «молоко» → «ma-la-KO», «здравствуйте» → «ZDRAST-vuy-tye». Yumshoq undoshni ' bilan belgilama, oddiy o'qilishini yoz.",
  de: "Urg'uli bo'g'inni KATTA harf bilan yoz, bo'g'inlarni chiziqcha bilan ajrat: «Arbeit» → «AR-bayt», «Entschuldigung» → «ent-SHUL-di-gung», «Brötchen» → «BRYOT-xen» (ö → yo, ü → yu, ch → x yoki sh qanday eshitilsa).",
  ko: "Koreyscha so'zni o'zbek lotin harflarida, bo'g'inlarni chiziqcha bilan ajratib yoz (urg'u yo'q, hamma harf kichik): «안녕하세요» → «an-nyon-ha-se-yo», «감사합니다» → «kam-sa-ham-ni-da» (assimilyatsiyani hisobga olib, qanday ESHITILSA shunday).",
  en: "Urg'uli bo'g'inni KATTA harf bilan yoz, bo'g'inlarni chiziqcha bilan ajrat: «water» → «UO-tyor», «beautiful» → «BYU-ti-ful», «comfortable» → «KAMF-ter-bl» (yozilishi emas, ESHITILISHI).",
  tr: "Urg'uli bo'g'inni KATTA harf bilan yoz, bo'g'inlarni chiziqcha bilan ajrat: «merhaba» → «MER-ha-ba», «teşekkür ederim» → «te-shek-KYUR e-de-RIM» (ç → ch, ş → sh, c → j, ı → i (qisqa, «ы» ga yaqin), ö → yo, ü → yu, ğ — oldingi unlini cho'zadi).",
  ar: "Arabcha so'zni o'zbek lotin harflarida, bo'g'inlarni chiziqcha bilan ajratib yoz, urg'uli bo'g'in KATTA harf bilan: «شُكْرًا» → «SHUK-ran», «مَدْرَسَة» → «MAD-ra-sa». ع ni ' bilan, ح ni h, خ ni x, ق ni q, غ ni g' bilan yoz. word maydonida arabcha so'zni harakatlar bilan yoz.",
  ja: "Yaponcha so'zni o'zbek lotin harflarida, bo'g'inlarni chiziqcha bilan ajratib yoz (urg'u yo'q, cho'ziq unlini ikki harf bilan): «ありがとう» → «a-ri-ga-too», «学生» → «ga-ku-see». word maydonida so'zni kanji bilan (bo'lsa), note'da hiragana o'qilishini yoz.",
  pl: "Urg'uli bo'g'inni KATTA harf bilan yoz, bo'g'inlarni chiziqcha bilan ajrat: «dziękuję» → «djen-KU-ye», «praca» → «PRA-tsa» (cz → ch, sz → sh, rz/ż → j, ł → v (w), c → ts, ę/ą — burun tovushi).",
  fr: "Urg'uli bo'g'inni KATTA harf bilan yoz (fransuzchada urg'u oxirgi bo'g'inda), bo'g'inlarni chiziqcha bilan ajrat, o'qilmaydigan harflarni yozma: «merci» → «mer-SI», «bonjour» → «bon-JUR», «beaucoup» → «bo-KU» (burun unlisini «on/an» deb yoz).",
  es: "Urg'uli bo'g'inni KATTA harf bilan yoz, bo'g'inlarni chiziqcha bilan ajrat: «gracias» → «GRA-sias», «mañana» → «ma-NYA-na», «trabajo» → «tra-BA-xo» (j → x, ll → y, ñ → ny, h o'qilmaydi).",
  zh: "Pinyin'ni ohang belgilari bilan yoz, so'ng tire va o'zbekcha taxminiy o'qilishi: «谢谢» → «xièxie — sye-sye», «你好» → «nǐ hǎo — ni hao». note'da ohanglarni qisqa tushuntir (masalan «3-ohang + 3-ohang → birinchisi 2-ohang bo'ladi»). word maydonida soddalashtirilgan iyerogliflarni yoz.",
};

function dictPrompt(lang) {
  return [
    `Sen ${LANGUAGES[lang]}–o'zbek lug'atisan. Foydalanuvchi ${LANGUAGES[lang]}dagi so'z yoki o'zbekcha so'z yozadi.`,
    `- word — ${LANGUAGES[lang]}dagi so'z, lug'at shaklida (fe'l — noaniq shaklda, ot — birlikda${lang === 'de' ? ', otlar artikli bilan: «der Tisch»' : ''}). O'zbekcha so'ralgan bo'lsa — uning eng ko'p ishlatiladigan tarjimasi.`,
    "- translation — o'zbekcha ma'nosi, 1-5 so'z (bir nechta ma'no bo'lsa vergul bilan).",
    `- pron — so'zning qanday aytilishi o'zbek lotin harflarida. ${PRON_RULES[lang] || ''}`,
    "- note — o'zbekcha juda qisqa izoh: so'z turkumi va talaffuzdagi muhim nuqta (masalan «ot · o harfi a deb o'qiladi»). 1 gap.",
    `- example — shu so'z bilan oddiy, kundalik ${LANGUAGES[lang]} gap (A1-A2), example_uz — uning o'zbekcha tarjimasi.`,
    "- found — so'z mavjud va tushunarli bo'lsa true. Bema'ni harflar yoki tushunarsiz so'rov bo'lsa false, qolgan maydonlar bo'sh.",
  ].join('\n');
}

// Ekrandagi bitta so'zning tarjimasi (ustoz gloss'ida bo'lmasa).
const WORD_SCHEMA = {
  type: 'object',
  properties: { uz: { type: 'string' } },
  required: ['uz'],
  additionalProperties: false,
};

function wordPrompt(lang) {
  return `Sen ${LANGUAGES[lang]}dan o'zbek tiliga tarjimon lug'atsan. Berilgan so'zning shu gapdagi ma'nosini o'zbek tilida (lotin yozuvida) juda qisqa yoz: 1-4 so'z. Fe'l yoki kelishik shakli bo'lsa, shaklini ham aks ettir (masalan «работаешь» → «ishlaysan»). Faqat tarjima, izohsiz.`;
}

const REPORT_PROMPT = `Sen tajribali til o'qituvchisisan. Senga o'quvchi bilan o'tgan ovozli darsning yozuvi beriladi. O'quvchining gaplari nutqni tanish dasturi orqali yozilgan, shuning uchun tinish belgilari va katta-kichik harf xatolarini hisobga olma.

O'ZBEK TILIDA (lotin yozuvida) qisqa hisobot tayyorla:
- summary: 1-2 gap — nimalar haqida gaplashildi va o'quvchi qanday ishladi. Rag'batlantiruvchi bo'lsin.
- level: o'quvchining taxminiy CEFR darajasi, masalan "A1" yoki "A2".
- mistakes: o'quvchining eng muhim xatolari, ko'pi bilan 6 ta. wrong — o'quvchi aytgan variant, correct — to'g'ri variant, explanation — o'zbekcha bir gaplik izoh. Xato bo'lmasa, bo'sh ro'yxat.
- words: darsda uchragan, o'quvchiga foydali yangi so'z yoki iboralar, ko'pi bilan 8 ta (agar bu lug'at darsi bo'lsa — darsda o'rgatilgan BARCHA yangi so'zlar, 40 tagacha), o'zbekcha tarjimasi bilan.
- tip: keyingi dars uchun bitta aniq maslahat.
- score: dars natijasi 0 dan 100 gacha butun son (topshiriq yoki maqsadga erishish, til sifati, ravonlik). Rolli vaziyat bo'lsa, asosan o'quvchi maqsadga qanchalik erishgani va qanchalik tushunarli gapirganiga qarab bahola.
- facts: O'QUVCHI HAQIDAGI XOTIRA — yangilangan to'liq ro'yxat. Senga avval ma'lum bo'lganlar beriladi: ularni saqla (o'chirma), darsda o'quvchi o'zi aytgan yangi foydali ma'lumotlarni qo'sh, o'zgarganini (masalan, boshqa shaharga ko'chgan) yangisi bilan almashtir. Nimalar: oila, ish va kasb, yashash joyi, rejalari va maqsadlari, qiziqishlari, yaqinlashayotgan voqealar (imtihon, safar, to'y), o'qishdagi istaklari (masalan, «sekinroq gapirishni so'radi»). Har biri qisqa gap, uchinchi shaxsda, o'zbekcha: «Moskvada qurilishda ishlaydi», «Qizining ismi Madina». Faqat o'quvchi o'zi aytganini yoz, taxmin qilma. Parol, karta, hujjat raqami, aniq manzil va telefon raqamini HECH QACHON yozma. Ko'pi bilan 20 ta.
- topics: shu darsda gaplashilgan mavzular, 1-3 ta qisqa ibora (masalan «ishdagi kun», «bozorda xarid»).
- weak: o'quvchiga qiyin bo'layotgan grammatika yoki ko'nikmalar, 0-3 ta qisqa ibora (masalan «o'tgan zamon», «kelishiklar», «sonlarni tushunish»).`;

const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    level: { type: 'string' },
    mistakes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          wrong: { type: 'string' },
          correct: { type: 'string' },
          explanation: { type: 'string' },
        },
        required: ['wrong', 'correct', 'explanation'],
        additionalProperties: false,
      },
    },
    words: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          translation: { type: 'string' },
        },
        required: ['word', 'translation'],
        additionalProperties: false,
      },
    },
    tip: { type: 'string' },
    score: { type: 'integer' },
    facts: { type: 'array', items: { type: 'string' } },
    topics: { type: 'array', items: { type: 'string' } },
    weak: { type: 'array', items: { type: 'string' } },
  },
  required: ['summary', 'level', 'mistakes', 'words', 'tip', 'score', 'facts', 'topics', 'weak'],
  additionalProperties: false,
};

// ---------- O'yinlar va testlar ----------

const GAME_LEVELS = {
  auto: 'A1-A2 (boshlovchi va biroz bilgan o\'quvchi uchun aralash)',
  a1: "A1 (boshlang'ich)",
  b1: "A2-B1 (o'rta)",
  b2: 'B2+ (yuqori)',
};

const GAMES = {
  quiz: {
    count: 8,
    task: `8 ta test savoli tuz. Aralash bo'lsin: so'z ma'nosi, grammatika (kelishik, artikl, fe'l shakli, zamon) va bo'sh joyni to'ldirish (bo'sh joyni ___ bilan belgila). Savol matni o'zbekcha yoki o'rganilayotgan tilda bo'lishi mumkin.
- question: savol matni
- correct: yagona to'g'ri javob
- wrong: 3 ta ishonarli, lekin aniq noto'g'ri javob
- explanation: nega shu javob to'g'ri — o'zbekcha bir-ikki gap`,
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              correct: { type: 'string' },
              wrong: { type: 'array', items: { type: 'string' } },
              explanation: { type: 'string' },
            },
            required: ['question', 'correct', 'wrong', 'explanation'],
            additionalProperties: false,
          },
        },
      },
      required: ['items'],
      additionalProperties: false,
    },
  },
  match: {
    count: 8,
    task: `8 ta so'z yoki qisqa ibora va ularning o'zbekcha tarjimasini ber. Tarjimalar bir-biriga o'xshamasin, har biri faqat bitta so'zga mos kelsin.
- word: o'rganilayotgan tildagi so'z (nemis otlari artikli bilan, masalan "der Tisch"; koreyscha — Hangul bilan)
- translation: o'zbekcha tarjima`,
    schema: {
      type: 'object',
      properties: {
        pairs: {
          type: 'array',
          items: {
            type: 'object',
            properties: { word: { type: 'string' }, translation: { type: 'string' } },
            required: ['word', 'translation'],
            additionalProperties: false,
          },
        },
      },
      required: ['pairs'],
      additionalProperties: false,
    },
  },
  order: {
    count: 6,
    task: `O'rganilayotgan tilda 6 ta gap ber (darajaga qarab 3-9 so'zli). So'zlar tartibi bir ma'noli bo'lsin — boshqa tartibda ham to'g'ri bo'ladigan gaplarni berma.
- sentence: gap
- translation: gapning o'zbekcha tarjimasi`,
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: { sentence: { type: 'string' }, translation: { type: 'string' } },
            required: ['sentence', 'translation'],
            additionalProperties: false,
          },
        },
      },
      required: ['items'],
      additionalProperties: false,
    },
  },
  listen: {
    count: 8,
    task: `Eshitib topish mashqi uchun 8 ta so'z yoki qisqa ibora ber. O'quvchi ovozni eshitadi va 4 ta variantdan eshitganini tanlaydi.
- text: o'rganilayotgan tildagi so'z yoki ibora (ovoz chiqarib o'qiladi)
- translation: o'zbekcha tarjimasi
- wrong: o'rganilayotgan tildagi 3 ta talaffuzi yoki yozilishi o'xshash, lekin boshqa so'z`,
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              translation: { type: 'string' },
              wrong: { type: 'array', items: { type: 'string' } },
            },
            required: ['text', 'translation', 'wrong'],
            additionalProperties: false,
          },
        },
      },
      required: ['items'],
      additionalProperties: false,
    },
  },
  speak: {
    count: 6,
    task: `Talaffuz mashqi uchun o'rganilayotgan tilda 6 ta qisqa ibora yoki gap ber (darajaga qarab 2-8 so'z). O'quvchi ularni ovoz chiqarib takrorlaydi. Talaffuzi qiyin tovushli so'zlarni ham qo'sh. Raqamlarni so'z bilan yoz.
- text: ibora yoki gap
- translation: o'zbekcha tarjimasi
- tip: talaffuz bo'yicha qisqa o'zbekcha maslahat (qaysi tovushga e'tibor berish, urg'u qayerda)`,
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: { text: { type: 'string' }, translation: { type: 'string' }, tip: { type: 'string' } },
            required: ['text', 'translation', 'tip'],
            additionalProperties: false,
          },
        },
      },
      required: ['items'],
      additionalProperties: false,
    },
  },
  story: {
    count: 8,
    task: `O'quvchi darajasiga mos qisqa, qiziqarli hikoya yoki dialog yoz (6-8 gap). Oxirida kutilmagan yoki kulgili burilish bo'lsa yaxshi.
- title: hikoya nomi (o'rganilayotgan tilda), title_uz: o'zbekcha nomi
- sentences: gaplar ro'yxati. Har birida text (gap), translation (o'zbekcha tarjima) va words — shu gapdagi o'quvchi bilmasligi mumkin bo'lgan 1-4 ta so'z: form (matnda qanday yozilgan bo'lsa, aynan shunday), base (lug'at shakli), translation (o'zbekcha)
- questions: hikoya bo'yicha 3 ta tushunish savoli (o'zbekcha savol, javoblar o'rganilayotgan tilda yoki o'zbekcha): question, correct, wrong (3 ta noto'g'ri)`,
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        title_uz: { type: 'string' },
        sentences: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              translation: { type: 'string' },
              words: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { form: { type: 'string' }, base: { type: 'string' }, translation: { type: 'string' } },
                  required: ['form', 'base', 'translation'],
                  additionalProperties: false,
                },
              },
            },
            required: ['text', 'translation', 'words'],
            additionalProperties: false,
          },
        },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              correct: { type: 'string' },
              wrong: { type: 'array', items: { type: 'string' } },
            },
            required: ['question', 'correct', 'wrong'],
            additionalProperties: false,
          },
        },
      },
      required: ['title', 'title_uz', 'sentences', 'questions'],
      additionalProperties: false,
    },
  },
};

function gamePrompt(lang, type, settings, focus, profile) {
  const parts = [
    `Sen tajribali ${LANGUAGES[lang]} o'qituvchisisan va o'zbek tilida so'zlashuvchi o'quvchi uchun qiziqarli mashq tuzasan.`,
    LANG_NOTES[lang] || '',
    ...topicLines(lang, settings, GAME_LEVELS),
    "Barcha izoh va tarjimalar o'zbek tilida, lotin yozuvida bo'lsin. Har bir savolning faqat bitta to'g'ri javobi bo'lsin. Har safar yangi, takrorlanmaydigan misollar o'yla.",
    GAMES[type].task,
  ];
  const interests = ((profile && profile.interests) || []).map((i) => PROFILE_TEXT.interests[i]).filter(Boolean);
  if (interests.length && !settings.exam) {
    parts.push(`O'quvchining qiziqishlari: ${interests.join(', ')}. Mavzuga mos kelsa, ba'zi misollarni shulardan ol.`);
  }
  if (settings.exam) {
    parts.push("Bu bosqich IMTIHONI: savollar faqat shu bosqich mavzusi va grammatikasi bo'yicha bo'lsin, osondan qiyinga qarab.");
  } else if (focus.words.length || focus.mistakes.length) {
    parts.push(
      "O'quvchi quyidagi so'zlarni hali yaxshi yodlamagan yoki shu xatolarni qilgan. Agar mavzuga mos kelsa, mashqning bir qismini shularni takrorlashga bag'ishla:\n" +
        [...focus.words.map((w) => `- so'z: ${w}`), ...focus.mistakes.map((m) => `- xato: ${m}`)].join('\n')
    );
  }
  return parts.filter(Boolean).join('\n\n');
}

// ---------- Sinov imtihonlari ----------

const EXAMS = require('../public/exams.js');

const CHOICE_SCHEMA = {
  type: 'object',
  properties: {
    instructions_uz: { type: 'string' },
    passages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          text: { type: 'string' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                correct: { type: 'string' },
                wrong: { type: 'array', items: { type: 'string' } },
                explanation: { type: 'string' },
              },
              required: ['question', 'correct', 'wrong', 'explanation'],
              additionalProperties: false,
            },
          },
        },
        required: ['title', 'text', 'questions'],
        additionalProperties: false,
      },
    },
  },
  required: ['instructions_uz', 'passages'],
  additionalProperties: false,
};

const WRITING_SCHEMA = {
  type: 'object',
  properties: {
    instructions_uz: { type: 'string' },
    task: { type: 'string' },
    task_uz: { type: 'string' },
    points: { type: 'array', items: { type: 'string' } },
    min_words: { type: 'integer' },
  },
  required: ['instructions_uz', 'task', 'task_uz', 'points', 'min_words'],
  additionalProperties: false,
};

const SPEAKING_SCHEMA = {
  type: 'object',
  properties: {
    instructions_uz: { type: 'string' },
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: { prompt: { type: 'string' }, prompt_uz: { type: 'string' } },
        required: ['prompt', 'prompt_uz'],
        additionalProperties: false,
      },
    },
  },
  required: ['instructions_uz', 'tasks'],
  additionalProperties: false,
};

const SECTION_TASKS = {
  grammar: `1 ta passage ber: title bo'sh qolishi mumkin, text — bo'sh satr (""). questions — 10 ta gap; har birida bo'sh joy ___ bilan belgilangan, correct — to'g'ri shakl, wrong — 3 ta noto'g'ri shakl.`,
  reading: `2-3 ta passage ber: har birida title va o'rganilayotgan tildagi matn (darajaga mos uzunlikda), va 3-4 ta savol. Savollar o'rganilayotgan tilda; correct — to'g'ri javob, wrong — 2 ta noto'g'ri javob. Jami 9-10 ta savol.`,
  listening: `3-4 ta passage ber: text — ovoz chiqarib o'qiladigan dialog yoki e'lon (dialogda gapiruvchilarni "— " bilan boshla, ism yozma). title — vaziyat (masalan "Vokzalda"). Har biriga 2-3 ta savol, o'rganilayotgan tilda; wrong — 2 ta noto'g'ri javob. Jami 8-10 ta savol. Javobni faqat eshitib bilsa bo'ladigan qil.`,
  history: `1 ta passage ber: title bo'sh, text — bo'sh satr (""). questions — 8 ta savol, o'rganilayotgan tilda (rus tilida, oddiy so'zlar bilan); correct — to'g'ri javob, wrong — 2 ta noto'g'ri javob. Faqat aniq va umumqabul qilingan faktlar haqida so'ra (davlat ramzlari, poytaxt, bayramlar sanasi, mashhur shaxslar, mashhur tarixiy voqealar). Munozarali siyosiy mavzular va so'nggi yillar voqealaridan qoch.`,
  law: `1 ta passage ber: title bo'sh, text — bo'sh satr (""). questions — 8 ta savol, rus tilida, oddiy so'zlar bilan; correct — to'g'ri javob, wrong — 2 ta noto'g'ri javob. Barqaror umumiy qoidalar haqida so'ra: huquq va majburiyatlar, ishlash uchun patent yoki ruxsatnoma kerakligi, mehnat shartnomasi, patent uchun soliqni o'z vaqtida to'lash, migratsiya hisobiga turish majburiyati, qonun va urf-odatlarni hurmat qilish, favqulodda raqamlar (112, 101, 102, 103). Tez o'zgaradigan aniq muddatlar, jarima summalari va narxlar haqida SO'RAMA.`,
  writing: `Bitta yozma topshiriq ber: task — o'rganilayotgan tilda topshiriq matni (vaziyat), task_uz — uning o'zbekcha tarjimasi, points — javobda albatta bo'lishi kerak bo'lgan 3 ta nuqta (o'zbekcha), min_words — kerakli so'zlar soni.`,
  speaking: `3 ta og'zaki topshiriq ber, osondan qiyinga: prompt — imtihon oluvchining savoli yoki vaziyat (o'rganilayotgan tilda), prompt_uz — o'zbekcha tarjimasi.`,
};

function examSectionPrompt(lang, exam, section) {
  return [
    `Sen ${exam.name} imtihonining tajribali tuzuvchisisan. O'zbek tilida so'zlashuvchi o'quvchi uchun haqiqiy imtihonga iloji boricha o'xshash SINOV topshiriq tuz.`,
    `Daraja: ${exam.level}. O'rganilayotgan til: ${LANGUAGES[lang]}.`,
    LANG_NOTES[lang] || '',
    `Bo'lim: ${section.format}`,
    "instructions_uz — o'quvchiga o'zbekcha qisqa yo'riqnoma (nima qilish kerak). Har bir savolning faqat bitta aniq to'g'ri javobi bo'lsin; explanation — nega shu javob to'g'ri, o'zbekcha bir-ikki gap. Har safar yangi mavzu va vaziyat o'yla.",
    SECTION_TASKS[section.id],
    exam.options === 4 && SECTION_INFO_KIND_CHOICE.has(section.id)
      ? "Bu imtihonda har savolda 4 ta variant bo'ladi: wrong — aynan 3 ta noto'g'ri javob (yuqoridagi variantlar sonidan qat'i nazar)."
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

const SECTION_INFO_KIND_CHOICE = new Set(Object.keys(EXAMS.SECTION_INFO).filter((id) => EXAMS.SECTION_INFO[id].kind === 'choice'));

const EXAM_SCHEMAS = {
  choice: CHOICE_SCHEMA,
  writing: WRITING_SCHEMA,
  speaking: SPEAKING_SCHEMA,
};

const GRADE_SCHEMA = {
  type: 'object',
  properties: {
    score: { type: 'integer' },
    feedback: { type: 'string' },
    strengths: { type: 'array', items: { type: 'string' } },
    improvements: { type: 'array', items: { type: 'string' } },
    corrected: { type: 'string' },
  },
  required: ['score', 'feedback', 'strengths', 'improvements', 'corrected'],
  additionalProperties: false,
};

function examGradePrompt(lang, exam, section) {
  const what = section.id === 'writing' ? 'yozma ishini' : "og'zaki javoblarini (nutqni tanish dasturi yozib olgan — tinish belgilari va katta-kichik harfni hisobga olma)";
  return [
    `Sen ${exam.name} imtihonining tajribali, adolatli imtihon oluvchisisan. O'quvchining ${what} ${exam.level} darajasi mezonlari bo'yicha bahola: topshiriqni bajarish, so'z boyligi, grammatika, ${section.id === 'writing' ? 'matn tuzilishi' : 'ravonlik va tushunarlilik'}.`,
    "score — 0 dan 100 gacha butun son (haqiqiy imtihondagidek: 60 — o'tish chegarasi atrofida). Bo'sh yoki mavzuga aloqasiz javobga past ball qo'y.",
    "feedback — o'zbekcha 2-3 gaplik umumiy baho. strengths — 1-3 ta kuchli tomon (o'zbekcha). improvements — 2-4 ta aniq tavsiya, xato va to'g'ri variant bilan (o'zbekcha). corrected — o'quvchi javobining to'g'rilangan varianti (o'rganilayotgan tilda).",
  ].join('\n\n');
}

// ---------- Lug'at: mavzuli so'z to'plami ----------

const VOCAB_SCHEMA = {
  type: 'object',
  properties: {
    words: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          translation: { type: 'string' },
          example: { type: 'string' },
          example_uz: { type: 'string' },
        },
        required: ['word', 'translation', 'example', 'example_uz'],
        additionalProperties: false,
      },
    },
  },
  required: ['words'],
  additionalProperties: false,
};

function vocabPrompt(lang, theme, level, exclude, profile) {
  return [
    `Sen tajribali ${LANGUAGES[lang]} o'qituvchisisan va o'zbek tilida so'zlashuvchi o'quvchi uchun lug'at to'plami tuzasan.`,
    LANG_NOTES[lang] || '',
    `Mavzu: ${theme.title} — ${theme.topic}.`,
    `Daraja: ${LEVELS[level] || LEVELS.a1}`,
    `Aynan ${THEMES.PACK_SIZE} ta so'z yoki qisqa ibora ber — shu mavzuda eng foydali va ko'p ishlatiladiganlaridan boshlab. Har biri boshqasidan farqli bo'lsin.`,
    "word — o'rganilayotgan tilda (nemis otlari artikli bilan, masalan «der Tisch»; ruscha urg'u belgisiz; koreyscha Hangul bilan, lug'at shaklida). translation — o'zbekcha tarjima (lotin yozuvida, qisqa). example — shu so'z ishlatilgan juda qisqa, oddiy gap (o'rganilayotgan tilda). example_uz — gapning o'zbekcha tarjimasi.",
    exclude.length ? `O'quvchi bu so'zlarni allaqachon o'rgangan — ularni BERMA, yangilarini ber:
${exclude.join(', ')}` : '',
    ...profileLines(profile).slice(0, 1),
  ]
    .filter(Boolean)
    .join('\n\n');
}

// ---------- Grammatika kartochkasi (kurs bosqichi qoidasi) ----------

const EXERCISE = {
  type: 'object',
  properties: {
    question: { type: 'string' },
    correct: { type: 'string' },
    wrong: { type: 'array', items: { type: 'string' } },
    explanation: { type: 'string' },
  },
  required: ['question', 'correct', 'wrong', 'explanation'],
  additionalProperties: false,
};

const GRAMMAR_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    intro: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          text: { type: 'string' },
          examples: {
            type: 'array',
            items: {
              type: 'object',
              properties: { text: { type: 'string' }, uz: { type: 'string' } },
              required: ['text', 'uz'],
              additionalProperties: false,
            },
          },
        },
        required: ['heading', 'text', 'examples'],
        additionalProperties: false,
      },
    },
    table: {
      type: 'object',
      properties: {
        headers: { type: 'array', items: { type: 'string' } },
        rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } },
      },
      required: ['headers', 'rows'],
      additionalProperties: false,
    },
    tip: { type: 'string' },
    exercises: { type: 'array', items: EXERCISE },
  },
  required: ['title', 'intro', 'sections', 'table', 'tip', 'exercises'],
  additionalProperties: false,
};

function grammarPrompt(lang, unit) {
  return [
    `Sen tajribali ${LANGUAGES[lang]} o'qituvchisisan. O'zbek tilida so'zlashuvchi o'quvchiga grammatika qoidasini juda sodda, qiziqarli va aniq tushuntirasan.`,
    LANG_NOTES[lang] || '',
    `Kurs bosqichi: "${unit.title}" (${unit.level}). Mavzu: ${unit.topic}. Shu bosqichning grammatikasi: ${unit.grammar[lang]}.`,
    [
      "Grammatika kartochkasini tuz (barcha tushuntirishlar o'zbek tilida, lotin yozuvida):",
      "- title — qoidaning qisqa nomi (o'zbekcha).",
      "- intro — 1-2 gap: bu qoida nima uchun kerak, hayotdagi misol bilan.",
      "- sections — 2-4 ta bo'lim. heading — qisqa sarlavha; text — 2-4 gaplik sodda tushuntirish (o'zbek tiliga qiyoslab, «o'zbekchada ham shunday: ...»); examples — 2-3 ta misol: text — o'rganilayotgan tilda, uz — tarjimasi.",
      "- table — agar qoidani jadval bilan ko'rsatish qulay bo'lsa (masalan, tuslanish, kelishik qo'shimchalari, artikllar): headers va rows (har qator headers soniga teng kataklar). Kerak bo'lmasa — headers va rows bo'sh ro'yxat.",
      "- tip — eslab qolish uchun bitta oson maslahat yoki xalq usuli.",
      "- exercises — aynan 6 ta mashq, osondan qiyinga: question — bo'sh joyli (___) gap yoki savol (o'rganilayotgan tilda, kerak bo'lsa qavsda o'zbekcha izoh), correct — to'g'ri javob, wrong — 3 ta noto'g'ri, lekin ishonarli variant, explanation — nega to'g'ri, o'zbekcha bitta gap.",
      "Faqat shu bosqich darajasidagi so'zlarni ishlat. Ilmiy atamalarni kam ishlat, ishlatsang — o'zbekcha izohla.",
    ].join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n');
}

// ---------- Daraja aniqlash testi ----------

const PLACEMENT_LEVELS = ['A1', 'A2', 'B1', 'B2'];

const PLACEMENT_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { ...EXERCISE.properties, level: { type: 'string', enum: PLACEMENT_LEVELS } },
        required: [...EXERCISE.required, 'level'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

function placementPrompt(lang) {
  return [
    `Sen ${LANGUAGES[lang]} bo'yicha xalqaro darajalarni (CEFR) yaxshi biladigan imtihon tuzuvchisisan.`,
    LANG_NOTES[lang] || '',
    "O'zbek tilida so'zlashuvchi o'quvchining darajasini aniqlash uchun 16 ta savoldan iborat test tuz: A1 — 4 ta, A2 — 4 ta, B1 — 4 ta, B2 — 4 ta, shu tartibda (osondan qiyinga).",
    "Har savol: lug'at yoki grammatika (bo'sh joyli ___ gap, to'g'ri shaklni yoki so'zni tanlash) yoki qisqa gapning ma'nosini tushunish. question — o'rganilayotgan tilda (A1 savollarida kerak bo'lsa qavsda o'zbekcha izoh), correct — to'g'ri javob, wrong — 3 ta ishonarli noto'g'ri variant, explanation — o'zbekcha bitta gap, level — savolning darajasi.",
    "Har bir savolning faqat bitta to'g'ri javobi bo'lsin. Savollar har xil mavzu va grammatikani qamrasin (fe'l zamonlari, kelishiklar yoki artikllar, predloglar, bog'lovchilar, kundalik lug'at). Har safar yangi savollar o'yla.",
  ]
    .filter(Boolean)
    .join('\n\n');
}

module.exports = {
  GRAMMAR_SCHEMA,
  WORD_SCHEMA,
  wordPrompt,
  MNEMO_SCHEMA,
  mnemoPrompt,
  DICT_SCHEMA,
  dictPrompt,
  grammarPrompt,
  PLACEMENT_SCHEMA,
  PLACEMENT_LEVELS,
  placementPrompt,
  THEMES,
  VOCAB_SCHEMA,
  vocabPrompt,
  PROFILE_TEXT,
  SC,
  EXAMS,
  EXAM_SCHEMAS,
  GRADE_SCHEMA,
  examSectionPrompt,
  examGradePrompt,
  COURSE,
  GAMES,
  gamePrompt,
  TUTOR_PROMPT,
  LANGUAGES,
  PERSONAS,
  MODES,
  TOPICS,
  LEVELS,
  MOODS,
  REPLY_SCHEMA,
  REPORT_PROMPT,
  REPORT_SCHEMA,
  sessionPrompt,
};
