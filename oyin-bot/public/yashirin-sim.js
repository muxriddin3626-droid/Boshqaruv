// "Yashirin buyumlar" sahnasi: qaysi buyum qayerda yotgani. Telefon va server bir xil sahnani o'zi yasaydi.
(function (root) {
  const [W, H] = [1000, 1120];
  const FIND = 10;
  const GRID = [[6, 7], [7, 8], [8, 9]]; // raund sari buyum ko'payadi
  // [nomi, belgisi, [buyum, nomi], ...]
  const SCENES = [
    ['Pardoz stoli', '💄', ['💄', 'Lab boʻyogʻi'], ['💅', 'Lok'], ['👛', 'Hamyon'], ['👜', 'Sumka'], ['💍', 'Uzuk'], ['👑', 'Toj'], ['🎀', 'Bantik'], ['🌹', 'Atirgul'], ['🕶️', 'Koʻzoynak'], ['👠', 'Tufli'], ['⌚️', 'Soat'], ['📱', 'Telefon'], ['🗝️', 'Kalit'], ['💌', 'Xat'], ['🧴', 'Krem'], ['🧼', 'Sovun'], ['🌸', 'Gulcha'], ['🦋', 'Kapalak'], ['💎', 'Olmos'], ['🎁', 'Sovgʻa'], ['🍓', 'Qulupnay'], ['🧣', 'Sharf'], ['☂️', 'Soyabon'], ['🐚', 'Chigʻanoq'], ['📿', 'Marjon'], ['🧸', 'Ayiqcha']],
    ['Oshxona', '🍳', ['🍎', 'Olma'], ['🥕', 'Sabzi'], ['🌶️', 'Qalampir'], ['🍋', 'Limon'], ['🥚', 'Tuxum'], ['🧀', 'Pishloq'], ['🍞', 'Non'], ['🥐', 'Kruassan'], ['🍅', 'Pomidor'], ['🍆', 'Baqlajon'], ['🌽', 'Joʻxori'], ['🍄', 'Qoʻziqorin'], ['🥄', 'Qoshiq'], ['🍴', 'Sanchqi'], ['🔪', 'Pichoq'], ['🧂', 'Tuz'], ['🍯', 'Asal'], ['☕️', 'Kofe'], ['🍩', 'Ponchik'], ['🍪', 'Pechenye'], ['🥒', 'Bodring'], ['🍇', 'Uzum'], ['🧄', 'Sarimsoq'], ['🧅', 'Piyoz'], ['🥔', 'Kartoshka'], ['🍒', 'Gilos']],
    ['Dengiz boʻyi', '🏖️', ['🐚', 'Chigʻanoq'], ['🦀', 'Qisqichbaqa'], ['⛱️', 'Soyabon'], ['🕶️', 'Koʻzoynak'], ['👒', 'Shlyapa'], ['🏐', 'Toʻp'], ['🍉', 'Tarvuz'], ['🍦', 'Muzqaymoq'], ['🥥', 'Kokos'], ['🐢', 'Toshbaqa'], ['🐠', 'Baliqcha'], ['🐙', 'Sakkizoyoq'], ['⚓️', 'Langar'], ['⛵️', 'Qayiq'], ['📷', 'Kamera'], ['🧴', 'Krem'], ['🍹', 'Sharbat'], ['🌺', 'Gul'], ['🍍', 'Ananas'], ['🦩', 'Flamingo'], ['🐬', 'Delfin'], ['🎈', 'Shar'], ['🗝️', 'Kalit'], ['🧢', 'Kepka'], ['💎', 'Olmos'], ['🐳', 'Kit']],
    ['Bolalar xonasi', '🧸', ['🧸', 'Ayiqcha'], ['🚗', 'Mashina'], ['🚀', 'Raketa'], ['🎈', 'Shar'], ['⚽️', 'Toʻp'], ['🎨', 'Boʻyoq'], ['✏️', 'Qalam'], ['📚', 'Kitoblar'], ['🎲', 'Kubik'], ['🧩', 'Pazl'], ['🪁', 'Varrak'], ['🥁', 'Nogʻora'], ['🎸', 'Gitara'], ['🦖', 'Dinozavr'], ['🤖', 'Robot'], ['🚂', 'Poyezd'], ['🍭', 'Konfet'], ['🧦', 'Paypoq'], ['🎒', 'Ryukzak'], ['✂️', 'Qaychi'], ['⏰', 'Budilnik'], ['🐥', 'Joʻja'], ['🎁', 'Sovgʻa'], ['⭐️', 'Yulduz'], ['🔑', 'Kalit'], ['🐘', 'Fil']],
    ['Sehrli bogʻ', '🌳', ['🌻', 'Kungaboqar'], ['🌷', 'Lola'], ['🌹', 'Atirgul'], ['🦋', 'Kapalak'], ['🐞', 'Xonqizi'], ['🐝', 'Asalari'], ['🐌', 'Shilliq'], ['🍄', 'Qoʻziqorin'], ['🐸', 'Qurbaqa'], ['🐇', 'Quyon'], ['🦔', 'Tipratikan'], ['🐿️', 'Olmaxon'], ['🐦', 'Qush'], ['🍓', 'Qulupnay'], ['🍎', 'Olma'], ['🍐', 'Nok'], ['🌈', 'Kamalak'], ['🗝️', 'Kalit'], ['💍', 'Uzuk'], ['🍀', 'Beda'], ['🧤', 'Qoʻlqop'], ['🥕', 'Sabzi'], ['🌰', 'Kashtan'], ['🦉', 'Boyqush'], ['👒', 'Shlyapa'], ['🐛', 'Qurt']],
    ['Bayram dasturxoni', '🎉', ['🎂', 'Tort'], ['🧁', 'Keks'], ['🍰', 'Tort boʻlagi'], ['🍬', 'Konfet'], ['🍫', 'Shokolad'], ['🎁', 'Sovgʻa'], ['🎈', 'Shar'], ['🕯️', 'Sham'], ['🎀', 'Bantik'], ['🔔', 'Qoʻngʻiroq'], ['⭐️', 'Yulduz'], ['🍊', 'Mandarin'], ['🍇', 'Uzum'], ['🥜', 'Yongʻoq'], ['🍪', 'Pechenye'], ['🍩', 'Ponchik'], ['🧦', 'Paypoq'], ['❄️', 'Qor parcha'], ['📷', 'Kamera'], ['🎻', 'Skripka'], ['👑', 'Toj'], ['💌', 'Xat'], ['💐', 'Guldasta'], ['🍎', 'Olma'], ['🎤', 'Mikrofon'], ['🎩', 'Shlyapa']],
  ];

  function dice(seed, n) {
    let t = (seed + Math.imul(n + 1, 0x6d2b79f5)) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // items: [buyum raqami, x, y, kattaligi, burilishi]; find - topiladigan buyumlar o'rni (items dagi).
  function scene(seed, q) {
    let n = 0;
    const roll = (k) => Math.floor(dice(seed, n++) * k);
    const mix = (list) => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = roll(i + 1);
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    };
    const place = mix(SCENES.map((_, i) => i)); // hamma raund uchun bir xil tartib
    n = 100 + q * 5000;
    const at = place[q];
    const pool = mix(SCENES[at].slice(2).map((_, i) => i));
    const [cols, rows] = GRID[q];
    const [cw, ch] = [W / cols, H / rows];
    const cells = mix(Array.from({ length: cols * rows }, (_, i) => i));
    const what = Array(cells.length);
    cells.forEach((c, i) => (what[c] = i < FIND ? pool[i] : pool[FIND + ((i - FIND) % (pool.length - FIND))]));
    const items = what.map((a, c) => {
      const size = ch * (0.82 + roll(40) / 100);
      const x = (c % cols + 0.5) * cw + (roll(41) - 20) / 100 * cw;
      const y = (Math.floor(c / cols) + 0.5) * ch + (roll(41) - 20) / 100 * ch;
      const edge = size * 0.52;
      return [a, Math.round(Math.min(W - edge, Math.max(edge, x))), Math.round(Math.min(H - edge, Math.max(edge, y))), Math.round(size), roll(91) - 45];
    });
    return { at, title: SCENES[at][0], badge: SCENES[at][1], items, find: cells.slice(0, FIND), things: SCENES[at].slice(2) };
  }

  const api = { W, H, FIND, SCENES, ROUNDS: GRID.length, dice, scene };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.yashirinSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
