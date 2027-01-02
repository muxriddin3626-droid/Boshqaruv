// "Mushukcha tarbiyasi" hisobi: mushukcha nima xohlashi va kayfiyati. Telefon va server bir xil yurgizadi.
// Vaqt - o'yin boshidan ms. Bosish: [vaqt, amal]. Amal 0-5 - nima berish, 6 - shu ishning bir qadami (silash, pufak yorish...).
(function (root) {
  const TIME = 90000;
  const NAMES = ['baliq', 'sut', 'hammom', 'oʻyin', 'silash', 'uyqu'];
  const STEPS = [4, 5, 6, 4, 8, 5]; // har ish necha qadam
  const STEP = 6;
  const [GAP, NEAR, LOCK] = [900, 60, 600]; // keyingi istakkacha, qadamlar orasi, adashganda kutish
  const [WRONG, LOST] = [3, 8];
  const GROW = [0, 5, 11, 18]; // nechta istak bajarilsa mushukcha bezak oladi

  function dice(seed, n) {
    let t = (seed + Math.imul(n + 1, 0x6d2b79f5)) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // k-istak hammada bir xil, ketma-ket takrorlanmaydi.
  function wish(seed, k) {
    let a = -1;
    for (let j = 0; j <= k; j++) a = a < 0 ? Math.floor(dice(seed, j) * 6) : (a + 1 + Math.floor(dice(seed, j) * 5)) % 6;
    return a;
  }
  const patience = (k) => Math.max(7000, 11000 - k * 170);
  const make = (seed) => ({ seed, t: 0, k: 0, a: wish(seed, 0), at: 400, on: false, left: 0, tap: 0, wait: 0, score: 0, happy: 0, lost: 0, row: 0, count: 0, news: [] });
  function tell(s, ...what) {
    s.news.push([++s.count, ...what]);
    if (s.news.length > 6) s.news.shift();
  }
  function next(s, now) {
    s.k++;
    s.a = wish(s.seed, s.k);
    s.at = now + GAP;
    s.on = false;
  }
  function run(s, to) {
    const end = Math.min(to, TIME);
    while (s.at + patience(s.k) <= end) {
      const at = s.at + patience(s.k);
      s.lost++;
      s.row = 0;
      s.score = Math.max(0, s.score - LOST);
      tell(s, 'lost', s.a, -LOST);
      next(s, at);
    }
    s.t = Math.max(s.t, end);
  }
  const level = (s) => GROW.filter((n) => s.happy >= n).length - 1;
  function tap(s, now, a) {
    run(s, now);
    if (now < s.at || now < s.wait) return;
    if (a !== STEP) {
      if (s.on) return;
      if (a === s.a) {
        s.on = true;
        s.left = STEPS[a];
        s.tap = now;
        tell(s, 'pick', a, 0);
      } else {
        s.row = 0;
        s.wait = now + LOCK;
        s.score = Math.max(0, s.score - WRONG);
        tell(s, 'wrong', a, -WRONG);
      }
      return;
    }
    if (!s.on || now - s.tap < NEAR) return;
    s.tap = now;
    if (--s.left) return;
    // Tez bajarilsa ko'proq, ketma-ket adashmaslik ham qo'shadi.
    const gain = 10 + Math.round(10 * (1 - (now - s.at) / patience(s.k))) + Math.min(5, s.row);
    const was = level(s);
    s.row++;
    s.happy++;
    s.score += gain;
    tell(s, level(s) > was ? 'grow' : 'happy', s.a, gain);
    next(s, now);
  }

  const api = { TIME, NAMES, STEPS, STEP, NEAR, GROW, dice, wish, patience, make, run, level, tap };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.mushukSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
