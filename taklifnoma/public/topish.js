// So'z topish, rasm chizib topish va 4 ta yurak: qoidalar, so'zlar va kompyuter raqib. Brauzer ham, server ham shu fayldan oladi.
// O'yin - yozuvlar ro'yxati y. Tomon t: 0 boshlovchi (so'z yashiradi, chizadi, birinchi tashlaydi), 1 ikkinchisi.
// Har o'yin: navbat(y) -> 0 | 1 | null; qosh(y, x, t) -> yangi y yoki xato matni; holat(y) -> null | { g: yutgan tomon yoki null }; korin(y, t, ochiq) -> t ko'rishi mumkin bo'lgan y[0]
(function (root) {
  'use strict';
  const HARF = ['A', 'B', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'X', 'Y', 'Z', "O'", "G'", 'SH', 'CH', 'C', 'W'];
  const BARG = 7; // so'z topishda shuncha xato mumkin
  const tekis = (s) => String(s).replace(/[ʻʼ‘’`´]/g, "'").replace(/\s+/g, ' ').trim();
  // So'zni o'zbekcha harflarga bo'ladi: SH, CH, O', G' bitta harf. Boshqa belgi bo'lsa null
  function harflar(s) {
    const k = [];
    for (let i = 0, a = tekis(s).toUpperCase(); i < a.length; i++) {
      const ikki = a.slice(i, i + 2);
      if (HARF.includes(ikki)) { k.push(ikki); i++; } else if (HARF.includes(a[i]) || " -'".includes(a[i])) k.push(a[i]);
      else return null;
    }
    return k;
  }
  const harfmi = (c) => HARF.includes(c);

  const soz = {
    navbat(y) { return this.holat(y) ? null : y.length ? 1 : 0; },
    xato(y) { const k = harflar(y[0].s); return y.slice(1).filter((h) => !k.includes(h)).length; },
    holat(y) {
      if (!y.length) return null;
      if (harflar(y[0].s).every((c) => !harfmi(c) || y.includes(c))) return { g: 1 };
      return this.xato(y) >= BARG ? { g: 0 } : null;
    },
    qosh(y, x, t) {
      if (this.navbat(y) !== t) return 'navbat';
      if (t) return typeof x === 'string' && HARF.includes(x) && !y.includes(x) ? [...y, x] : "Bu harf bo'lmaydi";
      const k = x && typeof x.s === 'string' && harflar(x.s);
      if (!k) return "So'zni lotin harflarida yozing";
      if (k.filter(harfmi).length < 2 || k.length > 20) return "So'z 2 tadan 20 tagacha harf bo'lsin";
      return [{ s: k.join(''), m: tekis(typeof x.m === 'string' ? x.m : '').slice(0, 60) }];
    },
    korin(y, t, ochiq) {
      const k = harflar(y[0].s);
      return { k: k.map((c) => (!harfmi(c) || y.includes(c) ? c : null)), m: y[0].m, ...(!t || ochiq ? { s: y[0].s } : {}) };
    },
  };

  const butun = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
  const RANG = 8, ENI = 3;
  const rasm = {
    navbat(y) { return this.holat(y) ? null : y.length > 1 ? 1 : 0; },
    holat(y) { return y.length && y.at(-1).g ? { g: 1 } : null; },
    // Chizuvchi bir yo'la bir necha bo'lak yuboradi: { c: rang, w: eni, p: [x, y, ...], d: oldingi chiziqning davomi }, { b: 1 } oxirgisini o'chirish, { t: 1 } tozalash
    qosh(y, x, t) {
      if (t) return 'navbat';
      if (!y.length) {
        const s = x && typeof x.s === 'string' ? tekis(x.s) : '';
        return s.length < 2 || s.length > 24 || !tek(s) ? "So'z 2 tadan 24 tagacha harf bo'lsin" : [{ s: s.toLowerCase() }];
      }
      if (!Array.isArray(x) || !x.length || x.length > 60) return "Ma'lumot noto'g'ri";
      const Q = [];
      for (const q of x) {
        if (q && q.b === 1) Q.push({ b: 1 });
        else if (q && q.t === 1) Q.push({ t: 1 });
        else if (q && butun(q.c, 0, RANG - 1) && butun(q.w, 0, ENI - 1) && Array.isArray(q.p) && q.p.length >= 2 && q.p.length <= 400 && q.p.length % 2 === 0 && q.p.every((n) => butun(n, 0, 1000))) Q.push({ c: q.c, w: q.w, p: q.p, ...(q.d ? { d: 1 } : {}) });
        else return "Ma'lumot noto'g'ri";
      }
      const z = [...y, ...Q];
      return z.length > 3000 || JSON.stringify(z).length > 250_000 ? "Rasm juda katta bo'lib ketdi" : z;
    },
    korin: (y, t, ochiq) => (!t || ochiq ? { s: y[0].s } : { u: y[0].s.replace(/['"]/g, '').replace(/[^\s-]/g, '_') }),
    topildi: (y) => [...y, { g: 1 }],
  };
  // Taxmin va so'zni solishtirish: katta-kichik harf, tutuq belgisi va kirill farq qilmaydi
  const KIR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
  const tek = (s) => tekis(s).toLowerCase().replace(/[а-яёўқғҳ]/g, (c) => KIR[c] ?? '').replace(/[^a-z0-9]/g, '');
  function yaqinlik(a, b) { // 2 topdi, 1 juda yaqin, 0 boshqa so'z
    a = tek(a); b = tek(b);
    if (!a || !b) return 0;
    if (a === b) return 2;
    if (b.length < 4 || Math.abs(a.length - b.length) > 1) return 0;
    let i = 0, j = 0;
    while (i < a.length && a[i] === b[i]) i++;
    while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return Math.max(a.length, b.length) - i - j <= 1 ? 1 : 0;
  }

  const EN = 7, BOY = 6;
  const yurak4 = {
    navbat(y) { return this.holat(y) ? null : y.length % 2; },
    toldir(y) { const t = Array(EN * BOY).fill(-1), b = Array(EN).fill(BOY); y.forEach((u, i) => (t[--b[u] * EN + u] = i % 2)); return { t, b }; },
    qator(t) { // yutgan to'rttalik
      for (let i = 0; i < t.length; i++) if (t[i] >= 0) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        const x = i % EN, v = (i / EN) | 0;
        if (x + 3 * dx < 0 || x + 3 * dx >= EN || v + 3 * dy >= BOY) continue;
        const Q = [0, 1, 2, 3].map((k) => i + k * (dx + dy * EN));
        if (Q.every((k) => t[k] === t[i])) return Q;
      }
      return null;
    },
    holat(y) {
      if (y.length < 7) return null;
      const { t } = this.toldir(y), q = this.qator(t);
      return q ? { g: t[q[0]], qator: q } : y.length === EN * BOY ? { g: null } : null;
    },
    qosh(y, x, t) { return this.navbat(y) !== t ? 'navbat' : butun(x, 0, EN - 1) && y.filter((u) => u === x).length < BOY ? [...y, x] : "Bu ustun to'lgan"; },
    korin: (y) => y[0],
  };
  const OYIN = { soz, rasm, yurak4 };
  const NOM = { soz: "So'z topish", rasm: 'Rasm chizib topish', yurak4: "4 ta yurak" };

  // ---- Umumiy amal: server ham, telefonning o'zi ham shuni chaqiradi. g: { partiya, y, taslim }, siz: 0 yuborgan, 1 oluvchi. Toq partiyani oluvchi boshlaydi ----
  const oq = (g) => g.partiya % 2;
  const tomon = (g, siz) => (siz === oq(g) ? 0 : 1);
  const tugadi = (tur, g) => (g.taslim !== null ? { g: 1 - tomon(g, g.taslim), taslim: true } : OYIN[tur].holat(g.y));
  function amal(tur, g, b, siz) { // yangi g yoki xato matni
    const h = tugadi(tur, g);
    if (b.partiya !== g.partiya) return 'navbat';
    if (b.yangi) return h ? { partiya: g.partiya + 1, y: [], taslim: null } : "O'yin hali tugamagan";
    if (h) return 'navbat';
    if (b.taslim) return g.y.length ? { ...g, taslim: siz } : "O'yin hali boshlanmagan";
    const y = OYIN[tur].qosh(g.y, b.y, tomon(g, siz));
    return typeof y === 'string' ? y : { ...g, y };
  }
  // siz ko'radigan holat. n: brauzerda bor yozuvlar soni (p partiyaniki), faqat qolgani yuboriladi
  function korsat(tur, g, siz, n = 0, p = g.partiya) {
    const h = tugadi(tur, g), nav = h ? null : OYIN[tur].navbat(g.y), dan = p === g.partiya ? Math.min(Math.max(0, n | 0), g.y.length) : 0;
    const y = g.y.slice(dan);
    const bosh = g.y.length ? OYIN[tur].korin(g.y, tomon(g, siz), !!h) : null;
    if (!dan && y.length) y[0] = bosh;
    return { partiya: g.partiya, oq: oq(g), siz, bosh, dan, y, n: g.y.length, taslim: g.taslim, tugadi: h, navbat: nav === null ? null : nav ? 1 - oq(g) : oq(g) };
  }

  // ---- So'zlar ----
  const SOZLAR = [['SEVGI', "Yurakdagi eng katta tuyg'u"], ["SOG'INCH", "Uzoqda bo'lganda keladi"], ['QUCHOQ', 'Eng iliq joy'], ['YURAK', 'Sevganda tez uradi'], ['TABASSUM', "Yuzdagi eng chiroyli bezak"], ['BAXT', 'Hamma shuni tilaydi'], ['ISHONCH', "Munosabatning poydevori"], ['UCHRASHUV', 'Ikki kishi kutgan kun'], ["SOVG'A", "Tug'ilgan kunda beriladi"], ['ATIRGUL', 'Tikanli, lekin chiroyli'], ['LOLA', "Bahorda qirlarni qizartiradi"], ['YULDUZ', "Tunda yonadi"], ['QUYOSH', 'Har tong chiqadi'], ['KAMALAK', "Yomg'irdan keyin, yetti rang"], ['BAHOR', "Yilning eng yashil payti"], ["YOMG'IR", 'Soyabon kerak'], ['CHOY', "Mehmonga birinchi uzatiladi"], ['PALOV', "To'yning bosh taomi"], ['SOMSA', 'Tandirda pishadi'], ["LAG'MON", "Cho'zma xamir"], ['SUMALAK', "Navro'zda tuni bilan qaynaydi"], ['ANOR', "Ichi qizil donaga to'la"], ['TARVUZ', "Yozda, ichi qizil"], ['SHAFTOLI', 'Mayin tukli meva'], ['SAMARQAND', "Registon shu shaharda"], ['BUXORO', "Minorai Kalon shaharida"], ['XIVA', "Ichan qal'a shu yerda"], ['CHIMYON', "Toshkent yaqinidagi tog'"], ["DO'PPI", 'Milliy bosh kiyim'], ['ATLAS', 'Milliy mato'], ['DUTOR', 'Ikki torli cholg\'u'], ['DOIRA', "To'yda chalinadi"], ['KITOB', "Varaqlari bor"], ['TELEFON', "Hozir qo'lingizda"], ["KO'ZGU", "O'zingizni ko'rasiz"], ['KALIT', "Qulfni ochadi"], ['SAMOLYOT', 'Osmonda uchadi'], ['POYEZD', 'Relsda yuradi'], ['KAPALAK', "Guldan gulga uchadi"], ["QALDIRG'OCH", "Bahor xabarchisi"], ['BULBUL', 'Eng yaxshi xonanda qush'], ['TOSHBAQA', "Uyini orqasida ko'taradi"], ['MUSHUK', "Miyovlaydi"], ['SHAXMAT', "Shoh va farzin bor o'yin"], ['DENGIZ', "To'lqini bor"], ['SHARSHARA', 'Suv balanddan tushadi'], ['OILA', "Eng qadrli odamlar"], ["DO'STLIK", "Og'ir kunda bilinadi"], ['ORZU', "Ko'z yumib ko'riladi"], ['KELAJAK', "Birga qurasiz"], ["NAVRO'Z", '21-mart'], ['BESHIK', "Chaqaloq uyqusi"], ['UZUK', "Barmoqqa taqiladi"], ['MUZQAYMOQ', 'Shirin va sovuq'], ['SHOKOLAD', "Kayfiyatni ko'taradi"], ['BULUT', "Osmondagi paxta"]];
  const RASMLAR = "yurak quyosh uy gul daraxt baliq sham oy qayiq olma soat ko'zoynak yulduz choynak sovg'a archa kalit soyabon mashina velosiped samolyot poyezd raketa bulut yomg'ir kamalak tort muzqaymoq non tuxum sabzi banan uzum tarvuz anor qo'ziqorin kitob qalam qaychi telefon televizor stol stul karavot eshik deraza lampa mushuk it quyon fil ilon jo'ja o'rdak kapalak asalari o'rgimchak toshbaqa tuya ot qo'y sigir do'ppi ko'ylak shim etik uzuk toj shar ko'prik tog' orol ko'z qo'l tish bayroq to'p gitara doira chelak supurgi pichoq qoshiq piyola".split(' ').concat(['qor odam', "to'y libosi", 'havo shari']);

  // Kompyuter chizadigan rasmlar: [rang, eni, nuqtalar]
  const E = (x, y, a, b = a, d = 0, g = 360) => { const n = Math.max(6, Math.ceil(Math.abs(g - d) / 15)), p = []; for (let i = 0; i <= n; i++) { const r = ((d + ((g - d) * i) / n) * Math.PI) / 180; p.push(Math.round(x + a * Math.cos(r)), Math.round(y + b * Math.sin(r))); } return p; };
  const YUL = (x, y, r) => { const p = []; for (let i = 0; i <= 10; i++) { const k = i % 2 ? r * 0.42 : r, a = (i * 36 - 90) * Math.PI / 180; p.push(Math.round(x + k * Math.cos(a)), Math.round(y + k * Math.sin(a))); } return p; };
  const YUR = (x, y, r) => { const p = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * 2 * Math.PI; p.push(Math.round(x + r * Math.sin(a) ** 3), Math.round(y - r * (0.8125 * Math.cos(a) - 0.3125 * Math.cos(2 * a) - 0.125 * Math.cos(3 * a) - 0.0625 * Math.cos(4 * a)))); } return p; };
  const nur = (x, y, a, b, n) => Array.from({ length: n }, (_, i) => { const r = (i / n) * 2 * Math.PI; return [x + a * Math.cos(r), y + a * Math.sin(r), x + b * Math.cos(r), y + b * Math.sin(r)].map(Math.round); });
  const CHIZMA = {
    yurak: [[1, 2, YUR(500, 480, 300)], [1, 1, YUR(500, 470, 190)]],
    quyosh: [[2, 1, E(500, 500, 170)], ...nur(500, 500, 220, 330, 10).map((p) => [3, 1, p]), [0, 1, E(440, 470, 12)], [0, 1, E(560, 470, 12)], [0, 1, E(500, 510, 80, 60, 20, 160)]],
    uy: [[6, 1, [250, 480, 250, 820, 750, 820, 750, 480]], [1, 1, [190, 500, 500, 220, 810, 500]], [0, 1, [430, 820, 430, 620, 570, 620, 570, 820]], [5, 1, [600, 540, 700, 540, 700, 640, 600, 640, 600, 540]], [5, 0, [650, 540, 650, 640]], [6, 1, [650, 340, 650, 250, 710, 250, 710, 400]]],
    gul: [[3, 2, E(500, 350, 45)], ...[0, 60, 120, 180, 240, 300].map((a) => [1, 1, E(500 + 120 * Math.cos(a * Math.PI / 180), 350 + 120 * Math.sin(a * Math.PI / 180), 62)]), [4, 1, [500, 530, 490, 700, 500, 880]], [4, 1, E(590, 720, 90, 36, 180, 540)], [4, 1, E(405, 780, 85, 34)]],
    daraxt: [[6, 2, [460, 880, 470, 600]], [6, 2, [540, 880, 530, 600]], [4, 2, E(500, 400, 210, 200)], [4, 2, E(360, 480, 110)], [4, 2, E(640, 480, 110)], [1, 1, E(430, 380, 18)], [1, 1, E(560, 330, 18)], [1, 1, E(600, 470, 18)]],
    baliq: [[5, 1, E(450, 500, 250, 140)], [5, 1, [690, 480, 840, 370, 840, 630, 690, 520]], [0, 1, E(310, 460, 14)], [5, 0, E(430, 500, 60, 90, -70, 70)], [5, 1, [420, 365, 500, 270, 560, 375]], [5, 0, E(160, 380, 20)], [5, 0, E(130, 290, 28)]],
    sham: [[2, 1, [420, 820, 420, 480, 580, 480, 580, 820, 420, 820]], [0, 1, [500, 480, 500, 420]], [1, 1, [500, 420, 450, 350, 500, 230, 550, 350, 500, 420]], [3, 1, E(500, 350, 18, 36)], [6, 1, E(500, 830, 170, 40)]],
    oy: [[3, 2, E(480, 500, 280, 280, 50, 310)], [3, 2, E(600, 500, 220, 230, 75, 285)], [3, 1, YUL(760, 330, 60)], [3, 1, YUL(820, 560, 40)]],
    qayiq: [[6, 1, [200, 620, 800, 620, 700, 760, 300, 760, 200, 620]], [6, 1, [500, 620, 500, 220]], [1, 1, [520, 240, 740, 560, 520, 560, 520, 240]], [5, 1, [480, 300, 320, 560, 480, 560, 480, 300]], [5, 1, [100, 830, 200, 800, 300, 830, 400, 800, 500, 830, 600, 800, 700, 830, 800, 800, 900, 830]]],
    olma: [[1, 2, E(410, 540, 170, 200)], [1, 2, E(590, 540, 170, 200)], [6, 1, [500, 370, 510, 290, 550, 230]], [4, 1, E(620, 270, 70, 32)]],
    soat: [[0, 1, E(500, 500, 290)], ...nur(500, 500, 240, 275, 12).map((p) => [0, 1, p]), [1, 1, [500, 500, 500, 300]], [1, 1, [500, 500, 640, 560]], [0, 1, E(500, 500, 12)]],
    "ko'zoynak": [[0, 1, E(320, 500, 140, 120)], [0, 1, E(680, 500, 140, 120)], [0, 1, E(500, 480, 42, 30, 180, 360)], [0, 1, [180, 480, 90, 420]], [0, 1, [820, 480, 910, 420]], [5, 0, [270, 450, 330, 410]], [5, 0, [630, 450, 690, 410]]],
    yulduz: [[3, 2, YUL(500, 500, 330)], [2, 1, YUL(500, 500, 200)]],
    choynak: [[5, 1, E(480, 560, 210, 180)], [5, 1, [680, 560, 790, 500, 830, 380]], [5, 1, E(270, 550, 100, 100, 90, 270)], [5, 1, E(480, 385, 110, 36)], [5, 1, E(480, 330, 24)], [0, 0, [840, 330, 860, 280, 840, 230]], [0, 0, [890, 340, 910, 290, 890, 240]]],
    "sovg'a": [[7, 1, [250, 430, 750, 430, 750, 830, 250, 830, 250, 430]], [7, 1, [210, 330, 790, 330, 790, 430, 210, 430, 210, 330]], [1, 2, [500, 330, 500, 830]], [1, 1, E(410, 260, 90, 60)], [1, 1, E(590, 260, 90, 60)]],
    archa: [[4, 1, [500, 130, 380, 330, 620, 330, 500, 130]], [4, 1, [450, 330, 310, 540, 690, 540, 550, 330]], [4, 1, [400, 540, 240, 780, 760, 780, 600, 540]], [6, 2, [500, 790, 500, 880]], [1, 1, E(450, 450, 14)], [3, 1, E(560, 490, 14)], [1, 1, E(570, 690, 14)], [3, 1, E(400, 690, 14)], [3, 1, YUL(500, 110, 50)]],
  };
  for (const [k, c] of Object.entries(CHIZMA)) CHIZMA[k] = c.map(([c1, w, p]) => ({ c: c1, w, p: p.map(Math.round) }));

  // ---- Kompyuter ----
  const birov = (a) => a[Math.floor(Math.random() * a.length)];
  function oylaTort(y, kuch) { // kuch: necha yurish oldinga qaraydi
    const ORTA = [3, 2, 4, 1, 5, 0, 6], men = y.length % 2;
    const CH = []; // barcha to'rttaliklar
    for (let i = 0; i < EN * BOY; i++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const x = i % EN, v = (i / EN) | 0; if (x + 3 * dx >= 0 && x + 3 * dx < EN && v + 3 * dy < BOY) CH.push([0, 1, 2, 3].map((k) => i + k * (dx + dy * EN))); }
    const { t, b } = yurak4.toldir(y);
    const baho = (n) => { let s = 0; for (const q of CH) { let a = 0, c = 0; for (const k of q) t[k] === n ? a++ : t[k] >= 0 && c++; if (!c) s += [0, 1, 5, 20, 0][a]; else if (!a) s -= [0, 1, 5, 20, 0][c]; } return s; };
    const yutdimi = (k, n) => CH.some((q) => q.includes(k) && q.every((j) => t[j] === n));
    const izla = (n, c, a, z, jami) => {
      if (jami === EN * BOY) return 0;
      if (!c) return baho(n);
      for (const u of ORTA) {
        if (!b[u]) continue;
        const k = --b[u] * EN + u;
        t[k] = n;
        const v = yutdimi(k, n) ? 9000 + c : -izla(1 - n, c - 1, -z, -a, jami + 1);
        t[k] = -1;
        b[u]++;
        if (v > a) a = v;
        if (a >= z) break;
      }
      return a;
    };
    const Z = ORTA.filter((u) => b[u]).map((u) => {
      const k = --b[u] * EN + u;
      t[k] = men;
      const v = yutdimi(k, men) ? 99999 : -izla(1 - men, kuch - 1, -1e6, 1e6, y.length + 1);
      t[k] = -1;
      b[u]++;
      return [v, u];
    });
    const eng = Math.max(...Z.map((q) => q[0]));
    return birov(Z.filter((q) => q[0] >= eng - (kuch > 3 ? 1 : 4)))[1];
  }
  const KOP = ['A', 'I', 'O', 'R', 'L', 'N', 'U', 'S', 'T', 'M', 'B', 'SH', 'Q', 'K', 'D', "O'", 'Y', 'X', 'Z', 'V', 'H', 'G', "G'", 'CH', 'E', 'P', 'J', 'F', 'C', 'W'];
  const oylaHarf = (y) => { const q = KOP.filter((h) => !y.includes(h)); return q[Math.floor(Math.random() ** 1.6 * Math.min(6, q.length))]; };

  const api = { HARF, BARG, EN, BOY, OYIN, NOM, SOZLAR, RASMLAR, CHIZMA, harflar, yaqinlik, amal, korsat, tugadi, tomon, birov, oylaTort, oylaHarf };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Topish = api;
})(typeof self !== 'undefined' ? self : this);
