// Kasbiy kurslar va rolli vaziyatlar. Bu fayl ham brauzerda, ham serverda ishlatiladi.
// Har kasbda 4 ta mavzu; har mavzuda o'z rolli vaziyati bor.
(function (root) {
  const COUNTRY = "o'rganilayotgan til mamlakatida (rus tili bo'lsa — Rossiyada, nemis tili bo'lsa — Germaniyada, koreys tili bo'lsa — Janubiy Koreyada, ingliz tili bo'lsa — Buyuk Britaniyada)";

  const PROFESSIONS = [
    {
      id: 'builder',
      icon: '👷',
      title: 'Quruvchi',
      themes: [
        { id: 'tools', title: 'Asboblar va materiallar', topic: "qurilish asboblari (bolg'a, drel, arra, narvon), materiallar (g'isht, sement, taxta), o'lchov birliklari", role: "brigadirsan, yangi ishchidan kerakli asbob va materiallarni olib kelishni so'raysan", goal: "brigadir so'ragan 3 ta asbob yoki materialni tushunib, borligini yoki yo'qligini aytish va qayerdan olishni so'rash" },
        { id: 'safety', title: 'Xavfsizlik texnikasi', topic: "kaska, xavfsizlik kamari, qo'lqop, ehtiyot bo'l, xavfli, taqiqlangan, jarohat", role: "xavfsizlik bo'yicha muhandissan, ishchini kaskasiz ko'rib qolding", goal: "xatoni tan olish, qoidalarni tushunganini aytish va jarohat bo'lsa nima qilishni so'rash" },
        { id: 'boss', title: 'Brigadir bilan suhbat', topic: "ish vazifasi, ish vaqti, tanaffus, smena, kechikish, ruxsat so'rash", role: "brigadirsan, ishchi ertaga ishga kela olmasligini aytmoqchi", goal: "nima uchun kela olmasligini tushuntirish va ruxsat olish yoki boshqa kunga kelishib olish" },
        { id: 'salary', title: 'Ish haqi va hujjatlar', topic: "ish haqi, avans, shartnoma, patent, soatlik to'lov, qo'shimcha ish", role: "kompaniya hisobchisisan, ishchi oyligi to'liq to'lanmaganini aytmoqda", goal: "qancha pul kam to'langanini va qaysi kunlar ishlaganini tushuntirib, qachon to'lanishini aniqlab olish" },
      ],
    },
    {
      id: 'driver',
      icon: '🚕',
      title: 'Haydovchi (taksi, yuk)',
      themes: [
        { id: 'city', title: "Shahar va yo'llar", topic: "manzil, ko'cha, chorraha, burilish, to'g'ri, chapga, o'ngga, tirbandlik", role: "taksi yo'lovchisisan, manzilni og'zaki tushuntirasan va yo'lda fikringni o'zgartirasan", goal: "manzilni aniqlashtirish, yo'lni tasdiqlash va yangi manzilga borishni kelishib olish" },
        { id: 'passenger', title: "Yo'lovchi bilan muloqot", topic: "salomlashish, narx, to'lov (naqd, karta), kutish, yuk, xayrlashish", role: "yo'lovchisan, narxdan norozisan va karta bilan to'lamoqchisan", goal: "narxni tushuntirish, to'lov usulini kelishish va muloyim xayrlashish" },
        { id: 'police', title: "YPX (DPS/Polizei) tekshiruvi", topic: "haydovchilik guvohnomasi, texpasport, sug'urta, tezlik, jarima", role: "yo'l harakati politsiyachisisan, mashinani to'xtatding", goal: "hujjatlarni ko'rsatish, nima uchun to'xtatilganini tushunish va muloyim javob berish" },
        { id: 'car', title: 'Mashina va texnik xizmat', topic: "g'ildirak, yoqilg'i, moy, tormoz, buzildi, ustaxona, ehtiyot qism", role: "avtoustaxona ustasisan, haydovchi mashinasidagi muammoni tushuntirmoqda", goal: "muammoni tasvirlash, narx va qachon tayyor bo'lishini so'rash" },
      ],
    },
    {
      id: 'cook',
      icon: '👨‍🍳',
      title: 'Oshpaz va ofitsiant',
      themes: [
        { id: 'kitchen', title: 'Oshxona so\'zlari', topic: "mahsulotlar, idishlar, pishirish usullari (qovurish, qaynatish), ziravorlar", role: "bosh oshpazsan, yordamchiga buyurtma uchun nima tayyorlashni aytasan", goal: "topshiriqni tushunish, kerakli mahsulot yetishmasa aytish va aniqlashtiruvchi savol berish" },
        { id: 'order', title: 'Buyurtma qabul qilish', topic: "menyu, buyurtma, ichimlik, hisob, choychaqa, tavsiya qilish", role: "restoran mijozisan, menyu haqida savol berasan va buyurtma berasan", goal: "salomlashish, taom tavsiya qilish, buyurtmani to'g'ri yozib olish va takrorlab tasdiqlash" },
        { id: 'complaint', title: 'Mijoz shikoyati', topic: "sovuq, sho'r, kech qoldi, uzr, almashtirish, chegirma", role: "noroziy mijozsan, taoming sovuq va kech keldi", goal: "uzr so'rash, muammoni hal qilish yo'lini taklif qilish va mijozni tinchlantirish" },
        { id: 'hygiene', title: 'Gigiyena va qoidalar', topic: "qo'l yuvish, forma, yaroqlilik muddati, muzlatkich, tozalik", role: "sanitariya tekshiruvchisisan, oshxonani tekshirmoqdasan", goal: "savollarga javob berish va qoidalarga qanday rioya qilinishini tushuntirish" },
      ],
    },
    {
      id: 'seller',
      icon: '🛒',
      title: 'Sotuvchi va kassir',
      themes: [
        { id: 'goods', title: 'Mahsulot va narx', topic: "mahsulot turlari, narx, chegirma, aksiya, o'lcham, rang", role: "xaridorsan, kerakli mahsulotni qidirmoqdasan va narxini so'raysan", goal: "mahsulot qayerdaligini aytish, narx va chegirmani tushuntirish" },
        { id: 'cashier', title: 'Kassada', topic: "to'lov, naqd, karta, qaytim, chek, paket, keshbek", role: "kassadagi xaridorsan, kartang o'tmayapti", goal: "muammoni tushuntirish, boshqa to'lov usulini taklif qilish va xaridni yakunlash" },
        { id: 'return', title: 'Qaytarish va almashtirish', topic: "nuqson, qaytarish, almashtirish, chek, kafolat", role: "xaridorsan, kecha olgan narsang buzuq chiqdi va pulingni qaytarmoqchisan", goal: "chekni so'rash, qoidani tushuntirish va almashtirish yoki qaytarishni rasmiylashtirish" },
        { id: 'stock', title: 'Ombor va tovar qabul qilish', topic: "yetkazib berish, qutilar, soni, hisob-faktura, yetishmaydi, imzo", role: "yetkazib beruvchi haydovchisan, tovarni topshirmoqdasan", goal: "tovar sonini tekshirish, yetishmovchilikni aytish va hujjatga imzo qo'yishni kelishish" },
      ],
    },
    {
      id: 'courier',
      icon: '📦',
      title: 'Kuryer va omborchi',
      themes: [
        { id: 'address', title: 'Manzil va yetkazish', topic: "manzil, kirish (podyezd), qavat, domofon, kod, kech qolish", role: "buyurtma bergan mijozsan, kuryer uyingni topa olmayapti va telefon qilmoqda", goal: "telefonda manzilni aniqlash va buyurtmani topshirish vaqtini kelishish" },
        { id: 'client', title: 'Mijozga topshirish', topic: "buyurtma raqami, to'lov, imzo, shikastlangan quti, baho berish", role: "mijozsan, qutini ochib ichidagi narsa shikastlanganini ko'rding", goal: "vaziyatni tushuntirish, nima qilish kerakligini aytish va muloyim yakunlash" },
        { id: 'warehouse', title: 'Omborda ishlash', topic: "javon, qator, yuklash, tushirish, skaner, inventarizatsiya, og'ir", role: "ombor mudirisan, ishchiga qaysi tovarlarni qayerga qo'yishni aytasan", goal: "topshiriqni tushunish, aniqlashtirish va bajarilganini xabar qilish" },
        { id: 'shift', title: 'Smena va ish jadvali', topic: "smena, kunduzgi, tungi, dam olish kuni, almashish, ortiqcha soat", role: "menejersan, ishchi smenani almashtirmoqchi", goal: "qaysi smenani nima uchun almashtirmoqchi ekanini tushuntirib, kelishib olish" },
      ],
    },
    {
      id: 'nurse',
      icon: '🧑‍⚕️',
      title: 'Hamshira va parvarishchi',
      themes: [
        { id: 'body', title: "Tana va kasalliklar", topic: "tana a'zolari, og'riq, harorat, bosim, dori, allergiya", role: "bemorsan, o'zingni yomon his qilyapsan", goal: "qayeri og'riyotganini so'rash, harorat va bosimni o'lchashni aytish va shifokorni chaqirishni tushuntirish" },
        { id: 'care', title: 'Keksalarni parvarish qilish', topic: "ovqatlantirish, dori ichish vaqti, yurish, cho'milish, yordam", role: "parvarishdagi keksa odamsan, dori ichishni xohlamaysan", goal: "muloyimlik bilan nima uchun dori kerakligini tushuntirish va ichishga ko'ndirish" },
        { id: 'family', title: 'Qarindoshlar bilan suhbat', topic: "ahvoli, yaxshilandi, tashrif vaqti, tavsiya, xavotir", role: "bemorning qizisan, onangning ahvolini so'raysan", goal: "ahvolni oddiy so'zlarda tushuntirish va tashrif vaqtini aytish" },
        { id: 'emergency', title: 'Shoshilinch holat', topic: "tez yordam, 112, hushidan ketdi, nafas, qon, manzil", role: "tez yordam dispetcherisan, qo'ng'iroqni qabul qilmoqdasan", goal: "nima bo'lganini, manzilni va bemor ahvolini aniq aytish" },
      ],
    },
    {
      id: 'factory',
      icon: '🏭',
      title: 'Zavod ishchisi',
      themes: [
        { id: 'machines', title: 'Stanok va jihozlar', topic: "stanok, tugma, yoqish, o'chirish, sozlash, buzildi, ehtiyot bo'l", role: "usta (master)san, yangi ishchiga stanokni qanday ishlatishni ko'rsatasan", goal: "ko'rsatmalarni tushunish, takrorlab tasdiqlash va tushunmaganini so'rash" },
        { id: 'quality', title: 'Sifat nazorati', topic: "brak, nuqson, o'lcham, tekshirish, qayta ishlash, norma", role: "sifat nazoratchisisan, ishchining mahsulotida nuqson topding", goal: "nuqson sababini tushuntirish va qanday tuzatishni kelishish" },
        { id: 'shift', title: 'Smena va norma', topic: "smena, norma, reja, tanaffus, ortiqcha ish, bonus", role: "smena boshlig'isan, ishchi normani bajarmadi", goal: "sababini tushuntirish va keyingi smenada qanday bajarishini aytish" },
        { id: 'injury', title: 'Jarohat va kasallik varaqasi', topic: "jarohat, birinchi yordam, shifokor, kasallik varaqasi (bolnichniy/Krankmeldung)", role: "kadrlar bo'limi xodimisan, ishchi kasal bo'lib ishga kelolmasligini aytmoqda", goal: "nima bo'lganini tushuntirish va qanday hujjat kerakligini so'rash" },
      ],
    },
    {
      id: 'cleaner',
      icon: '🧹',
      title: 'Tozalash va xizmat ko\'rsatish',
      themes: [
        { id: 'supplies', title: 'Tozalash vositalari', topic: "chang yutgich, latta, chelak, yuvish vositasi, qo'lqop, axlat", role: "xo'jayinsan, tozalovchiga qaysi xonani qanday tozalashni aytasan", goal: "topshiriqni tushunish va kerakli vositalar yetishmasa aytish" },
        { id: 'hotel', title: 'Mehmonxonada', topic: "xona, choyshab, sochiq, mini-bar, mehmon, bezovta qilmang", role: "mehmonxona mehmonisan, xonangdagi muammo haqida aytasan", goal: "muammoni tushunish, uzr so'rash va qachon hal qilinishini aytish" },
        { id: 'schedule', title: 'Ish jadvali va kalitlar', topic: "kalit, signalizatsiya, ish vaqti, kech qolish, ogohlantirish", role: "ofis menejerisan, kalit va ish vaqti haqida kelishasan", goal: "ish vaqtini va kalitni qayerdan olishni aniqlashtirish" },
        { id: 'pay', title: "To'lov va shartnoma", topic: "soatlik to'lov, shartnoma, bayram kunlari, qo'shimcha ish", role: "ish beruvchisan, tozalovchi ish haqini oshirishni so'ramoqda", goal: "nima uchun ko'proq to'lov kerakligini muloyim asoslab, kelishib olish" },
      ],
    },
  ];

  // Maxsus yo'nalishlar: faqat bitta til uchun (langs) va o'z ish muhiti (context) bilan.
  const SPECIAL = [
    {
      id: 'eps',
      icon: '🇰🇷',
      title: 'EPS-TOPIK: Koreyada ishlash',
      desc: "Zavod, qurilish, qishloq xo'jaligi atamalari va ish beruvchi bilan suhbat",
      langs: ['ko'],
      context: "Janubiy Koreyada, EPS (고용허가제) orqali kelgan chet ellik ishchi ishlaydigan joyda",
      themes: [
        { id: 'factory', title: 'Zavod (제조업) atamalari', topic: "공장, 기계, 작업복, 안전모, 장갑, 불량, 포장, 운반, 잔업, 야간 근무, 작업 지시 («이거 저기로 옮기세요»), xavfsizlik belgilari (위험, 금연, 출입 금지, 비상구)", role: "공장 반장san (smena boshlig'i), yangi chet ellik ishchiga birinchi kun ish va xavfsizlik qoidalarini tushuntirasan", goal: "반장 ko'rsatmalarini tushunib takrorlash, tushunmagan joyini «다시 한번 말씀해 주세요» deb so'rash va xavfsizlik belgilarini to'g'ri aytish" },
        { id: 'build', title: 'Qurilish (건설업) maydonida', topic: "건설 현장, 벽돌, 시멘트, 철근, 비계, 사다리, 망치, 드릴, 들다/내리다, 조심하세요, 안전벨트", role: "건설 현장 팀장san, ishchiga materiallarni olib kelish va balandlikda ishlash qoidasini aytasan", goal: "kerakli asbob va materiallarni tushunish, xavfli vaziyatni («위험해요!») aytish va yordam so'rash" },
        { id: 'farm', title: "Qishloq va baliq xo'jaligi (농축산업·어업)", topic: "비닐하우스, 수확, 농약, 사료, 축사, 소/돼지/닭, 그물, 배, 출항, 날씨, 숙소", role: "농장 사장님san (ferma egasi), ishchiga bugungi ishni va yotoqxona qoidalarini aytasan", goal: "kunlik vazifani tushunish, ish vaqti va dam olish kunini so'rash, kasal bo'lsa qanday aytishni bilish" },
        { id: 'interview', title: 'Ish beruvchi bilan suhbat (면접)', topic: "자기소개, 나이, 고향, 가족, 경력, 기술, 건강, 힘든 일, 잔업 가능해요, 열심히 하겠습니다, 기숙사, 월급", role: "Koreya kompaniyasi 사장님san, EPS orqali kelayotgan nomzodni (video yoki shaxsan) tanlov suhbatidan o'tkazasan: o'zini tanishtirish, tajriba, sog'liq, og'ir ishga va qo'shimcha ishga tayyorligi haqida so'raysan", goal: "o'zini koreyscha tanishtirish, tajribasi va ko'nikmasini aytish, savollarga hurmat bilan (존댓말) javob berish va ishga tayyorligini ko'rsatish" },
        { id: 'rights', title: 'Ish haqi, kasallik va huquqlar', topic: "월급, 월급명세서, 최저임금, 퇴직금, 병원, 아파요, 다쳤어요, 산재, 사업장 변경, 외국인력상담센터 (1644-0644)", role: "회사 사무실 직원san, ishchi oyligi kam kelgani va qo'li jarohatlangani haqida aytmoqda", goal: "muammoni aniq aytish (qancha kam, qachondan), shifokorga borish uchun ruxsat so'rash va yordam markazi raqamini bilish" },
      ],
    },
    {
      id: 'it',
      icon: '💻',
      title: 'IT mutaxassislar uchun',
      desc: "Xalqaro kompaniyada intervyu, daily standup, code review",
      langs: ['en'],
      context: "xalqaro IT kompaniyasida (AQSh/Yevropa jamoasi, ko'pincha masofaviy ishlash)",
      themes: [
        { id: 'hr', title: 'HR va behavioral intervyu', topic: "Tell me about yourself, strengths and weaknesses, STAR method (Situation, Task, Action, Result), conflict with a teammate, why this company, salary expectations, notice period, remote/relocation", role: "xalqaro kompaniyaning recruiter'isan, dasturchi nomzod bilan 20 daqiqalik screening call o'tkazasan va behavioral savollar berasan", goal: "o'zini 1 daqiqada tanishtirish, kamida bitta savolga STAR usulida javob berish va maosh kutilmasini aniq aytish" },
        { id: 'tech', title: 'Texnik intervyu', topic: "explain your approach, think out loud, time and space complexity, trade-offs, edge cases, scalability, database, API design, «Could you clarify...?», «Let me walk you through...»", role: "senior engineer'san, nomzodga oddiy algoritm yoki system design masalasini berib, yechimini ovoz chiqarib tushuntirishni so'raysan", goal: "masalani aniqlashtiruvchi savol berish, yechimni bosqichma-bosqich inglizcha tushuntirish va murakkablik (complexity) va trade-off'larni aytish" },
        { id: 'standup', title: 'Daily standup va mitinglar', topic: "yesterday I worked on, today I'm going to, blocker, I'm blocked by, ticket, sprint, deadline, estimate, ETA, «Can we take this offline?», PR is ready for review, deploy", role: "scrum master'san, daily standup o'tkazasan va dasturchidan kecha nima qilgani, bugun nima qilishi va blocker bormi deb so'raysan; keyin vazifa kechikishi haqida aniqlashtiruvchi savol berasan", goal: "standup'da 3 qismli qisqa hisobot berish, blocker'ni tushuntirish va kechikish sababini va yangi muddatni (ETA) aytish" },
        { id: 'review', title: 'Code review va yozishmalar', topic: "nit, LGTM, suggestion, refactor, naming, edge case, test coverage, «What do you think about...?», «Good catch, fixed», «I'd rather keep it because...», Slack, async communication", role: "jamoadagi tech lead'san, dasturchining pull request'iga izohlar qoldirding va endi call'da muhokama qilyapsan; ba'zi izohlaring bilan u rozi emas", goal: "izohlarga muloyim javob berish, rozi bo'lmagan joyida dalil bilan o'z yechimini himoya qilish va kelishilgan o'zgarishni aytish" },
      ],
    },
    {
      id: 'dispatch',
      icon: '🚚',
      title: 'Trucking dispetcheri (AQSh)',
      desc: "Broker, haydovchi va mijoz bilan telefon suhbatlari simulyatori",
      langs: ['en'],
      context: "AQSh yuk tashish (trucking) kompaniyasida dispetcher sifatida, telefon orqali",
      themes: [
        { id: 'broker', title: 'Broker bilan yuk (load) kelishish', topic: "load board, load number, pickup and delivery, lane, rate, rate per mile, all-in rate, deadhead, dry van, reefer, flatbed, weight, commodity, rate confirmation, MC number, «Is this load still available?», «What's your best rate?»", role: "freight broker'san (AQSh), dispetcher load board'dagi yuk haqida qo'ng'iroq qilmoqda; sen past narx taklif qilasan", goal: "yuk tafsilotlarini (qayerdan, qayerga, sana, og'irlik, yuk turi) so'rab olish, narxni savdolashib oshirish va rate confirmation yuborishni so'rash" },
        { id: 'driver', title: 'Haydovchi bilan aloqa (check call)', topic: "check call, ETA, location, mile marker, HOS (hours of service), 34-hour reset, ELD, fuel stop, truck stop, «Are you loaded?», «Send me the BOL», detention", role: "yuk mashinasi haydovchisisan (truck driver), dispetcher check call qilmoqda; sen tirbandlik sababli kechikyapsan va ish soating (HOS) tugashiga oz qoldi", goal: "haydovchining joyi va ETA'sini aniqlash, HOS muammosini tushunish va dam olish yoki yangi yetkazish vaqtini rejalashtirish" },
        { id: 'shipper', title: 'Shipper va receiver bilan', topic: "appointment, FCFS (first come, first served), dock, check-in, BOL (bill of lading), POD (proof of delivery), lumper fee, detention, «The driver is two hours out», «Can we reschedule?»", role: "omborning receiving bo'limi xodimisan, haydovchi appointment vaqtiga kechikkan; sen yangi vaqt berishga qiynalasan", goal: "kechikish sababini muloyim tushuntirish, yangi appointment vaqtini kelishish va lumper/detention to'lovlarini aniqlab olish" },
        { id: 'problem', title: 'Muammolar: buzilish, kechikish, shikoyat', topic: "breakdown, tire blowout, roadside assistance, tow, repair shop, accident, damaged freight, OS&D (overage, shortage and damage), claim, «I'll keep you updated», reroute", role: "broker'san, yuk kechikayotgani uchun jahlingiz chiqqan holda qo'ng'iroq qilasan, mashina yo'lda buzilgan", goal: "vaziyatni xotirjam tushuntirish, aniq reja va yangi ETA berish, mijozni tinchlantirish va yangilanishlarni yuborib turishga va'da berish" },
      ],
    },
    {
      id: 'ausbildung',
      icon: '🇩🇪',
      title: 'Ausbildung va tibbiyot (Pflege)',
      desc: "Elchixona suhbati, ish beruvchi intervyusi va kasbiy atamalar",
      langs: ['de'],
      context: "Germaniyada Ausbildung (kasbiy ta'lim) yoki Pflege (hamshiralik/parvarish) sohasida",
      themes: [
        { id: 'embassy', title: 'Elchixonada viza suhbati', topic: "Visum zur Berufsausbildung, Ausbildungsvertrag, Arbeitgeber, Sprachzertifikat (B1/B2), Finanzierung, Ausbildungsvergütung, Unterkunft, Sperrkonto, «Warum Deutschland?», «Warum dieser Beruf?», «Was machen Sie nach der Ausbildung?»", role: "Germaniyaning Toshkentdagi elchixonasi konsulisan, Ausbildung uchun milliy viza (D-Visum) so'ragan nomzod bilan suhbat o'tkazasan: maqsadi, shartnomasi, tili, moliyasi va rejalarini so'raysan", goal: "nima uchun Germaniya va shu kasbni tanlaganini, qaysi firmada va qayerda o'qishini, qancha maosh olishini va qayerda yashashini aniq va ishonchli javob berish", context: "Germaniyaning Toshkentdagi elchixonasida (viza suhbati)" },
        { id: 'interview', title: 'Ausbildung uchun Vorstellungsgespräch', topic: "sich vorstellen, Lebenslauf, Schulabschluss, Praktikum, Stärken und Schwächen, Teamarbeit, Schichtdienst, Motivation, «Warum möchten Sie bei uns eine Ausbildung machen?», Fragen an den Arbeitgeber", role: "nemis kompaniyasi yoki klinikasining Ausbildung bo'yicha mas'ulisan, chet ellik nomzod bilan (video orqali) Vorstellungsgespräch o'tkazasan", goal: "o'zini tanishtirish, motivatsiyasini va tajribasini tushuntirish, smenali ishga tayyorligini aytish va ish beruvchiga kamida bitta savol berish" },
        { id: 'pflege', title: 'Pflege: bemor bilan', topic: "Körperteile, Schmerzen (Wo tut es weh? Wie stark von 1 bis 10?), Blutdruck messen, Fieber, Medikamente, Körperpflege, Mobilisation, Essen anreichen, Toilettengang, «Darf ich Ihnen helfen?», Sie-Form", role: "Altenheim yoki shifoxonadagi keksa bemorsan (Patient/Bewohner), bugun o'zingni yomon his qilyapsan va yuvinishni xohlamaysan", goal: "bemorning ahvolini so'rash, og'riqni 1-10 shkalada aniqlash, nima qilmoqchi ekanini tushuntirib rozilik olish va muloyim Sie-shaklda gapirish" },
        { id: 'station', title: 'Stationsalltag: Übergabe va shifokor', topic: "Übergabe (smena topshirish), Dokumentation, Vitalwerte, Blutzucker, Sturz, Wunde, Verbandswechsel, Arzt informieren, Visite, «Der Patient in Zimmer 3 klagt über...», Notfall", role: "bo'lim hamshirasi (Stationsleitung)san, smena almashinuvida (Übergabe) yangi hamshiradan bemorlar haqida qisqa hisobot so'raysan, keyin bir bemorning ahvoli yomonlashadi", goal: "Übergabe'da bemor haqida qisqa hisobot berish (xona, ahvol, qon bosimi, dori), o'zgarishni aniq aytish va shifokorga telefonda vaziyatni tushuntirish" },
      ],
    },
    {
      id: 'turkey',
      icon: '🇹🇷',
      title: "Turkiyada ishlash va o'qish",
      desc: "Ish suhbati, ikamet, universitet va kundalik hayot",
      langs: ['tr'],
      context: "Turkiyada (Istanbul, Ankara yoki Antalya) ishlayotgan yoki o'qiyotgan o'zbekistonlik sifatida",
      themes: [
        { id: 'job', title: 'İş görüşmesi — ish suhbati', topic: "kendinizi tanıtın, deneyim, maaş, sigorta (SGK), çalışma izni, mesai saatleri, vardiya, «Ne zaman başlayabilirsiniz?», «Türkçeniz ne kadar iyi?»", role: "Istanbuldagi mehmonxona yoki tekstil fabrikasining insan kaynakları (kadrlar bo'limi) xodimisan, o'zbekistonlik nomzod bilan ish suhbati o'tkazasan", goal: "o'zini tanishtirish, tajribasini aytish, maosh, sug'urta (SGK) va ish ruxsatnomasi haqida so'rash" },
        { id: 'ikamet', title: 'İkamet va göç idaresi', topic: "ikamet izni, randevu, pasaport, kira sözleşmesi, sağlık sigortası, adres kaydı (nüfus), e-Devlet, «Hangi belgeler gerekli?», harç", role: "Göç İdaresi (migratsiya xizmati) xodimisan, chet ellik ikamet (yashash ruxsatnomasi) hujjatlarini topshirmoqda, bitta hujjat yetishmaydi", goal: "qaysi hujjatlar kerakligini tushunish, yetishmayotgan hujjatni va yangi randevu (navbat) sanasini aniqlab olish" },
        { id: 'uni', title: 'Universitet va Türkiye Bursları', topic: "başvuru, burs, mülakat, bölüm, yurt, ders kaydı, danışman hoca, TÖMER, hazırlık sınıfı, «Neden Türkiye'yi seçtiniz?»", role: "Türkiye Bursları (Turkiya granti) tanlov komissiyasi a'zosisan, nomzod bilan mülakat (suhbat) o'tkazasan", goal: "nima uchun Turkiya va shu yo'nalishni tanlaganini, kelajak rejalarini va o'zini aniq tushuntirish" },
        { id: 'trade', title: 'Toptan savdo (Laleli, Osmanbey)', topic: "toptan fiyat, adet, seri, numune, kumaş kalitesi, kargo, gümrük, fatura, indirim, «En son ne kadar olur?», «Ne zaman hazır olur?»", role: "Istanbul Laleli bozoridagi kiyim ulgurji do'konining sotuvchisisan, o'zbekistonlik tadbirkor katta partiya olmoqchi; sen narxni baland aytasan", goal: "ulgurji narx va minimal miqdorni so'rash, savdolashib chegirma olish, yetkazib berish (kargo) muddati va to'lovni kelishish" },
      ],
    },
    {
      id: 'gulf',
      icon: '🏙️',
      title: 'Arab davlatlarida ishlash',
      desc: "BAA, Saudiya, Qatar: ish suhbati, ish joyi va kundalik muloqot",
      langs: ['ar'],
      context: "Birlashgan Arab Amirliklari, Saudiya Arabistoni yoki Qatarda ishlayotgan chet ellik sifatida (fusha, lekin kundalik ko'rfaz iboralari bilan)",
      themes: [
        { id: 'job', title: 'مقابلة عمل — ish suhbati', topic: "عَرِّفْ نَفْسَكَ، الخِبْرَة، الرَّاتِب، السَّكَن، التَّأْشِيرَة، الإِقَامَة، عَقْد العَمَل، سَاعَات العَمَل، الإِجَازَة", role: "Dubaydagi kompaniyaning kadrlar bo'limi (HR) xodimisan, o'zbekistonlik nomzod bilan ish suhbati o'tkazasan", goal: "o'zini arabcha tanishtirish, tajribasini aytish, maosh, turar joy va viza (iqama) haqida so'rash" },
        { id: 'site', title: 'Ish joyida (qurilish, mehmonxona, haydovchilik)', topic: "المُشْرِف، الوَرْدِيَّة، الأَمَان، الخُوذَة، اِنْتَبِهْ!، أَحْضِرْ...، المَوْعِد، مُتَأَخِّر، يَلَّا، إِنْ شَاءَ اللّٰه، مَا فِي مُشْكِلَة", role: "ish joyi rahbari (مُشْرِف)san, yangi ishchiga bugungi vazifani va xavfsizlik qoidalarini aytasan", goal: "ko'rsatmani tushunib takrorlash, tushunmagan joyini so'rash («مُمْكِن تُعِيد؟») va muammoni aytish" },
        { id: 'daily', title: 'Kundalik hayot: do‘kon, taksi, kvartira', topic: "بِكَمْ؟، غَالِي، خَصْم، تَاكْسِي، إِلَى...، يَمِين / يَسَار، شَقَّة، إِيجَار، فَاتُورَة، كَهْرَبَاء", role: "Dubaydagi do'kon sotuvchisi yoki taksi haydovchisisan, chet ellik xaridor bilan gaplashasan", goal: "narx so'rash va savdolashish, manzilni tushuntirish va oddiy kundalik ishni hal qilish" },
        { id: 'rights', title: 'Maosh va hujjat muammolari', topic: "الرَّاتِب مُتَأَخِّر، جَوَاز السَّفَر، الإِقَامَة، تَجْدِيد، وِزَارَة العَمَل، شَكْوَى، مَرِيض، تَقْرِير طِبِّي", role: "kompaniya ofisi xodimisan, ishchi maoshi kechikkani va iqama (yashash ruxsatnomasi) muddati tugayotgani haqida murojaat qilmoqda", goal: "muammoni aniq va muloyim aytish, muddatlarni so'rash va yordam olish yo'lini aniqlash" },
      ],
    },
    {
      id: 'japan',
      icon: '🗾',
      title: 'Yaponiyada ishlash (Tokutei Ginou)',
      desc: "Parvarish, qurilish, oziq-ovqat zavodi, ish suhbati va kundalik hayot",
      langs: ['ja'],
      context: "Yaponiyada Tokutei Ginou (特定技能) yoki texnik stajyor sifatida ishlayotgan chet ellik ishchi sifatida (muloyim です/ます uslubida)",
      themes: [
        { id: 'interview', title: '面接 — ish suhbati', topic: "じこしょうかい、なまえ、しゅっしん、けいけん、なぜにほん？、がんばります、よろしくおねがいします、しつもんはありますか？", role: "Yapon kompaniyasining kadrlar bo'limi xodimisan (面接官), chet ellik nomzod bilan onlayn ish suhbati o'tkazasan", goal: "o'zini muloyim tanishtirish, tajribasini va nima uchun Yaponiyani tanlaganini aytish, oxirida «よろしくおねがいします» bilan tugatish" },
        { id: 'kaigo', title: '介護 — keksalar parvarishi', topic: "おはようございます、たいちょうはどうですか？、しょくじ、おふろ、トイレ、くすり、いたいですか？、だいじょうぶですか？、てつだいます", role: "keksalar uyidagi (介護施設) bobo-buvisan (利用者さん), bugun charchagansan va ovqat yeging kelmayapti", goal: "ahvolini muloyim so'rash, ovqat va dori haqida gaplashish, yordam taklif qilish va shikoyatini hamshiraga yetkazish" },
        { id: 'factory', title: '工場 — zavod va qurilish', topic: "あんぜん、ヘルメット、てぶくろ、きをつけて！、これをはこんでください、おわりました、ざんぎょう、やすみ、もういちどおねがいします", role: "zavod smena boshlig'isan (班長), yangi ishchiga ish va xavfsizlik qoidalarini tushuntirasan", goal: "ko'rsatmani tushunib takrorlash, tushunmagan joyini «もういちどおねがいします» deb so'rash va ish tugaganini xabar qilish" },
        { id: 'life', title: 'Kundalik hayot: shahar hokimligi, bank, kvartira', topic: "やくしょ、じゅうしょ、ざいりゅうカード、ぎんこう、こうざ、アパート、やちん、ゴミのだしかた、すみません", role: "shahar hokimligi (市役所) xodimisan, yangi kelgan chet ellik manzilini ro'yxatdan o'tkazmoqda", goal: "manzilni ro'yxatdan o'tkazish, zairyu kartasini ko'rsatish va kerakli hujjatlarni so'rab bilish" },
      ],
    },
    {
      id: 'poland',
      icon: '🇵🇱',
      title: 'Polshada ishlash',
      desc: "Zavod, ombor, haydovchilik, hujjatlar va ish beruvchi bilan suhbat",
      langs: ['pl'],
      context: "Polshada ishlayotgan chet ellik ishchi sifatida (zavod, ombor, qurilish yoki haydovchilik)",
      themes: [
        { id: 'job', title: 'Rozmowa o pracę — ish suhbati', topic: "doświadczenie, umowa o pracę / umowa zlecenie, stawka za godzinę, brutto/netto, zmiany, nadgodziny, zakwaterowanie, «Od kiedy może Pan zacząć?»", role: "Polshadagi ish agentligi (agencja pracy) menejerisan, chet ellik nomzod bilan ish suhbati o'tkazasan", goal: "tajribasini aytish, shartnoma turi, soatlik ish haqi (brutto/netto), smena va turar joy haqida so'rab bilish" },
        { id: 'warehouse', title: 'Magazyn i fabryka — ombor va zavod', topic: "magazyn, paleta, wózek widłowy, skaner, zamówienie, kierownik zmiany, BHP, kask, rękawice, przerwa, «Proszę powtórzyć»", role: "ombor smena boshlig'isan (kierownik zmiany), yangi ishchiga vazifa va xavfsizlik (BHP) qoidalarini tushuntirasan", goal: "vazifani tushunib takrorlash, tushunmagan joyini so'rash, tanaffus va smena vaqtini aniqlash" },
        { id: 'driver', title: 'Kierowca — haydovchi', topic: "trasa, załadunek, rozładunek, dokumenty CMR, tachograf, pauza, korek, spóźnienie, dyspozytor, «Będę za godzinę»", role: "transport kompaniyasi dispetcherisan, haydovchi yo'lda kechikmoqda", goal: "joylashuvni va kechikish sababini aytish, yangi yetib kelish vaqtini kelishish va hujjatlarni so'rash" },
        { id: 'office', title: 'Urząd — hujjatlar (karta pobytu, PESEL)', topic: "karta pobytu, zezwolenie na pracę, PESEL, meldunek, wniosek, termin, odcisk palców, «Jakie dokumenty są potrzebne?»", role: "voevodalik idorasi (urząd wojewódzki) xodimisan, chet ellik yashash kartasi (karta pobytu) uchun hujjat topshirmoqda, bitta hujjat yetishmaydi", goal: "kerakli hujjatlarni tushunish, yetishmayotgan hujjat va keyingi navbat sanasini aniqlash" },
      ],
    },
    {
      id: 'studyabroad',
      icon: '🎓',
      title: "Chet elda o'qish",
      desc: "Universitet va viza suhbati, kampus hayoti, ijaraga uy",
      langs: ['fr', 'es'],
      context: "chet el universitetida o'qiyotgan yoki o'qishga kirayotgan o'zbekistonlik talaba sifatida",
      themes: [
        { id: 'visa', title: 'Viza va universitet suhbati', topic: "nima uchun shu mamlakat va yo'nalish, o'qish rejasi, moliyalashtirish, grant, til sertifikati (DELF/DELE), bitirgandan keyingi rejalar", role: "elchixona konsuli yoki universitet qabul komissiyasi a'zosisan, talaba nomzod bilan suhbat o'tkazasan", goal: "nima uchun shu mamlakat va yo'nalishni tanlaganini, moliyasini va kelajak rejalarini aniq va ishonchli tushuntirish" },
        { id: 'campus', title: 'Kampus hayoti', topic: "ro'yxatdan o'tish, dars jadvali, o'qituvchiga murojaat, kutubxona, imtihon, guruhdoshlar bilan loyiha", role: "universitetning xalqaro talabalar bo'limi xodimisan, yangi kelgan talabaga yordam berasan", goal: "kerakli hujjat va jadval haqida so'rash, muammoni tushuntirish va yordam olish" },
        { id: 'flat', title: 'Ijaraga uy topish', topic: "ijara narxi, kommunal to'lovlar, depozit, shartnoma, mebel, metroga yaqinmi, «qachon ko'rsam bo'ladi?»", role: "kvartira egasisan, talaba telefon qilib xona haqida so'rayapti", goal: "narx va to'lovlarni so'rash, shartlarni aniqlash va ko'rishga vaqt kelishish" },
        { id: 'job', title: "O'qish bilan birga ishlash", topic: "kafe yoki do'konda ish, ish soatlari, haftasiga necha soat, maosh, tajriba, «Qachon boshlay olaman?»", role: "kafe menejerisan, talaba yarim stavka ishga murojaat qilmoqda", goal: "o'zini tanishtirish, qaysi kunlari ishlay olishini aytish va maosh haqida so'rash" },
      ],
    },
    {
      id: 'trade',
      icon: '📦',
      title: 'Savdo va import-eksport',
      desc: "Yetkazib beruvchi bilan narx, buyurtma, sifat va yetkazib berish",
      langs: ['zh', 'tr', 'ar'],
      context: "xalqaro savdoda — o'zbekistonlik tadbirkor chet ellik yetkazib beruvchi yoki xaridor bilan ishlaydi",
      themes: [
        { id: 'price', title: 'Narx so‘rash va savdolashish', topic: "narx, ulgurji narx, minimal buyurtma miqdori (MOQ), chegirma, namuna, «eng oxirgi narx qancha?», «ko'proq olsam arzonroq bo'ladimi?»", role: "zavod yoki ulgurji do'kon sotuv menejerisan, chet ellik xaridor bilan gaplashasan; boshida narxni baland aytasan", goal: "narx va MOQ ni so'rash, savdolashib chegirma olish va namuna (sample) so'rash" },
        { id: 'order', title: 'Buyurtma va to‘lov shartlari', topic: "buyurtma, miqdor, rang va o'lcham, qadoqlash, logotip, oldindan to'lov (30%), qolgani yuklashdan oldin, hisob-faktura (invoice), shartnoma", role: "yetkazib beruvchi kompaniya menejerisan, xaridor bilan buyurtma tafsilotlari va to'lov shartlarini kelishasan", goal: "buyurtma tafsilotlarini aniq aytish, to'lov shartlarini kelishish va hammasini yozma tasdiqlashni so'rash" },
        { id: 'factory', title: 'Zavodga tashrif va sifat nazorati', topic: "ishlab chiqarish liniyasi, quvvat (kuniga nechta), sifat nazorati, nuqson, sertifikat, muddat, «buni ko'rsata olasizmi?», «nuqsonli mahsulot bo'lsa nima qilasiz?»", role: "zavod direktorisan, chet ellik xaridorni ishlab chiqarish bo'ylab aylantirasan", goal: "ishlab chiqarish quvvati, sifat nazorati va nuqsonli mahsulot qoidasini so'rab bilish" },
        { id: 'shipping', title: 'Yetkazib berish va bojxona', topic: "yuklash sanasi, konteyner, temir yo'l yoki avtomobil, bojxona, hujjatlar, kechikish, «yuk qachon yetib keladi?», trek raqami", role: "logistika kompaniyasi menejerisan, xaridorning yuki kechikmoqda", goal: "kechikish sababini va yangi sanani aniqlash, kerakli hujjatlarni so'rash va yetkazib berishni kuzatishni kelishish" },
        { id: 'canton', title: 'Ko‘rgazmada (Kanton yarmarkasi)', topic: "stend, katalog, vizitka, WeChat, «qanday mahsulotlaringiz bor?», «O'zbekistonga yuborasizmi?», keyingi aloqa", role: "ko'rgazmadagi stend vakili (sotuvchi)san, o'tib ketayotgan xaridor bilan tanishasan", goal: "o'zini va kompaniyasini tanishtirish, mahsulot va narx haqida so'rash va aloqa (WeChat yoki email) almashish" },
      ],
    },
  ];
  PROFESSIONS.unshift(...SPECIAL);

  // Shu til uchun ko'rinadigan kasblar: maxsus yo'nalishlar avval, keyin umumiylar.
  const forLang = (lang) => PROFESSIONS.filter((p) => !p.langs || p.langs.includes(lang));

  // Umumiy hayotiy vaziyatlar.
  const SCENARIOS = [
    { id: 'police', icon: '👮', title: 'Politsiya hujjat tekshiruvi', role: `ko'chada hujjat tekshirayotgan politsiyachisan ${COUNTRY}`, goal: "salomlashish, hujjatlarni (pasport, patent yoki vizasi, ro'yxatdan o'tganlik yoki Koreyada chet ellik kartasi — 외국인등록증) ko'rsatish, qayerda ishlashini va yashashini muloyim aytish" },
    { id: 'salary', icon: '💸', title: 'Ish haqi to\'lanmayapti', role: "ish beruvchisan, ishchiga ikki haftadan beri oylik to'lamagansan va bahona qilasan", goal: "qancha va qachondan beri to'lanmaganini aytish, aniq to'lov sanasini so'rash va o'z huquqini muloyim, lekin qat'iy himoya qilish" },
    { id: 'flat', icon: '🏠', title: 'Kvartira ijarasi', role: "kvartira egasisan, ijaraga beryapsan", goal: "narx, kommunal to'lovlar, depozit, nechta odam yashashi va ro'yxatdan o'tkazish (registratsiya/Anmeldung/전입신고) haqida so'rab, kelishib olish" },
    { id: 'doctor', icon: '🩺', title: 'Shifokor qabulida', role: "poliklinika shifokorisan", goal: "qayeri og'riyotganini va qachondan beri ekanini aytish, shifokor savollariga javob berish va dori qanday ichilishini tushunib olish" },
    { id: 'office', icon: '🏢', title: 'Migratsiya xizmatida', role: `migratsiya xizmati (MFC/МВД, Ausländerbehörde yoki 출입국관리사무소) xodimisan ${COUNTRY}`, goal: "nima uchun kelganini aytish (masalan patent yoki ro'yxatdan o'tish), kerakli hujjatlarni so'rash va keyingi qadamni tushunib olish" },
    { id: 'bank', icon: '🏦', title: "Bank va pul o'tkazmasi", role: "bank xodimisan", goal: "karta ochish yoki uyga pul o'tkazish uchun nima kerakligini, komissiya va qancha vaqtda yetib borishini so'rab bilish" },
    { id: 'interview', icon: '💼', title: 'Ishga kirish suhbati', role: "kompaniya kadrlar menejerisan, ishga nomzod bilan suhbatlashasan", goal: "o'zini tanishtirish, tajriba va ko'nikmalarini aytish, ish vaqti va maosh haqida savol berish" },
    { id: 'shop', icon: '🧾', title: "Do'konda tovar qaytarish", role: "do'kon sotuvchisisan, qaytarishni unchalik xohlamaysan", goal: "tovardagi nuqsonni tushuntirish, chekni ko'rsatish va pulni qaytarish yoki almashtirishga erishish" },
  ];

  function findTheme(key) {
    const [profId, themeId] = String(key || '').split(':');
    const prof = PROFESSIONS.find((p) => p.id === profId);
    const theme = prof && prof.themes.find((t) => t.id === themeId);
    return theme ? { prof, theme } : null;
  }

  // Rolli vaziyat: "gen:police" yoki "prof:builder:salary".
  function findScenario(key) {
    const s = String(key || '');
    if (s.startsWith('gen:')) {
      const sc = SCENARIOS.find((x) => x.id === s.slice(4));
      return sc ? { key: s, icon: sc.icon, title: sc.title, role: sc.role, goal: sc.goal } : null;
    }
    if (s.startsWith('prof:')) {
      const found = findTheme(s.slice(5));
      if (!found) return null;
      const { prof, theme } = found;
      return {
        key: s,
        icon: prof.icon,
        title: `${prof.title}: ${theme.title}`,
        role: prof.context
          ? `${theme.role} (${theme.context || prof.context}; o'quvchi — o'zbekistonlik, ${prof.title} yo'nalishida)`
          : `${theme.role} (${COUNTRY}; o'quvchi — ${prof.title.toLowerCase()} bo'lib ishlaydi)`,
        goal: theme.goal,
      };
    }
    return null;
  }

  const API = { PROFESSIONS, SCENARIOS, findTheme, findScenario, forLang };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SCENARIOS = API;
})(typeof window !== 'undefined' ? window : globalThis);
