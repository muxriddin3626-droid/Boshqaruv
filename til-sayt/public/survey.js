// Ro'yxatdan o'tish so'rovnomasi (anketa). Savollar o'rganilayotgan tilda (11 tildan birida),
// ostida o'zbekcha tarjima. Javoblar sozlamalarni to'ldiradi va ustozga o'quvchini tanitadi.
window.Survey = (() => {
  const App = window.App;
  const $ = (id) => document.getElementById(id);
  const key = (lang) => `tu-profile-${lang}`;

  // t: { ru, de, ko, uz } — matn to'rt tilda.
  const PROFS = [
    { id: 'builder', icon: '👷', ru: 'Строитель', de: 'Bauarbeiter', en: "Builder", ko: '건설 노동자', tr: "İnşaat işçisi", ar: "عامل بناء", zh: "建筑工人", ja: "建設作業員", pl: "Budowlaniec", fr: "Ouvrier du bâtiment", es: "Albañil", uz: 'Quruvchi' },
    { id: 'driver', icon: '🚕', ru: 'Водитель', de: 'Fahrer', en: "Driver", ko: '운전기사', tr: "Şoför", ar: "سائق", zh: "司机", ja: "運転手", pl: "Kierowca", fr: "Chauffeur", es: "Conductor", uz: 'Haydovchi' },
    { id: 'cook', icon: '👨‍🍳', ru: 'Повар, официант', de: 'Koch, Kellner', en: "Cook, waiter", ko: '요리사, 서빙 직원', tr: "Aşçı, garson", ar: "طباخ، نادل", zh: "厨师，服务员", ja: "調理師、ウェイター", pl: "Kucharz, kelner", fr: "Cuisinier, serveur", es: "Cocinero, camarero", uz: 'Oshpaz, ofitsiant' },
    { id: 'seller', icon: '🛒', ru: 'Продавец, кассир', de: 'Verkäufer, Kassierer', en: "Shop assistant, cashier", ko: '판매원, 계산원', tr: "Satış elemanı, kasiyer", ar: "بائع، أمين صندوق", zh: "售货员，收银员", ja: "販売員、レジ係", pl: "Sprzedawca, kasjer", fr: "Vendeur, caissier", es: "Dependiente, cajero", uz: 'Sotuvchi, kassir' },
    { id: 'courier', icon: '📦', ru: 'Курьер, кладовщик', de: 'Kurier, Lagerarbeiter', en: "Courier, warehouse worker", ko: '택배 기사, 창고 직원', tr: "Kurye, depo işçisi", ar: "مندوب توصيل، عامل مستودع", zh: "快递员，仓库工人", ja: "配達員、倉庫作業員", pl: "Kurier, magazynier", fr: "Livreur, magasinier", es: "Repartidor, mozo de almacén", uz: 'Kuryer, omborchi' },
    { id: 'nurse', icon: '🧑‍⚕️', ru: 'Медсестра, сиделка', de: 'Pflegekraft', en: "Carer, nurse", ko: '간병인', tr: "Hasta bakıcı, hemşire", ar: "ممرض، مقدم رعاية", zh: "护工，护士", ja: "介護士、看護師", pl: "Opiekun, pielęgniarka", fr: "Aide-soignant, infirmier", es: "Cuidador, enfermero", uz: 'Hamshira, parvarishchi' },
    { id: 'factory', icon: '🏭', ru: 'Рабочий на заводе', de: 'Fabrikarbeiter', en: "Factory worker", ko: '공장 근로자', tr: "Fabrika işçisi", ar: "عامل مصنع", zh: "工厂工人", ja: "工場作業員", pl: "Pracownik fabryki", fr: "Ouvrier d'usine", es: "Operario de fábrica", uz: 'Zavod ishchisi' },
    { id: 'cleaner', icon: '🧹', ru: 'Уборщик', de: 'Reinigungskraft', en: "Cleaner", ko: '청소원', tr: "Temizlik görevlisi", ar: "عامل نظافة", zh: "清洁工", ja: "清掃員", pl: "Sprzątacz", fr: "Agent d'entretien", es: "Limpiador", uz: 'Tozalash xizmati' },
    { id: 'student', icon: '🎓', ru: 'Студент', de: 'Student', en: "Student", ko: '학생', tr: "Öğrenci", ar: "طالب", zh: "学生", ja: "学生", pl: "Student", fr: "Étudiant", es: "Estudiante", uz: 'Talaba' },
    { id: 'other', icon: '✨', ru: 'Другое', de: 'Etwas anderes', en: "Something else", ko: '기타', tr: "Başka bir şey", ar: "شيء آخر", zh: "其他", ja: "その他", pl: "Coś innego", fr: "Autre chose", es: "Otra cosa", uz: 'Boshqa' },
  ];

  const QUESTIONS = [
    {
      id: 'name',
      type: 'text',
      q: { ru: 'Как вас зовут?', de: 'Wie heißen Sie?', en: "What's your name?", ko: '이름이 뭐예요?', tr: "Adınız ne?", ar: "ما اسمك؟", zh: "你叫什么名字？", ja: "お名前は何ですか？", pl: "Jak masz na imię?", fr: "Comment vous appelez-vous ?", es: "¿Cómo te llamas?", uz: 'Ismingiz nima?' },
      hint: { ru: 'Меня зовут ...', de: 'Ich heiße ...', en: "My name is ...", ko: '제 이름은 ...예요.', tr: "Benim adım ...", ar: "اسمي ...", zh: "我叫……", ja: "私の名前は…です。", pl: "Mam na imię ...", fr: "Je m'appelle ...", es: "Me llamo ...", uz: 'Javob: «Mening ismim ...»' },
      placeholder: { ru: 'Например: Мухриддин', de: 'Zum Beispiel: Muxriddin', en: "For example: Muxriddin", ko: '예: Muxriddin', tr: "Örneğin: Muxriddin", ar: "مثلًا: Muxriddin", zh: "例如：Muxriddin", ja: "例：Muxriddin", pl: "Na przykład: Muxriddin", fr: "Par exemple : Muxriddin", es: "Por ejemplo: Muxriddin" },
      required: true,
    },
    {
      id: 'age',
      type: 'one',
      q: { ru: 'Сколько вам лет?', de: 'Wie alt sind Sie?', en: "How old are you?", ko: '몇 살이에요?', tr: "Kaç yaşındasınız?", ar: "كم عمرك؟", zh: "你多大了？", ja: "何歳ですか？", pl: "Ile masz lat?", fr: "Quel âge avez-vous ?", es: "¿Cuántos años tienes?", uz: 'Yoshingiz nechida?' },
      options: [
        { id: 'u18', ru: 'до 18 лет', de: 'unter 18', en: "under 18", ko: '18세 미만', tr: "18 yaşından küçük", ar: "أقل من ١٨", zh: "18岁以下", ja: "18歳未満", pl: "poniżej 18 lat", fr: "moins de 18 ans", es: "menos de 18", uz: "18 yoshgacha" },
        { id: '18_25', ru: '18–25 лет', de: '18–25 Jahre', en: "18–25", ko: '18–25세', tr: "18–25 yaş", ar: "١٨–٢٥ سنة", zh: "18–25岁", ja: "18〜25歳", pl: "18–25 lat", fr: "18–25 ans", es: "18–25 años", uz: '18–25 yosh' },
        { id: '26_35', ru: '26–35 лет', de: '26–35 Jahre', en: "26–35", ko: '26–35세', tr: "26–35 yaş", ar: "٢٦–٣٥ سنة", zh: "26–35岁", ja: "26〜35歳", pl: "26–35 lat", fr: "26–35 ans", es: "26–35 años", uz: '26–35 yosh' },
        { id: '36_50', ru: '36–50 лет', de: '36–50 Jahre', en: "36–50", ko: '36–50세', tr: "36–50 yaş", ar: "٣٦–٥٠ سنة", zh: "36–50岁", ja: "36〜50歳", pl: "36–50 lat", fr: "36–50 ans", es: "36–50 años", uz: '36–50 yosh' },
        { id: '50p', ru: 'больше 50', de: 'über 50', en: "over 50", ko: '50세 이상', tr: "50'den büyük", ar: "أكثر من ٥٠", zh: "50岁以上", ja: "50歳以上", pl: "powyżej 50", fr: "plus de 50 ans", es: "más de 50", uz: "50 dan katta" },
      ],
      optional: true,
    },
    {
      id: 'city',
      type: 'text',
      q: { ru: 'Откуда вы?', de: 'Woher kommen Sie?', en: "Where are you from?", ko: '어디에서 왔어요?', tr: "Nerelisiniz?", ar: "من أين أنت؟", zh: "你是哪里人？", ja: "どこから来ましたか？", pl: "Skąd jesteś?", fr: "D'où venez-vous ?", es: "¿De dónde eres?", uz: 'Qayerdansiz?' },
      hint: { ru: 'Я из Ташкента.', de: 'Ich komme aus Taschkent.', en: "I'm from Tashkent.", ko: '저는 타슈켄트에서 왔어요.', tr: "Taşkentliyim.", ar: "أنا من طشقند.", zh: "我是塔什干人。", ja: "タシケントから来ました。", pl: "Jestem z Taszkentu.", fr: "Je viens de Tachkent.", es: "Soy de Taskent.", uz: 'Javob: «Men Toshkentdanman»' },
      placeholder: { ru: 'Например: Самарканд', de: 'Zum Beispiel: Samarkand', en: "For example: Samarkand", ko: '예: 사마르칸트', tr: "Örneğin: Semerkant", ar: "مثلًا: سمرقند", zh: "例如：撒马尔罕", ja: "例：サマルカンド", pl: "Na przykład: Samarkanda", fr: "Par exemple : Samarcande", es: "Por ejemplo: Samarcanda" },
      optional: true,
    },
    {
      id: 'goal',
      type: 'one',
      q: { ru: 'Зачем вы учите русский язык?', de: 'Warum lernen Sie Deutsch?', en: "Why are you learning English?", ko: '왜 한국어를 배워요?', tr: "Neden Türkçe öğreniyorsunuz?", ar: "لماذا تتعلم العربية؟", zh: "你为什么学中文？", ja: "どうして日本語を勉強していますか？", pl: "Dlaczego uczysz się polskiego?", fr: "Pourquoi apprenez-vous le français ?", es: "¿Por qué estudias español?", uz: { ru: "Rus tilini nima uchun o'rganyapsiz?", de: "Nemis tilini nima uchun o'rganyapsiz?", ko: "Koreys tilini nima uchun o'rganyapsiz?", en: "Ingliz tilini nima uchun o'rganyapsiz?", tr: "Turk tilini nima uchun o'rganyapsiz?", ar: "Arab tilini nima uchun o'rganyapsiz?", zh: "Xitoy tilini nima uchun o'rganyapsiz?", ja: "Yapon tilini nima uchun o'rganyapsiz?", pl: "Polyak tilini nima uchun o'rganyapsiz?", fr: "Fransuz tilini nima uchun o'rganyapsiz?", es: "Ispan tilini nima uchun o'rganyapsiz?" } },
      options: [
        { id: 'patent', only: 'ru', icon: '🛂', ru: 'Работать в России (патент)', uz: "Rossiyada ishlash (patent)" },
        { id: 'ielts', only: 'en', icon: '🎓', en: 'IELTS / CEFR exam, a grant', uz: "IELTS / CEFR imtihoni, grant" },
        { id: 'eps', only: 'ko', icon: '🏭', ko: '한국에서 일하기 (EPS-TOPIK)', uz: 'Koreyada ishlash (EPS-TOPIK)' },
        { id: 'turkey', only: 'tr', icon: '🇹🇷', tr: "Türkiye'de çalışmak veya okumak", uz: "Turkiyada ishlash yoki o'qish" },
        { id: 'gulf', only: 'ar', icon: '🏙️', ar: 'العمل في دول الخليج', uz: 'Arab davlatlarida ishlash (BAA, Saudiya, Qatar)' },
        { id: 'japan', only: 'ja', icon: '🗾', ja: '日本で働くこと (特定技能)', uz: 'Yaponiyada ishlash (Tokutei Ginou, JFT-Basic)' },
        { id: 'poland', only: 'pl', icon: '🇵🇱', pl: 'Praca w Polsce i w UE', uz: 'Polsha va Yevropada ishlash' },
        { id: 'studyabroad', only: ['fr', 'es'], icon: '🎓', fr: 'Étudier en France ou au Canada', es: 'Estudiar en España', uz: "Chet elda o'qish (grant, universitet)" },
        { id: 'trade', only: ['tr', 'ar', 'zh'], icon: '🤝', tr: 'Ticaret, iş bağlantıları', ar: 'التجارة والأعمال', zh: '做生意，进出口', uz: 'Savdo, biznes, import-eksport' },
        { id: 'work', icon: '💼', ru: 'Для работы', de: 'Für die Arbeit in Deutschland', en: "For work", ko: '일하려고요', tr: "İş için", ar: "للعمل", zh: "为了工作", ja: "仕事のため", pl: "Do pracy", fr: "Pour le travail", es: "Para trabajar", uz: 'Ish uchun' },
        { id: 'study', icon: '🎓', ru: 'Для учёбы', de: 'Zum Studium', en: "For study", ko: '공부하려고요', tr: "Okumak için", ar: "للدراسة", zh: "为了学习", ja: "留学のため", pl: "Na studia", fr: "Pour les études", es: "Para estudiar", uz: "O'qish uchun" },
        { id: 'family', icon: '👨‍👩‍👧', ru: 'Семья, переезд', de: 'Familie, Umzug', en: "Family, moving abroad", ko: '가족, 이사', tr: "Aile, taşınma", ar: "العائلة، الانتقال", zh: "家庭，搬家", ja: "家族、引っ越し", pl: "Rodzina, przeprowadzka", fr: "Famille, déménagement", es: "Familia, mudanza", uz: "Oila, ko'chib o'tish" },
        { id: 'exam', icon: '📜', ru: 'Сдать экзамен (ТРКИ)', de: 'Prüfung bestehen (Goethe)', en: "To pass an exam (IELTS, CEFR)", ko: '시험 합격 (TOPIK)', tr: "Sınavı geçmek (TYS)", ar: "اجتياز امتحان", zh: "通过考试 (HSK)", ja: "試験に合格するため (JLPT)", pl: "Zdać egzamin (certyfikat B1)", fr: "Réussir un examen (DELF)", es: "Aprobar un examen (DELE)", uz: 'Imtihon topshirish' },
        { id: 'travel', icon: '✈️', ru: 'Для путешествий', de: 'Zum Reisen', en: "For travel", ko: '여행하려고요', tr: "Seyahat için", ar: "للسفر", zh: "为了旅游", ja: "旅行のため", pl: "Do podróży", fr: "Pour voyager", es: "Para viajar", uz: 'Sayohat uchun' },
        { id: 'self', icon: '💡', ru: 'Для себя', de: 'Für mich', en: "For myself", ko: '그냥 좋아서요', tr: "Kendim için", ar: "لنفسي", zh: "为了自己", ja: "自分のため", pl: "Dla siebie", fr: "Pour moi", es: "Para mí", uz: "O'zim uchun" },
      ],
      required: true,
    },
    {
      id: 'level',
      type: 'one',
      q: { ru: 'Как хорошо вы знаете русский?', de: 'Wie gut sprechen Sie Deutsch?', en: "How good is your English?", ko: '한국어를 얼마나 잘해요?', tr: "Türkçeniz ne kadar iyi?", ar: "ما مستوى لغتك العربية؟", zh: "你的中文怎么样？", ja: "日本語はどのくらいできますか？", pl: "Jak dobrze znasz polski?", fr: "Quel est votre niveau de français ?", es: "¿Qué tal hablas español?", uz: { ru: 'Rus tilini qanchalik bilasiz?', de: 'Nemis tilini qanchalik bilasiz?', ko: 'Koreys tilini qanchalik bilasiz?', en: 'Ingliz tilini qanchalik bilasiz?', tr: 'Turk tilini qanchalik bilasiz?', ar: 'Arab tilini qanchalik bilasiz?', zh: 'Xitoy tilini qanchalik bilasiz?', ja: 'Yapon tilini qanchalik bilasiz?', pl: 'Polyak tilini qanchalik bilasiz?', fr: 'Fransuz tilini qanchalik bilasiz?', es: 'Ispan tilini qanchalik bilasiz?' } },
      options: [
        { id: 'zero', icon: '🌱', ru: 'Начинаю с нуля', de: 'Ich fange bei null an', en: "I'm starting from zero", ko: '처음부터 시작해요', tr: "Sıfırdan başlıyorum", ar: "أبدأ من الصفر", zh: "我从零开始", ja: "ゼロから始めます", pl: "Zaczynam od zera", fr: "Je commence à zéro", es: "Empiezo desde cero", uz: 'Noldan boshlayapman' },
        { id: 'little', icon: '🌿', ru: 'Немного знаю', de: 'Ein bisschen', en: "A little", ko: '조금 알아요', tr: "Biraz biliyorum", ar: "أعرف قليلًا", zh: "会一点儿", ja: "少しできます", pl: "Trochę", fr: "Un peu", es: "Un poco", uz: 'Biroz bilaman' },
        { id: 'middle', icon: '🌳', ru: 'Средний уровень', de: 'Mittelstufe', en: "Intermediate", ko: '중급이에요', tr: "Orta seviye", ar: "مستوى متوسط", zh: "中级", ja: "中級です", pl: "Średnio", fr: "Niveau intermédiaire", es: "Nivel intermedio", uz: "O'rta daraja" },
        { id: 'good', icon: '🏔️', ru: 'Хорошо говорю', de: 'Ich spreche gut', en: "I speak well", ko: '잘해요', tr: "İyi konuşuyorum", ar: "أتكلم جيدًا", zh: "我说得不错", ja: "よく話せます", pl: "Mówię dobrze", fr: "Je parle bien", es: "Hablo bien", uz: 'Yaxshi gapiraman' },
      ],
      required: true,
    },
    {
      id: 'prof',
      type: 'one',
      q: { ru: 'Кем вы работаете или хотите работать?', de: 'Was sind Sie von Beruf oder was möchten Sie werden?', en: "What do you do, or what would you like to do?", ko: '무슨 일을 해요? 아니면 무슨 일을 하고 싶어요?', tr: "Ne iş yapıyorsunuz veya ne iş yapmak istiyorsunuz?", ar: "ما عملك، أو ماذا تريد أن تعمل؟", zh: "你做什么工作？或者想做什么工作？", ja: "お仕事は何ですか？何の仕事をしたいですか？", pl: "Kim jesteś z zawodu lub kim chcesz pracować?", fr: "Quel est votre métier, ou que voulez-vous faire ?", es: "¿En qué trabajas o en qué quieres trabajar?", uz: 'Kim bo\'lib ishlaysiz yoki ishlamoqchisiz?' },
      options: PROFS,
      optional: true,
    },
    {
      id: 'minutes',
      type: 'one',
      q: { ru: 'Сколько минут в день вы хотите заниматься?', de: 'Wie viele Minuten pro Tag möchten Sie lernen?', en: "How many minutes a day do you want to study?", ko: '하루에 몇 분 공부하고 싶어요?', tr: "Günde kaç dakika çalışmak istiyorsunuz?", ar: "كم دقيقة تريد أن تدرس في اليوم؟", zh: "你每天想学习几分钟？", ja: "一日に何分勉強したいですか？", pl: "Ile minut dziennie chcesz się uczyć?", fr: "Combien de minutes par jour voulez-vous étudier ?", es: "¿Cuántos minutos al día quieres estudiar?", uz: 'Kuniga necha daqiqa shug\'ullanmoqchisiz?' },
      options: [
        { id: '5', icon: '☕', ru: '5 минут', de: '5 Minuten', en: "5 minutes", ko: '5분', tr: "5 dakika", ar: "٥ دقائق", zh: "5分钟", ja: "5分", pl: "5 minut", fr: "5 minutes", es: "5 minutos", uz: '5 daqiqa' },
        { id: '10', icon: '🙂', ru: '10 минут', de: '10 Minuten', en: "10 minutes", ko: '10분', tr: "10 dakika", ar: "١٠ دقائق", zh: "10分钟", ja: "10分", pl: "10 minut", fr: "10 minutes", es: "10 minutos", uz: '10 daqiqa' },
        { id: '20', icon: '💪', ru: '20 минут', de: '20 Minuten', en: "20 minutes", ko: '20분', tr: "20 dakika", ar: "٢٠ دقيقة", zh: "20分钟", ja: "20分", pl: "20 minut", fr: "20 minutes", es: "20 minutos", uz: '20 daqiqa' },
        { id: '30', icon: '🚀', ru: '30 минут и больше', de: '30 Minuten und mehr', en: "30 minutes or more", ko: '30분 이상', tr: "30 dakika ve daha fazla", ar: "٣٠ دقيقة أو أكثر", zh: "30分钟以上", ja: "30分以上", pl: "30 minut i więcej", fr: "30 minutes ou plus", es: "30 minutos o más", uz: '30 daqiqa va ko\'proq' },
      ],
      required: true,
    },
    {
      id: 'interests',
      type: 'many',
      q: { ru: 'Что вам интересно?', de: 'Was interessiert Sie?', en: "What are you interested in?", ko: '무엇에 관심이 있어요?', tr: "Neyle ilgileniyorsunuz?", ar: "ما الذي يهمك؟", zh: "你对什么感兴趣？", ja: "何に興味がありますか？", pl: "Co cię interesuje?", fr: "Qu'est-ce qui vous intéresse ?", es: "¿Qué te interesa?", uz: 'Sizga nima qiziq? (bir nechtasini tanlang)' },
      options: [
        { id: 'football', icon: '⚽', ru: 'Футбол', de: 'Fußball', en: "Football", ko: '축구', tr: "Futbol", ar: "كرة القدم", zh: "足球", ja: "サッカー", pl: "Piłka nożna", fr: "Football", es: "Fútbol", uz: 'Futbol' },
        { id: 'sport', icon: '🏋️', ru: 'Спорт', de: 'Sport', en: "Sport", ko: '운동', tr: "Spor", ar: "الرياضة", zh: "运动", ja: "スポーツ", pl: "Sport", fr: "Sport", es: "Deporte", uz: 'Sport' },
        { id: 'films', icon: '🎬', ru: 'Кино', de: 'Filme', en: "Films", ko: '영화', tr: "Filmler", ar: "الأفلام", zh: "电影", ja: "映画", pl: "Filmy", fr: "Cinéma", es: "Cine", uz: 'Kino' },
        { id: 'music', icon: '🎵', ru: 'Музыка', de: 'Musik', en: "Music", ko: '음악', tr: "Müzik", ar: "الموسيقى", zh: "音乐", ja: "音楽", pl: "Muzyka", fr: "Musique", es: "Música", uz: 'Musiqa' },
        { id: 'food', icon: '🍲', ru: 'Еда, кухня', de: 'Essen, Kochen', en: "Food, cooking", ko: '음식, 요리', tr: "Yemek, mutfak", ar: "الطعام، الطبخ", zh: "美食，做饭", ja: "食べ物、料理", pl: "Jedzenie, gotowanie", fr: "Cuisine", es: "Comida, cocina", uz: 'Ovqat, oshpazlik' },
        { id: 'travel', icon: '🧳', ru: 'Путешествия', de: 'Reisen', en: "Travel", ko: '여행', tr: "Seyahat", ar: "السفر", zh: "旅游", ja: "旅行", pl: "Podróże", fr: "Voyages", es: "Viajes", uz: 'Sayohat' },
        { id: 'tech', icon: '📱', ru: 'Технологии', de: 'Technik', en: "Technology", ko: '기술', tr: "Teknoloji", ar: "التكنولوجيا", zh: "科技", ja: "テクノロジー", pl: "Technologia", fr: "Technologie", es: "Tecnología", uz: 'Texnologiya' },
        { id: 'cars', icon: '🚗', ru: 'Машины', de: 'Autos', en: "Cars", ko: '자동차', tr: "Arabalar", ar: "السيارات", zh: "汽车", ja: "車", pl: "Samochody", fr: "Voitures", es: "Coches", uz: 'Mashinalar' },
        { id: 'family', icon: '🏡', ru: 'Семья', de: 'Familie', en: "Family", ko: '가족', tr: "Aile", ar: "العائلة", zh: "家庭", ja: "家族", pl: "Rodzina", fr: "Famille", es: "Familia", uz: 'Oila' },
        { id: 'nature', icon: '🌄', ru: 'Природа', de: 'Natur', en: "Nature", ko: '자연', tr: "Doğa", ar: "الطبيعة", zh: "大自然", ja: "自然", pl: "Przyroda", fr: "Nature", es: "Naturaleza", uz: 'Tabiat' },
        { id: 'books', icon: '📚', ru: 'Книги', de: 'Bücher', en: "Books", ko: '책', tr: "Kitaplar", ar: "الكتب", zh: "书", ja: "本", pl: "Książki", fr: "Livres", es: "Libros", uz: 'Kitoblar' },
        { id: 'games', icon: '🎮', ru: 'Игры', de: 'Spiele', en: "Games", ko: '게임', tr: "Oyunlar", ar: "الألعاب", zh: "游戏", ja: "ゲーム", pl: "Gry", fr: "Jeux", es: "Juegos", uz: "O'yinlar" },
      ],
      optional: true,
    },
    {
      id: 'mode',
      type: 'one',
      q: { ru: 'Какой учитель вам нравится?', de: 'Was für einen Lehrer möchten Sie?', en: "What kind of teacher do you like?", ko: '어떤 선생님이 좋아요?', tr: "Nasıl bir öğretmen seversiniz?", ar: "أي نوع من المعلمين تحب؟", zh: "你喜欢什么样的老师？", ja: "どんな先生が好きですか？", pl: "Jakiego nauczyciela lubisz?", fr: "Quel type de professeur aimez-vous ?", es: "¿Qué tipo de profesor te gusta?", uz: 'Qanday ustoz yoqadi?' },
      options: [
        { id: 'kind', icon: '😊', ru: 'Добрый и терпеливый', de: 'Freundlich und geduldig', en: "Kind and patient", ko: '친절하고 인내심 있는 선생님', tr: "Nazik ve sabırlı", ar: "لطيف وصبور", zh: "亲切、有耐心", ja: "やさしくて我慢強い先生", pl: "Miły i cierpliwy", fr: "Gentil et patient", es: "Amable y paciente", uz: 'Mehribon va sabrli' },
        { id: 'strict', icon: '🔥', ru: 'Строгий, но весёлый', de: 'Streng, aber lustig', en: "Strict but funny", ko: '엄격하지만 재미있는 선생님', tr: "Sert ama eğlenceli", ar: "صارم لكن مرح", zh: "严格但有趣", ja: "厳しいけど面白い先生", pl: "Surowy, ale zabawny", fr: "Sévère mais drôle", es: "Estricto pero divertido", uz: "Qattiqqo'l, lekin hazilkash" },
      ],
      required: true,
    },
  ];

  const UI = {
    ru: { next: 'Дальше', back: 'Назад', skip: 'Пропустить', done: 'Готово!', start: 'Начать!', title: 'Анкета', plan: 'Ваш план', step: 'Вопрос' },
    de: { next: 'Weiter', back: 'Zurück', skip: 'Überspringen', done: 'Fertig!', start: "Los geht's!", title: 'Fragebogen', plan: 'Ihr Plan', step: 'Frage' },
    en: { next: 'Next', back: 'Back', skip: 'Skip', done: 'Done!', start: "Let's start!", title: 'Questionnaire', plan: 'Your plan', step: 'Question' },
    ko: { next: '다음', back: '이전', skip: '건너뛰기', done: '완료!', start: '시작해요!', title: '설문', plan: '나의 계획', step: '질문' },
    tr: { next: 'İleri', back: 'Geri', skip: 'Atla', done: 'Tamam!', start: 'Başlayalım!', title: 'Anket', plan: 'Planınız', step: 'Soru' },
    ar: { next: 'التالي', back: 'رجوع', skip: 'تخطٍّ', done: 'تمّ!', start: 'لنبدأ!', title: 'استبيان', plan: 'خطتك', step: 'سؤال' },
    ja: { next: '次へ', back: '戻る', skip: 'スキップ', done: '完了！', start: '始めましょう！', title: 'アンケート', plan: 'あなたのプラン', step: '質問' },
    pl: { next: 'Dalej', back: 'Wstecz', skip: 'Pomiń', done: 'Gotowe!', start: 'Zaczynamy!', title: 'Ankieta', plan: 'Twój plan', step: 'Pytanie' },
    fr: { next: 'Suivant', back: 'Retour', skip: 'Passer', done: 'Terminé !', start: "C'est parti !", title: 'Questionnaire', plan: 'Votre plan', step: 'Question' },
    es: { next: 'Siguiente', back: 'Atrás', skip: 'Omitir', done: '¡Listo!', start: '¡Empecemos!', title: 'Cuestionario', plan: 'Tu plan', step: 'Pregunta' },
    zh: { next: '下一步', back: '返回', skip: '跳过', done: '完成！', start: '开始吧！', title: '问卷', plan: '你的计划', step: '问题' },
  };

  const LEVEL_TO_SETTING = { zero: 'a1', little: 'auto', middle: 'b1', good: 'b2' };
  const GOAL_TO_TOPIC = { patent: 'migrant', eps: 'migrant', ielts: 'free', work: 'job', study: 'free', family: 'meet', exam: 'free', travel: 'travel', self: 'free', turkey: 'migrant', gulf: 'migrant', trade: 'trade', japan: 'migrant', poland: 'migrant', studyabroad: 'free' };
  const MINUTES_TO_XP = { 5: 20, 10: 50, 20: 100, 30: 100 };

  const get = (lang) => App.loadStored(key(lang));
  const done = (lang) => Boolean((get(lang) || {}).done);

  // Ustozga yuboriladigan qisqa profil.
  function profile(lang) {
    const p = get(lang);
    if (!p || !p.done) return null;
    return { name: p.name, age: p.age, city: p.city, goal: p.goal, level: p.level, prof: p.prof, interests: p.interests || [] };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- Anketa jarayoni ----------

  let lang = null;
  let answers = {};
  let step = 0;
  let onFinish = null;

  const questions = () => QUESTIONS;
  const optionsFor = (q) => (q.options || []).filter((o) => !o.only || [].concat(o.only).includes(lang));
  const tr = (obj) => (obj && (obj[lang] || obj.ru)) || '';

  function start(nextLang, finish) {
    lang = nextLang;
    onFinish = finish || null;
    const prev = get(lang) || {};
    answers = { ...prev };
    if (!answers.name) {
      const me = window.AccountUI && window.AccountUI.me();
      const tgName = me && me.user && me.user.firstName;
      const certName = App.loadStored('tu-name');
      const guess = tgName || (certName ? String(certName).split(' ')[0] : '');
      // Nemischa va koreyscha anketaga kirillcha ismni qo'ymaymiz (ruscha anketada lotincha ham bo'laveradi).
      answers.name = lang !== 'ru' && /[\u0400-\u04FF]/.test(guess) ? '' : guess;
    }
    step = 0;
    render();
    App.show('survey');
  }

  function isAnswered(q) {
    const v = answers[q.id];
    if (q.type === 'many') return true;
    return typeof v === 'string' && v.trim() !== '';
  }

  function render() {
    const list = questions();
    const ui = UI[lang];
    const body = $('surveyBody');
    body.textContent = '';
    $('surveyTitle').textContent = `📝 ${ui.title}`;
    $('surveyProgress').style.width = `${Math.round((step / list.length) * 100)}%`;

    if (step >= list.length) return renderPlan();

    const q = list[step];
    $('surveyStep').textContent = `${ui.step} ${step + 1} / ${list.length}`;
    Face.set($('surveyFace'), step === 0 ? 'happy' : ['calm', 'happy', 'thinking', 'excited'][step % 4]);

    const head = el('div', 'survey-q');
    const qh = el('h1', '', tr(q.q));
    qh.dir = 'auto';
    head.appendChild(qh);
    const say = el('button', 'icon-btn', '🔊');
    say.type = 'button';
    say.setAttribute('aria-label', 'Eshitish');
    say.addEventListener('click', () => App.speak([{ lang, text: tr(q.q) }]));
    head.appendChild(say);
    body.appendChild(head);
    // O'zbekcha tarjima: ba'zi savollarda tilga qarab farq qiladi (rus / nemis / koreys).
    const uz = typeof q.q.uz === 'object' ? q.q.uz[lang] : q.q.uz;
    body.appendChild(el('p', 'survey-uz', `🇺🇿 ${uz}`));

    if (q.type === 'text') {
      if (q.hint) body.appendChild(el('p', 'survey-hint', `💬 ${tr(q.hint)}  ·  ${q.hint.uz}`));
      const input = el('input', 'survey-input');
      input.type = 'text';
      input.maxLength = 40;
      input.placeholder = tr(q.placeholder);
      input.value = answers[q.id] || '';
      input.addEventListener('input', () => {
        answers[q.id] = input.value;
        updateNav();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && isAnswered(q)) next();
      });
      body.appendChild(input);
      setTimeout(() => input.focus(), 50);
    } else {
      const grid = el('div', `survey-options${q.type === 'many' ? ' many' : ''}`);
      for (const o of optionsFor(q)) {
        const selected = q.type === 'many' ? (answers[q.id] || []).includes(o.id) : answers[q.id] === o.id;
        const b = el('button', `survey-option${selected ? ' selected' : ''}`);
        b.type = 'button';
        if (o.icon) b.appendChild(el('span', 'so-icon', o.icon));
        const t = el('span', 'so-text');
        const ob = el('b', '', tr(o));
        ob.dir = 'auto';
        t.appendChild(ob);
        t.appendChild(el('span', '', o.uz));
        b.appendChild(t);
        b.addEventListener('click', () => {
          if (q.type === 'many') {
            const set = new Set(answers[q.id] || []);
            if (set.has(o.id)) set.delete(o.id);
            else if (set.size < 6) set.add(o.id);
            answers[q.id] = [...set];
            render();
          } else {
            answers[q.id] = o.id;
            App.speak([{ lang, text: tr(o) }]);
            render();
            // Bitta javobli savolda tanlangach o'zi keyingisiga o'tadi.
            setTimeout(() => {
              if (questions()[step] === q) next();
            }, 450);
          }
        });
        grid.appendChild(b);
      }
      body.appendChild(grid);
    }
    updateNav();
  }

  function updateNav() {
    const list = questions();
    const ui = UI[lang];
    const q = list[step];
    $('surveyBack').textContent = `← ${ui.back}`;
    $('surveyBack').hidden = step === 0;
    const nextBtn = $('surveyNext');
    nextBtn.hidden = false;
    if (!q) return;
    const answered = isAnswered(q);
    nextBtn.textContent = answered || q.required ? `${ui.next} →` : `${ui.skip} →`;
    nextBtn.disabled = q.required && !answered;
  }

  function next() {
    const q = questions()[step];
    if (q && q.required && !isAnswered(q)) return;
    step++;
    render();
  }

  // ---------- Yakun: reja ----------

  function recommendation(goal) {
    const R = {
      ielts: { text: "Sizga kurs, so'zlar va IELTS/CEFR formatidagi sinovlar mos keladi — har kuni ozgina, va ball o'sadi.", label: '🎓 IELTS / CEFR sinovlari', run: () => window.Exam.openList() },
      eps: { text: "Sizga EPS-TOPIK imtihoniga tayyorgarlik va ish joyidagi kasbiy kurslar kerak.", label: '🏭 EPS-TOPIK sinoviga tayyorlanish', run: () => window.Exam.openList() },
      patent: { text: "Sizga patent imtihoniga tayyorgarlik va «Migrant hayoti» vaziyatlari kerak.", label: '🛂 Patent imtihoniga tayyorlanish', run: () => window.Exam.openList() },
      work: { text: "Sizga kasbiy kurs va ish joyidagi rolli vaziyatlar mos keladi.", label: '💼 Kasbiy kursni boshlash', run: () => window.Roles.openProfList() },
      exam: { text: "Avval kursni bosqichma-bosqich o'ting, so'ng imtihon sinovida o'zingizni tekshiring.", label: '🎓 Imtihon sinovlari', run: () => window.Exam.openList() },
      travel: { text: "Sizga sayohat mavzusi va hayotiy rolli vaziyatlar mos keladi.", label: '🎭 Rolli vaziyatlar', run: () => window.Roles.openScenarios() },
      turkey: { text: "Sizga Turkiyada ishlash va o'qish uchun kasbiy kurs va hayotiy vaziyatlar mos keladi.", label: '🇹🇷 Turkiyada ishlash kursi', run: () => window.Roles.openProfList() },
      gulf: { text: "Sizga arab davlatlarida ishlash uchun kasbiy kurs va kundalik ish suhbatlari mos keladi.", label: '🏙️ Arab davlatlarida ishlash kursi', run: () => window.Roles.openProfList() },
      japan: { text: "Sizga Yaponiyada ishlash kursi (Tokutei Ginou sohalari, ish suhbati) va JFT-Basic / JLPT sinovlari mos keladi.", label: '🗾 Yaponiyada ishlash kursi', run: () => window.Roles.openProfList() },
      poland: { text: "Sizga Polshada ishlash kursi: zavod, ombor, haydovchilik, hujjatlar va ish beruvchi bilan suhbat mos keladi.", label: '🇵🇱 Polshada ishlash kursi', run: () => window.Roles.openProfList() },
      studyabroad: { text: "Avval kursni bosqichma-bosqich o'ting, so'ng imtihon sinovi (DELF / DELE) va universitet suhbatlarida mashq qiling.", label: '🎓 Imtihon sinovlari', run: () => window.Exam.openList() },
      trade: { text: "Sizga savdo va import-eksport kursi: narx kelishish, buyurtma, yetkazib berish suhbatlari mos keladi.", label: '🤝 Savdo kursini boshlash', run: () => window.Roles.openProfList() },
    };
    return R[goal] || { text: "Kursni 1-bosqichdan boshlang — har kuni bir oz, va natija tez ko'rinadi.", label: '🗺️ Kursni boshlash', run: () => window.Practice.openCourse() };
  }

  function renderPlan() {
    const ui = UI[lang];
    const body = $('surveyBody');
    $('surveyStep').textContent = '';
    $('surveyProgress').style.width = '100%';
    $('surveyBack').hidden = false;
    $('surveyNext').hidden = true;
    Face.set($('surveyFace'), 'excited');
    const name = (answers.name || '').trim();
    body.appendChild(el('h1', '', `${ui.done} ${name ? `${name}, ` : ''}${ui.plan.toLowerCase()} 👇`));

    const levelText = { zero: "noldan boshlaymiz (A1)", little: "darajangizni ustoz birinchi darsda aniqlaydi", middle: "o'rta daraja (A2-B1)", good: "yuqori daraja (B2+)" }[answers.level];
    const minutes = Number(answers.minutes) || 10;
    const goalXp = MINUTES_TO_XP[minutes] || 50;
    const prof = PROFS.find((p) => p.id === answers.prof);
    const lines = [
      `📊 Daraja: ${levelText}`,
      `🔥 Kunlik maqsad: ${minutes} daqiqa (${goalXp} XP)`,
      `${answers.mode === 'strict' ? '🔥' : '😊'} Ustoz: ${answers.mode === 'strict' ? "qattiqqo'l, lekin hazilkash" : 'mehribon va sabrli'}`,
    ];
    if (prof && !['student', 'other'].includes(prof.id)) lines.push(`${prof.icon} Kasbingiz uchun maxsus kurs bor: ${prof.uz}`);
    if ((answers.interests || []).length) lines.push(`💬 Ustoz misollarni qiziqishlaringizdan oladi`);
    const ul = el('ul', 'plan-list');
    lines.forEach((l) => ul.appendChild(el('li', '', l)));
    body.appendChild(ul);

    const rec = recommendation(answers.goal);
    const box = el('div', 'plan-rec');
    box.appendChild(el('p', '', `🎯 ${rec.text}`));
    body.appendChild(box);

    const startBtn = el('button', 'primary big', `${ui.start} 🚀`);
    startBtn.type = 'button';
    startBtn.addEventListener('click', () => {
      finish();
      rec.run();
    });
    const menuBtn = el('button', 'secondary', 'Menyuga o\'tish');
    menuBtn.type = 'button';
    menuBtn.addEventListener('click', () => {
      finish();
      App.openMenu();
    });
    const actions = el('div', 'end-actions');
    actions.append(startBtn, menuBtn);
    body.appendChild(actions);

    // Akkauntga kirish taklifi (natijalar yo'qolmasligi uchun) — sozlangan bo'lsa.
    if (!$('startLogin').hidden) {
      const login = el('div', 'login-hint');
      login.appendChild(el('p', '', "🔐 Anketa va natijalaringiz yo'qolmasligi uchun akkauntga kiring (ixtiyoriy)."));
      login.appendChild(button('secondary', '🔐 Kirish', () => {
        finish();
        window.AccountUI.open();
      }));
      body.appendChild(login);
    }
  }

  function button(cls, text, onClick) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  // Javoblarni saqlab, sozlamalarni anketaga moslaymiz.
  function finish() {
    const p = { ...answers, name: (answers.name || '').trim(), city: (answers.city || '').trim(), done: true, updated: Date.now() };
    App.store(key(lang), p);
    App.setSettings({
      level: LEVEL_TO_SETTING[p.level] || 'auto',
      topic: GOAL_TO_TOPIC[p.goal] || 'free',
      mode: p.mode === 'strict' ? 'strict' : 'kind',
    });
    window.Learn.setGoal(MINUTES_TO_XP[Number(p.minutes)] || 50);
    if (p.name && !App.loadStored('tu-name')) App.store('tu-name', p.name);
    App.stopSpeaking();
    if (onFinish) onFinish();
  }

  $('surveyNext').addEventListener('click', next);
  $('surveyBack').addEventListener('click', () => {
    if (step > 0) {
      step--;
      render();
    }
  });
  $('surveyClose').addEventListener('click', () => {
    App.stopSpeaking();
    if (done(lang)) App.openMenu(lang);
    else App.show('start');
  });

  // Menyudagi "maqsad" kartochkasi uchun.
  function goalCard(forLang) {
    const p = get(forLang);
    if (!p || !p.done) return null;
    const g = QUESTIONS.find((q) => q.id === 'goal').options.find((o) => o.id === p.goal);
    const rec = recommendation(p.goal);
    return { goal: g ? `${g.icon} ${g.uz}` : '', label: rec.label, run: rec.run, name: p.name };
  }

  return { start, done, profile, goalCard };
})();
