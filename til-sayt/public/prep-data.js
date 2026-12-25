// Imtihonga tayyorgarlik: har til uchun og'zaki va yozma sinov formati, baho shkalasi va mezonlar.
// Fayl brauzerda ham, serverda ham ishlatiladi.
(function (root) {
  // Shkala: IELTS — band (0-9); qolganlari — CEFR (1 = A1 ... 6 = C2, .5 — «+»).
  const CEFR = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

  const SPEAK_CRITERIA = {
    band: [
      ['fluency', 'Fluency & Coherence', "Ravonlik va bog'liqlik"],
      ['lexical', 'Lexical Resource', "So'z boyligi"],
      ['grammar', 'Grammatical Range & Accuracy', 'Grammatika'],
      ['pronunciation', 'Pronunciation', 'Talaffuz (taxminiy)'],
    ],
    cefr: [
      ['fluency', 'Ravonlik', "Ravonlik va bog'liqlik"],
      ['lexical', "So'z boyligi", "So'z boyligi"],
      ['grammar', 'Grammatika', 'Grammatika'],
      ['pronunciation', 'Talaffuz', 'Talaffuz (taxminiy)'],
    ],
  };

  const WRITE_CRITERIA = {
    band: [
      ['task', 'Task Response', 'Topshiriqni bajarish'],
      ['coherence', 'Coherence & Cohesion', "Tuzilish va bog'liqlik"],
      ['lexical', 'Lexical Resource', "So'z boyligi"],
      ['grammar', 'Grammatical Range & Accuracy', 'Grammatika'],
    ],
    cefr: [
      ['task', 'Topshiriq', 'Topshiriqni bajarish'],
      ['coherence', 'Tuzilish', "Tuzilish va bog'liqlik"],
      ['lexical', "So'z boyligi", "So'z boyligi"],
      ['grammar', 'Grammatika', 'Grammatika'],
    ],
  };

  const EXAMS = {
    en: {
      exam: 'IELTS',
      scale: 'band',
      speakName: 'IELTS Speaking',
      parts: ['Introduction', 'Cue card', 'Discussion'],
      phrases: {
        part1: (t) => `Part 1. Let's talk about ${t.toLowerCase()}.`,
        cue: (task) => `Now, I'm going to give you a topic, and I'd like you to talk about it for one to two minutes. You have one minute to think about what you are going to say. ${task}`,
        start: "Alright. Remember, you have one to two minutes for this. Please start speaking now.",
        part3: "Part 3. Now I'd like to ask you some more general questions related to this topic.",
        end: 'Thank you. That is the end of the speaking test.',
        youShould: 'You should say:',
      },
      fillers: '\\b(u+m+|u+h+|e+r+m*|hmm+|a+h+|you know|i mean)\\b',
      writing: [
        { id: 'task2', title: 'Writing Task 2 — insho', minWords: 250, minutes: 40, format: "IELTS Academic/GT Writing Task 2: fikr bildirish, ikki tomonni muhokama qilish, muammo-yechim yoki afzallik-kamchilik inshosi (kamida 250 so'z)." },
        { id: 'task1gt', title: 'GT Task 1 — xat', minWords: 150, minutes: 20, format: "IELTS General Training Writing Task 1: rasmiy, yarim rasmiy yoki norasmiy xat — vaziyat va 3 ta nuqta (kamida 150 so'z)." },
      ],
    },
    ru: {
      exam: 'ТРКИ',
      scale: 'cefr',
      speakName: 'Говорение (ТРКИ formatida)',
      parts: ['Знакомство', 'Монолог', 'Беседа'],
      phrases: {
        part1: (t) => `Первая часть. Давайте поговорим на тему «${t}».`,
        cue: (task) => `Сейчас я дам вам тему. У вас есть одна минута, чтобы подготовиться, а потом говорите одну-две минуты. ${task}`,
        start: 'Хорошо. Пожалуйста, начинайте.',
        part3: 'Третья часть. Теперь я задам вам несколько вопросов по этой теме.',
        end: 'Спасибо. Экзамен окончен.',
        youShould: 'Расскажите:',
      },
      fillers: '(^|\\s)(э+|ээ+|ммм*|ну|как бы|это самое|короче)(?=\\s|$)',
      writing: [
        { id: 'letter', title: 'Письмо — xat', minWords: 100, minutes: 25, format: "ТРКИ Письмо: do'stga yoki rasmiy xat — berilgan vaziyat bo'yicha 3 ta nuqta (darajaga qarab 60-150 so'z)." },
        { id: 'essay', title: 'Сочинение — fikr', minWords: 120, minutes: 30, format: "Kichik insho: mavzu bo'yicha o'z fikrini bildirish, misollar va xulosa (darajaga qarab 80-200 so'z)." },
      ],
    },
    de: {
      exam: 'Goethe-Zertifikat',
      scale: 'cefr',
      speakName: 'Sprechen (Goethe formatida)',
      parts: ['Vorstellung', 'Monolog', 'Diskussion'],
      phrases: {
        part1: (t) => `Teil eins. Sprechen wir über das Thema „${t}“.`,
        cue: (task) => `Jetzt bekommen Sie ein Thema. Sie haben eine Minute Zeit zur Vorbereitung, dann sprechen Sie ein bis zwei Minuten. ${task}`,
        start: 'Gut. Bitte beginnen Sie jetzt.',
        part3: 'Teil drei. Jetzt möchte ich Ihnen noch einige Fragen zu diesem Thema stellen.',
        end: 'Vielen Dank. Die Prüfung ist zu Ende.',
        youShould: 'Sprechen Sie über:',
      },
      fillers: '(^|\\s)(ä+h*m*|ö+h*m*|hm+|also|sozusagen|halt)(?=\\s|$)',
      writing: [
        { id: 'email', title: 'E-Mail — xat', minWords: 80, minutes: 20, format: "Goethe Schreiben: do'stga yoki rasmiy e-mail — vaziyat va 3 ta nuqta (darajaga qarab 30-120 so'z)." },
        { id: 'meinung', title: 'Meinung — fikr', minWords: 100, minutes: 25, format: "Goethe B1/B2 Schreiben: forumga yoki blogga o'z fikrini yozish — mavzu, sabablar, misol (80-150 so'z)." },
      ],
    },
    ko: {
      exam: 'TOPIK',
      scale: 'cefr',
      speakName: '말하기 (TOPIK formatida)',
      parts: ['자기소개', '독백', '토론'],
      phrases: {
        part1: (t) => `첫 번째 부분입니다. ${t}에 대해 이야기해 봅시다.`,
        cue: (task) => `이제 주제를 드리겠습니다. 1분 동안 준비하고, 1분에서 2분 동안 말해 주세요. ${task}`,
        start: '좋습니다. 지금 시작해 주세요.',
        part3: '세 번째 부분입니다. 이 주제에 대해 몇 가지 질문을 더 하겠습니다.',
        end: '감사합니다. 시험이 끝났습니다.',
        youShould: '다음 내용을 말해 보세요:',
      },
      fillers: '(^|\\s)(음+|어+|그+|저+|약간|막)(?=\\s|$)',
      writing: [
        { id: 'short', title: '짧은 글 — qisqa matn', minWords: 40, minutes: 20, format: "TOPIK 쓰기 53-savoliga o'xshash: berilgan mavzu yoki ma'lumot bo'yicha qisqa matn (200-300 belgi, ~40-60 so'z)." },
        { id: 'opinion', title: '의견 글 — fikr', minWords: 100, minutes: 40, format: "TOPIK 쓰기 54-savoliga o'xshash: ijtimoiy mavzuda o'z fikri, sabab va xulosa (600-700 belgi, ~100-150 so'z). Boshlang'ich darajada qisqaroq." },
      ],
    },
    tr: {
      exam: 'TYS',
      scale: 'cefr',
      speakName: 'Konuşma (TYS formatida)',
      parts: ['Tanışma', 'Monolog', 'Tartışma'],
      phrases: {
        part1: (t) => `Birinci bölüm. „${t}“ hakkında konuşalım.`,
        cue: (task) => `Şimdi size bir konu vereceğim. Bir dakika hazırlanın, sonra bir iki dakika konuşun. ${task}`,
        start: 'Güzel. Lütfen şimdi başlayın.',
        part3: 'Üçüncü bölüm. Bu konuyla ilgili size birkaç soru daha soracağım.',
        end: 'Teşekkür ederim. Sınav bitti.',
        youShould: 'Şunlardan bahsedin:',
      },
      fillers: '(^|\\s)(ı+h*|e+h*|hı+m*|şey|yani|işte)(?=\\s|$)',
      writing: [
        { id: 'eposta', title: 'E-posta — xat', minWords: 60, minutes: 20, format: "TYS Yazma: do'stga yoki ish beruvchiga e-posta — vaziyat va 3 ta nuqta (darajaga qarab 50-120 so'z)." },
        { id: 'gorus', title: 'Görüş — fikr', minWords: 100, minutes: 30, format: "TYS Yazma B1/B2: mavzu bo'yicha o'z fikri, sabablar va misol (100-200 so'z)." },
      ],
    },
    ar: {
      exam: 'Arab tili CEFR',
      scale: 'cefr',
      speakName: 'المحادثة (CEFR formatida)',
      parts: ['التعارف', 'الحديث', 'النقاش'],
      phrases: {
        part1: (t) => `الجزء الأول. لنتحدث عن ${t}.`,
        cue: (task) => `الآن سأعطيك موضوعًا. لديك دقيقة للتحضير، ثم تحدث دقيقة أو دقيقتين. ${task}`,
        start: 'جيد. ابدأ الآن من فضلك.',
        part3: 'الجزء الثالث. سأسألك الآن بعض الأسئلة عن هذا الموضوع.',
        end: 'شكرًا لك. انتهى الاختبار.',
        youShould: 'تحدث عن:',
      },
      fillers: '(^|\\s)(اممم*|ااا+|يعني|طيب|هممم*)(?=\\s|$)',
      writing: [
        { id: 'risala', title: 'رسالة — xat', minWords: 50, minutes: 20, format: "Arab tilida qisqa xat: do'stga yoki ish beruvchiga — vaziyat va 3 ta nuqta (darajaga qarab 40-100 so'z)." },
        { id: 'ray', title: 'رأي — fikr', minWords: 80, minutes: 30, format: "B1/B2: mavzu bo'yicha o'z fikri, sabablar va misol (80-150 so'z). Boshlang'ich darajada qisqaroq." },
      ],
    },
    ja: {
      exam: 'JLPT',
      scale: 'cefr',
      speakName: '会話 (JLPT darajasida)',
      parts: ['自己紹介', 'スピーチ', '会話'],
      phrases: {
        part1: (t) => `第一部です。${t}について話しましょう。`,
        cue: (task) => `では、テーマを出します。一分間準備して、一分から二分話してください。${task}`,
        start: 'はい、どうぞ始めてください。',
        part3: '第三部です。このテーマについて、もう少し質問します。',
        end: 'ありがとうございました。試験は終わりです。',
        youShould: '次のことを話してください：',
      },
      fillers: '(えーと|ええと|あのう?|えー+|まあ|なんか)',
      writing: [
        { id: 'meeru', title: 'メール — xat', minWords: 40, minutes: 20, format: "Ish beruvchiga yoki do'stga qisqa xat (です/ます uslubida, ~150-250 belgi, ~40-60 so'z), 3 ta nuqta." },
        { id: 'sakubun', title: '作文 — insho', minWords: 70, minutes: 30, format: "Mavzu bo'yicha qisqa insho (300-400 belgi, ~70-100 so'z): fikr, sabab va misol. Boshlang'ich darajada qisqaroq." },
      ],
    },
    pl: {
      exam: 'Certyfikat B1',
      scale: 'cefr',
      speakName: 'Mówienie (davlat sertifikati formatida)',
      parts: ['Rozmowa', 'Monolog', 'Dyskusja'],
      phrases: {
        part1: (t) => `Część pierwsza. Porozmawiajmy o temacie: ${t}.`,
        cue: (task) => `Teraz dostanie Pan lub Pani temat. Ma Pan lub Pani minutę na przygotowanie, potem proszę mówić minutę lub dwie. ${task}`,
        start: 'Dobrze. Proszę zaczynać.',
        part3: 'Część trzecia. Teraz zadam kilka pytań na ten temat.',
        end: 'Dziękuję. Egzamin się skończył.',
        youShould: 'Proszę powiedzieć o:',
      },
      fillers: '(^|\\s)(y+|e+|eee+|hmm+|no|jakby|wiesz)(?=\\s|$)',
      writing: [
        { id: 'list', title: 'List / e-mail — xat', minWords: 70, minutes: 20, format: "Rasmiy yoki norasmiy xat (70-120 so'z): vaziyat va 3 ta nuqta." },
        { id: 'opinia', title: 'Opinia — fikr', minWords: 100, minutes: 30, format: "B1/B2: mavzu bo'yicha o'z fikri, sabablar va misol (100-180 so'z)." },
      ],
    },
    fr: {
      exam: 'DELF',
      scale: 'cefr',
      speakName: 'Production orale (DELF formatida)',
      parts: ['Entretien', 'Monologue', 'Discussion'],
      phrases: {
        part1: (t) => `Première partie. Parlons du thème : ${t}.`,
        cue: (task) => `Maintenant, je vous donne un sujet. Vous avez une minute pour vous préparer, puis vous parlez une à deux minutes. ${task}`,
        start: "Très bien. Vous pouvez commencer.",
        part3: 'Troisième partie. Je vais vous poser quelques questions sur ce thème.',
        end: "Merci. L'examen est terminé.",
        youShould: 'Parlez de :',
      },
      fillers: "(^|\\s)(euh+|bah|ben|bon|genre|en fait|du coup)(?=\\s|$)",
      writing: [
        { id: 'lettre', title: 'Lettre / e-mail — xat', minWords: 60, minutes: 20, format: "DELF A2/B1: do'stga yoki rasmiy xat (60-160 so'z, darajaga qarab), 3 ta nuqta." },
        { id: 'opinion', title: 'Opinion — fikr', minWords: 120, minutes: 30, format: "DELF B1/B2: forum yoki gazetaga fikr bildiruvchi matn (160-250 so'z). Boshlang'ich darajada qisqaroq." },
      ],
    },
    es: {
      exam: 'DELE',
      scale: 'cefr',
      speakName: 'Expresión oral (DELE formatida)',
      parts: ['Entrevista', 'Monólogo', 'Conversación'],
      phrases: {
        part1: (t) => `Primera parte. Hablemos del tema: ${t}.`,
        cue: (task) => `Ahora le doy un tema. Tiene un minuto para prepararse y luego hable uno o dos minutos. ${task}`,
        start: 'Muy bien. Puede empezar.',
        part3: 'Tercera parte. Ahora le haré algunas preguntas sobre este tema.',
        end: 'Gracias. El examen ha terminado.',
        youShould: 'Hable sobre:',
      },
      fillers: '(^|\\s)(eh+|em+|este|pues|o sea|bueno|vale)(?=\\s|$)',
      writing: [
        { id: 'correo', title: 'Correo — xat', minWords: 60, minutes: 20, format: "DELE A2/B1: do'stga yoki rasmiy xat (70-150 so'z, darajaga qarab), 3 ta nuqta." },
        { id: 'opinion', title: 'Opinión — fikr', minWords: 100, minutes: 30, format: "DELE B1/B2: blog yoki forum uchun fikr bildiruvchi matn (100-180 so'z)." },
      ],
    },
    zh: {
      exam: 'HSK',
      scale: 'cefr',
      speakName: '口语 (HSKK formatida)',
      parts: ['自我介绍', '独白', '讨论'],
      phrases: {
        part1: (t) => `第一部分。我们来谈谈${t}。`,
        cue: (task) => `现在给你一个题目。你有一分钟准备，然后说一到两分钟。${task}`,
        start: '好。请现在开始。',
        part3: '第三部分。关于这个题目，我再问你几个问题。',
        end: '谢谢。考试结束了。',
        youShould: '请说说：',
      },
      fillers: '(嗯+|呃+|那个|就是|然后)',
      writing: [
        { id: 'duanwen', title: '短文 — qisqa matn', minWords: 40, minutes: 20, format: "HSK 3-4 yozish qismiga o'xshash: berilgan so'zlar yoki mavzu bo'yicha qisqa matn (60-100 iyeroglif, ~40-70 so'z)." },
        { id: 'yijian', title: '看法 — fikr', minWords: 80, minutes: 30, format: "HSK 5 yozish qismiga o'xshash: mavzu bo'yicha o'z fikri (≈80 so'z / 120-150 iyeroglif). Boshlang'ich darajada qisqaroq." },
      ],
    },
  };

  // IELTS qoidasi: o'rtacha eng yaqin 0.5 ga (.25 → .5, .75 → keyingi butun). CEFR shkalasi ham shunday.
  function overall(bands) {
    if (!bands.length) return 0;
    const avg = bands.reduce((n, b) => n + b, 0) / bands.length;
    return Math.floor(avg * 2 + 0.5) / 2;
  }

  // Ko'rsatish: band — «6.5»; CEFR — «B1» / «B1+».
  function label(scale, v) {
    if (scale === 'band') return Number.isInteger(v) ? `${v}.0` : String(v);
    const base = Math.floor(v);
    return `${CEFR[Math.max(0, Math.min(6, base))]}${v - base >= 0.5 && base < 6 ? '+' : ''}`;
  }

  const maxOf = (scale) => (scale === 'band' ? 9 : 6);

  const API = { EXAMS, LEVELS, CEFR, SPEAK_CRITERIA, WRITE_CRITERIA, overall, label, maxOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.PREP = API;
})(typeof window !== 'undefined' ? window : globalThis);
