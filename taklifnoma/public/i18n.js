// Taklifnoma tillari: o'zbekcha matn asosiy, qolgani ko'rsatish paytida tarjima qilinadi.
// Kirillcha: harflar almashtiriladi. Ruscha va inglizcha: quyidagi lug'at; egasi o'zi yozgan matn o'zgarmaydi.
(function (root) {
  'use strict';
  const LANGS = { uz: "O'z", kr: 'Ўз', ru: 'Ру', en: 'En' };
  const D = {
    "Namuna ko'rinish: taklifnoma hali faollashtirilmagan": ['Образец: приглашение ещё не активировано', 'Preview: this invitation is not active yet'],
    'Taklifnomani ochish': ['Открыть приглашение', 'Open the invitation'],
    'Ochish uchun bosing': ['Нажмите, чтобы открыть', 'Tap to open'],
    'Yaltiroqlar ostida taklifnoma yashiringan': ['Под блёстками спрятано приглашение', 'An invitation is hiding under the glitter'],
    "Multfilmni boshlash": ["Включить мультфильм", "Play the cartoon"],
    "O'tkazish ›": ["Пропустить ›", "Skip ›"],
    "Bir bor ekan, bir yigit bor ekan…": ["Жил-был один юноша…", "Once upon a time there was a young man…"],
    "Bir go'zal qiz bor ekan…": ["И жила-была прекрасная девушка…", "And there was a beautiful girl…"],
    "Ko'zlari to'qnashibdi…": ["Их взгляды встретились…", "Their eyes met…"],
    "«Menga turmushga chiqasizmi?»": ["«Ты выйдешь за меня?»", "“Will you marry me?”"],
    "Ha!": ["Да!", "Yes!"],
    "Bizni ko'rish uchun oynani arting": ['Протрите окно, чтобы увидеть нас', 'Rub the window to see us'],
    "Artmasdan ko'rish": ['Показать сразу', 'Just show it'],
    "Changini arting, surat ochiladi": ["Сотрите пыль, и появится картина", "Wipe the dust to reveal the picture"],
    "Baxmalni arting, xazina ochiladi": ["Проведите по бархату, и откроется сокровище", "Brush the velvet to find the treasure"],
    "Qog'oz pardani arting": ["Сотрите бумажную завесу", "Wipe away the paper veil"],
    "Panjarani arting, hovli ochiladi": ["Сотрите решётку, и откроется дворик", "Wipe the lattice to see the courtyard"],
    "Muzni eriting, biz shu yerdamiz": ["Растопите лёд, мы здесь", "Melt the ice, we are here"],
    "Qumni arting, marvarid topasiz": ["Смахните песок и найдите жемчужину", "Brush the sand to find the pearl"],
    "Ipakni suring, biz ko'rinamiz": ["Отодвиньте шёлк, и увидите нас", "Slide the silk aside to see us"],
    "Vaqt changini arting": ["Сотрите пыль времени", "Wipe away the dust of time"],
    "Shudringni arting": ["Смахните росу", "Wipe away the dew"],
    "Tunni arting, yulduzimiz chiqadi": ["Сотрите ночь, и взойдёт наша звезда", "Wipe the night to see our star"],
    'Yaltiroqlarni suring': ['Смахните блёстки', 'Wipe the glitter away'],
    'yoki shunchaki bosing': ['или просто нажмите', 'or simply tap'],
    'Ochish uchun suring': ['Сдвиньте, чтобы открыть', 'Slide to open'],
    'Sizga taklifnoma keldi': ['Вам пришло приглашение', 'You have an invitation'],
    "Nikoh to'yiga taklifnoma": ['Приглашение на свадьбу', 'Wedding invitation'],
    "Tug'ilgan kunga taklifnoma": ['Приглашение на день рождения', 'Birthday invitation'], 'Yubileyga taklifnoma': ['Приглашение на юбилей', 'Anniversary invitation'],
    "Sunnat to'yiga taklifnoma": ['Приглашение на суннат-той', 'Sunnat celebration invitation'], "Beshik to'yiga taklifnoma": ['Приглашение на бешик-той', 'Beshik (cradle) celebration invitation'],
    "Bu quvonchli kunni siz bilan birga nishonlashni istaymiz. O'yin-kulgi, shirinliklar va yaxshi kayfiyat sizni kutmoqda!": ['Мы хотим отпраздновать этот радостный день вместе с вами. Вас ждут игры, сладости и отличное настроение!', 'We would love to celebrate this happy day with you. Games, sweets and a great mood await!'],
    "Hayotning yana bir go'zal marrasini eng yaqin insonlar davrasida nishonlaymiz. Tashrifingiz kechamizga fayz bag'ishlaydi.": ['Отмечаем ещё одну прекрасную веху жизни в кругу самых близких. Ваше присутствие украсит наш вечер.', 'We are celebrating another beautiful milestone among our dearest people. Your presence will make the evening special.'],
    "O'g'limizning sunnat to'yi munosabati bilan yozilgan dasturxonimizga lutfan taklif etamiz. Tashrifingiz va duoyingiz biz uchun katta sharaf.": ['Приглашаем вас на праздничный дастархан по случаю суннат-тоя нашего сына. Ваш визит и добрые пожелания — большая честь для нас.', "You are warmly invited to the feast in honour of our son's sunnat celebration. Your presence and prayers are a great honour for us."],
    "Oilamizga quvonch olib kelgan farzandimizning beshik to'yiga lutfan taklif etamiz. Quvonchimizga sherik bo'ling!": ['Приглашаем вас на бешик-той нашего малыша, который принёс радость в нашу семью. Разделите с нами эту радость!', 'You are warmly invited to the cradle celebration of our baby, who has brought joy to our family. Come and share our happiness!'],
    'Bayram boshlandi!': ['Праздник начался!', 'The party has begun!'], "Bayram bo'lib o'tdi. Biz bilan bo'lganingiz uchun rahmat!": ['Праздник состоялся. Спасибо, что были с нами!', 'The party is over. Thank you for being with us!'],
    "O'yinlar va musobaqalar": ['Игры и конкурсы', 'Games and contests'], 'Bayram dasturxoni': ['Праздничный стол', 'Festive table'], 'Bayram torti va tilaklar': ['Праздничный торт и пожелания', 'Cake and wishes'], 'Bayram yakuni': ['Завершение праздника', 'End of the party'],
    'Tabrik va tilaklar': ['Поздравления и пожелания', 'Congratulations and wishes'], "To'y bolani kutib olish": ['Встреча виновника торжества', 'Welcoming the boy of honour'], 'Duo va tilaklar': ['Молитва и пожелания', 'Prayer and wishes'],
    'Chaqaloqni beshikka belash': ['Укладывание малыша в бешик', 'Laying the baby in the cradle'], "To'y dasturxoni": ['Праздничный дастархан', 'Festive table'],
    "Tug'ilgan kun egasiga tilagingiz…": ['Ваше пожелание имениннику…', 'Your birthday wishes…'], 'Yubiley egasiga tilagingiz…': ['Ваше пожелание юбиляру…', 'Your wishes…'], "To'y bolaga tilagingiz…": ['Ваше пожелание мальчику…', 'Your wishes for the boy…'], 'Chaqaloqqa tilagingiz…': ['Ваше пожелание малышу…', 'Your wishes for the baby…'],
    "Yorqin, bayramona kiyimlar kayfiyat bag'ishlaydi.": ['Яркая праздничная одежда поднимет настроение.', 'Bright, festive outfits set the mood.'],
    'Pastga suring': ['Листайте вниз', 'Scroll down'],
    Musiqa: ['Музыка', 'Music'],
    'Qadrli mehmonlar!': ['Дорогие гости!', 'Dear guests!'],
    "Hayotimizning eng quvonchli kunini siz bilan birga nishonlashni istaymiz. Tashrifingiz to'yimizga fayz, duoyingiz esa yangi oilamizga baraka olib keladi.": ['Мы хотим разделить с вами самый счастливый день нашей жизни. Ваше присутствие украсит наш праздник, а ваши добрые пожелания принесут счастье новой семье.', 'We would love to share the happiest day of our lives with you. Your presence will brighten our celebration, and your good wishes will bless our new family.'],
    Biz: ['Мы', 'We'],
    "sizlarni to'yimizga taklif etishdan baxtiyormiz": ['счастливы пригласить вас на нашу свадьбу', 'are delighted to invite you to our wedding'],
    'Sizning ishtirokingiz': ['Ваше присутствие', 'Your presence'],
    'Biz uchun': ['Для нас', 'Means'],
    "eng muhim sovg'a!": ['самый главный подарок!', 'the world to us!'],
    '“Orangizda muhabbat va mehr-shafqat paydo qildi”': ['«И установил между вами любовь и милосердие»', '“And He placed between you affection and mercy”'],
    'Rum surasi, 21-oyat': ['Сура Ар-Рум, аят 21', 'Surah Ar-Rum, 21'],
    'Tantanagacha qoldi:': ['До торжества осталось:', 'Time until the celebration:'],
    "To'yimiz boshlandi!": ['Наша свадьба началась!', 'Our wedding has begun!'],
    "To'yimiz bo'lib o'tdi. Biz bilan bo'lganingiz uchun rahmat!": ['Наша свадьба состоялась. Спасибо, что были с нами!', 'Our wedding has taken place. Thank you for being with us!'],
    kun: ['дней', 'days'], soat: ['часов', 'hours'], daqiqa: ['минут', 'min'], soniya: ['секунд', 'sec'],
    Kun: ['День', 'Day'], Oy: ['Месяц', 'Month'], Yil: ['Год', 'Year'], Sana: ['Дата', 'Date'],
    'Sanani bilish uchun zarni tirnang': ['Сотрите золото, чтобы узнать дату', 'Scratch the gold to reveal the date'],
    "Tirnamasdan ko'rish": ['Показать сразу', 'Just show it'],
    Manzil: ['Место', 'Venue'],
    'Google xarita': ['Google Карты', 'Google Maps'], 'Yandex xarita': ['Яндекс Карты', 'Yandex Maps'],
    'Kun tartibi': ['Программа', 'Programme'], 'Dress-kod': ['Дресс-код', 'Dress code'],
    'Mehmonlarni kutib olish': ['Встреча гостей', 'Welcoming the guests'],
    'Kelin-kuyovni kutib olish': ['Встреча жениха и невесты', 'Arrival of the couple'],
    "To'y bazmi": ['Свадебный банкет', 'Wedding banquet'], "To'y torti": ['Свадебный торт', 'Wedding cake'], 'Tantana yakuni': ['Завершение вечера', 'End of the celebration'],
    Anketa: ['Анкета', 'RSVP'],
    'Ismingiz va familiyangiz': ['Ваше имя и фамилия', 'Your full name'],
    'Telefon raqamingiz (ixtiyoriy)': ['Ваш телефон (необязательно)', 'Phone number (optional)'], 'Telefon raqamingiz': ['Ваш телефон', 'Phone number'],
    'Tashrif buyura olasizmi?': ['Сможете ли вы прийти?', 'Will you be able to come?'],
    'Ha, mamnuniyat bilan kelaman!': ['Да, приду с радостью!', 'Yes, with pleasure!'], 'Afsuski, kela olmayman': ['К сожалению, не смогу', "Sorry, I can't make it"],
    "O'zingiz bilan jami necha kishi kelasiz?": ['Сколько человек придёт, считая вас?', 'How many people, including you?'],
    'Kamaytirish': ['Уменьшить', 'Fewer'], "Ko'paytirish": ['Увеличить', 'More'],
    "Ichimliklardan nimani afzal ko'rasiz?": ['Какие напитки вы предпочитаете?', 'Which drinks do you prefer?'],
    "Ko'k choy": ['Зелёный чай', 'Green tea'], 'Qora choy': ['Чёрный чай', 'Black tea'], Qahva: ['Кофе', 'Coffee'], Sharbat: ['Сок', 'Juice'], 'Mineral suv': ['Минеральная вода', 'Mineral water'],
    Yuborish: ['Отправить', 'Send'],
    'Rahmat! Sizni kutamiz': ['Спасибо! Ждём вас', 'Thank you! See you there'], 'Javobingiz uchun rahmat!': ['Спасибо за ответ!', 'Thank you for your reply!'],
    'Bu namuna: javob saqlanmadi': ['Это образец: ответ не сохранён', 'This is a sample: your reply was not saved'], 'Bu namuna: tilak saqlanmadi': ['Это образец: пожелание не сохранено', 'This is a sample: your wish was not saved'],
    'Tilagingiz uchun rahmat!': ['Спасибо за пожелание!', 'Thank you for your wishes!'],
    "Internet bilan aloqa yo'q. Qayta urinib ko'ring": ['Нет связи с интернетом. Попробуйте ещё раз', 'No internet connection. Please try again'],
    "Yuborilmadi. Qayta urinib ko'ring": ['Не отправлено. Попробуйте ещё раз', 'Not sent. Please try again'],
    'Taklifnoma hali faollashtirilmagan': ['Приглашение ещё не активировано', 'This invitation is not active yet'],
    "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring": ['Слишком много попыток. Попробуйте позже', 'Too many attempts. Please try later'],
    'Ismingizni yozing': ['Напишите ваше имя', 'Please enter your name'], 'Ismingiz va tilagingizni yozing': ['Напишите имя и пожелание', 'Please enter your name and wish'],
    'Taklifnoma topilmadi': ['Приглашение не найдено', 'Invitation not found'], "Ochilmadi. Sahifani yangilab ko'ring": ['Не открылось. Обновите страницу', 'Could not open. Please refresh'],
    "Sovg'a": ['Подарок', 'Gift'],
    "Eng katta sovg'a — sizning tashrifingiz. Xohlasangiz, quyidagi kartaga o'tkazishingiz mumkin.": ['Лучший подарок — ваше присутствие. При желании можно перевести на эту карту.', 'Your presence is the greatest gift. If you wish, you can transfer to the card below.'],
    Nusxalash: ['Скопировать', 'Copy'], Nusxalandi: ['Скопировано', 'Copied'],
    Tilaklar: ['Пожелания', 'Wishes'], Ismingiz: ['Ваше имя', 'Your name'], 'Kelin-kuyovga tilagingiz…': ['Ваше пожелание молодожёнам…', 'Your wishes for the couple…'], Tilagingiz: ['Ваше пожелание', 'Your wish'], 'Tilak yuborish': ['Отправить пожелание', 'Send wishes'],
    'Sizni kutamiz!': ['Ждём вас!', 'See you there!'],
    'Bunday taklifnomani siz ham yaratishingiz mumkin:': ['Создайте такое же приглашение:', 'Create an invitation like this:'],
    Bosh: ['Главная', 'Home'], Dastur: ['Программа', 'Plan'], "Bo'limlar": ['Разделы', 'Sections'], va: ['и', 'and'], Til: ['Язык', 'Language'],
    Yak: ['Вс', 'Sun'], Du: ['Пн', 'Mon'], Se: ['Вт', 'Tue'], Chor: ['Ср', 'Wed'], Pay: ['Чт', 'Thu'], Ju: ['Пт', 'Fri'], Shan: ['Сб', 'Sat'],
    Yakshanba: ['Воскресенье', 'Sunday'], Dushanba: ['Понедельник', 'Monday'], Seshanba: ['Вторник', 'Tuesday'], Chorshanba: ['Среда', 'Wednesday'], Payshanba: ['Четверг', 'Thursday'], Juma: ['Пятница', 'Friday'], Shanba: ['Суббота', 'Saturday'],
  };
  const MON = {
    yanvar: ['январь', 'января', 'January'], fevral: ['февраль', 'февраля', 'February'], mart: ['март', 'марта', 'March'], aprel: ['апрель', 'апреля', 'April'], may: ['май', 'мая', 'May'], iyun: ['июнь', 'июня', 'June'],
    iyul: ['июль', 'июля', 'July'], avgust: ['август', 'августа', 'August'], sentabr: ['сентябрь', 'сентября', 'September'], oktabr: ['октябрь', 'октября', 'October'], noyabr: ['ноябрь', 'ноября', 'November'], dekabr: ['декабрь', 'декабря', 'December'],
  };
  const COL = { lojuvard: ['лазуритовый', 'lapis blue'], zaytun: ['оливковый', 'olive'], muzrang: ['льдисто-голубой', 'ice blue'], sariq: ['жёлтый', 'yellow'], 'och binafsha': ['сиреневый', 'lavender'], shaftoli: ['персиковый', 'peach'], yoqut: ['рубиновый', 'ruby red'], marjon: ['коралловый', 'coral'], yashil: ['зелёный', 'green'], 'marvarid': ['жемчужный', 'pearl'],
    sutrang: ['кремовый', 'cream'], oltin: ['золотой', 'gold'], oltinrang: ['золотистый', 'golden'], 'och shaftoli': ['светло-персиковый', 'pale peach'], bordo: ['бордовый', 'burgundy'], qizil: ['красный', 'red'], pushti: ['розовый', 'pink'], atlas: ['атлас', 'atlas silk'], adras: ['адрас', 'adras fabric'], 'yorqin rangli': ['яркие цвета', 'bright colours'],
    siyohrang: ['сиреневый', 'lilac'], shokolad: ['шоколадный', 'chocolate'], moviy: ['голубой', 'blue'], feruza: ['бирюзовый', 'turquoise'], 'anor rang': ['гранатовый', 'pomegranate red'], "ko'k": ['синий', 'blue'], "to'q qizil": ['тёмно-красный', 'deep red'], binafsha: ['фиолетовый', 'purple'], 'och yashil': ['светло-зелёный', 'light green'], oq: ['белый', 'white'], qora: ['чёрный', 'black'], kulrang: ['серый', 'grey'],
    'och pushti': ['нежно-розовый', 'pale pink'], kumush: ['серебристый', 'silver'], 'yorqin bahoriy': ['яркие весенние цвета', 'bright spring colours'], 'qum rang': ['песочный', 'sand'], "to'q sariq": ['оранжевый', 'orange'], jigarrang: ['коричневый', 'brown'], havorang: ['небесно-голубой', 'sky blue'], "to'q binafsha": ['тёмно-фиолетовый', 'deep purple'], "to'q ko'k": ['тёмно-синий', 'navy'], zumrad: ['изумрудный', 'emerald'], shampan: ['цвет шампанского', 'champagne'],
  };
  const KR = { 'Dress-kod': 'Дресс-код', 'Google xarita': 'Google харита', 'Yandex xarita': 'Yandex харита' };
  const TWO = { "o'": 'ў', "g'": 'ғ', sh: 'ш', ch: 'ч', yo: 'ё', yu: 'ю', ya: 'я', ye: 'е' };
  const ONE = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'й', z: 'з', "'": 'ъ' };
  const norm = (s) => s.replace(/[ʻʼ‘’`]/g, "'");
  const cyr = (s) =>
    norm(s).replace(/yo'/gi, (m) => (m[0] === 'Y' ? 'Йў' : 'йў')).replace(/[og]'|sh|ch|y[oauye]|[a-z]|'/gi, (m, at, all) => {
      const low = m.toLowerCase();
      if (low === "'" && !/[a-zа-яўқғҳ]/i.test(all[at - 1] || '')) return m;
      let c = TWO[low] || (m.length === 2 ? ONE[low[0]] + (ONE[low[1]] || '') : ONE[low]);
      if (low === 'e' && !/[a-zа-яўқғҳё']/i.test(all[at - 1] || '')) c = 'э';
      return m[0] !== low[0] ? c[0].toUpperCase() + c.slice(1) : c;
    });
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  // names: [kuyov, kelin]
  function tr(text, lang, names = []) {
    if (lang === 'uz' || !/\p{L}/u.test(text)) return text;
    const pre = /^\s*/.exec(text)[0];
    const post = /\s*$/.exec(text)[0];
    const s = norm(text.trim());
    const out = (x) => pre + x + post;
    if (lang === 'kr') return out(KR[s] || cyr(s));
    const i = lang === 'ru' ? 0 : 1;
    const name = (n) => (i ? n : cyr(n).replace(/ў/g, 'у').replace(/қ/g, 'к').replace(/ғ/g, 'г').replace(/ҳ/g, 'х').replace(/Ў/g, 'У').replace(/Қ/g, 'К').replace(/Ғ/g, 'Г').replace(/Ҳ/g, 'Х'));
    const [g, b] = names.map((n) => norm(n || ''));
    if (s === g || s === b) return out(name(s));
    if (g && b && s === `${g} va ${b}`) return out(`${name(g)} ${i ? 'and' : 'и'} ${name(b)}`);
    if (Object.hasOwn(D, s)) return out(D[s][i]);
    let m;
    const mon = (x) => Object.hasOwn(MON, x.toLowerCase()) && MON[x.toLowerCase()];
    if (mon(s)) return out(i ? mon(s)[2] : s === cap(s) ? cap(mon(s)[0]) : mon(s)[0]);
    if ((m = /^(\d+) \/ ([a-z]+) \/ (\d+)$/.exec(s)) && mon(m[2])) return out(`${m[1]} / ${mon(m[2])[i + 1]} / ${m[3]}`);
    if ((m = /^([A-Z][a-z]+) (\d{4})$/.exec(s)) && mon(m[1])) return out(`${i ? mon(m[1])[2] : cap(mon(m[1])[0])} ${m[2]}`);
    if ((m = /^Ishtirokingizni (\d+)-([a-z]+)gacha tasdiqlang$/.exec(s)) && mon(m[2])) return out(i ? `Please reply by ${m[1]} ${mon(m[2])[2]}` : `Подтвердите участие до ${m[1]} ${mon(m[2])[1]}`);
    if ((m = /^(\d+) yosh$/.exec(s))) {
      const [n, t] = [m[1] % 10, m[1] % 100];
      return out(i ? `${m[1]} years old` : `${m[1]} ${n === 1 && t !== 11 ? 'год' : n > 1 && n < 5 && (t < 12 || t > 14) ? 'года' : 'лет'}`);
    }
    if ((m = /^Soat (\d\d:\d\d)$/.exec(s))) return out(i ? `At ${m[1]}` : `В ${m[1]}`);
    if ((m = /^Boshlanishi soat (\d\d:\d\d) da$/.exec(s))) return out(i ? `Starts at ${m[1]}` : `Начало в ${m[1]}`);
    if ((m = /^(.+) liboslar kechamizga juda yarashadi\.$/.exec(s))) {
      const cs = m[1].toLowerCase().split(/, | va /).map((c) => Object.hasOwn(COL, c) && COL[c][i]);
      if (cs.every(Boolean)) return out(`${i ? 'Colours of the evening' : 'Цвета вечера'}: ${cs.slice(0, -1).join(', ')}${cs.length > 1 ? (i ? ' and ' : ' и ') : ''}${cs[cs.length - 1]}.`);
    }
    return text;
  }
  const API = { LANGS, D, tr };
  if (typeof module !== 'undefined') module.exports = API;
  else root.I18n = API;

  // ---- Sahifada: matnlar (keyin qo'shilganlari ham) tanlangan tilga o'giriladi ----
  if (typeof document === 'undefined') return;
  const SKIP = 'script,style,[translate=no],[lang=ar]';
  const src = new WeakMap(); // matn bo'lagi -> { uz, out }
  let lang = 'uz', names = [];
  const doText = (n) => {
    if (!n.parentElement || n.parentElement.closest(SKIP)) return;
    let r = src.get(n);
    if (!r || r.out !== n.data) src.set(n, (r = { uz: n.data }));
    r.out = tr(r.uz, lang, names);
    if (r.out !== n.data) n.data = r.out;
  };
  const doAttr = (e) => {
    for (const a of ['placeholder', 'aria-label']) {
      if (!e.hasAttribute(a) || e.closest(SKIP)) continue;
      const k = `uz_${a.replace('-', '')}`;
      e[k] ??= e.getAttribute(a);
      e.setAttribute(a, tr(e[k], lang, names));
    }
  };
  const walk = (node) => {
    if (node.nodeType === 3) return doText(node);
    if (node.nodeType !== 1) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) doText(w.currentNode);
    [node, ...node.querySelectorAll('[placeholder],[aria-label]')].forEach(doAttr);
  };
  const watch = new MutationObserver((ms) => {
    if (lang === 'uz') return;
    for (const m of ms) m.type === 'characterData' ? doText(m.target) : m.addedNodes.forEach(walk);
  });
  API.set = (l, save) => {
    lang = Object.hasOwn(LANGS, l) ? l : 'uz';
    document.documentElement.lang = lang === 'kr' ? 'uz-Cyrl' : lang;
    walk(document.body);
    document.querySelectorAll('#lang button').forEach((b) => b.setAttribute('aria-pressed', b.value === lang));
    if (save) try { localStorage.setItem('til', lang); } catch {}
  };
  API.start = (pair) => {
    names = pair;
    for (const [id, label] of Object.entries(LANGS)) {
      const b = document.createElement('button');
      Object.assign(b, { type: 'button', value: id, textContent: label });
      b.addEventListener('click', () => API.set(id, true));
      document.getElementById('lang').append(b);
    }
    watch.observe(document.body, { childList: true, characterData: true, subtree: true });
    let saved = '';
    try { saved = localStorage.getItem('til'); } catch {}
    API.set(new URLSearchParams(location.search).get('til') || saved || 'uz');
  };
})(this);
