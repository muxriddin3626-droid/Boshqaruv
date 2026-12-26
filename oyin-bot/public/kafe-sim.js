// "Kafe bekasi" hisobi: mijozlar, pishirish va choychaqa. Telefon va server bir xil yurgizadi.
// Vaqt - o'yin boshidan ms. Har bir bosish: [vaqt, taom raqami].
(function (root) {
  const TIME = 120000;
  // [pishish, kuyish (0 - kuymaydi)]
  const FOOD = [[2200, 0], [1500, 0], [3400, 5500], [2700, 5000], [1300, 0], [900, 0]];
  const NAMES = ['kofe', 'choy', 'somsa', 'ponchik', 'muzqaymoq', 'tort'];
  const SPOTS = 3;
  const [ITEM, LOST, EMPTY] = [5, 10, 900]; // har taom, ketib qolgan mijoz, keyingi mijozgacha

  function dice(seed, n) {
    let t = (seed + Math.imul(n + 1, 0x6d2b79f5)) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // k-mijoz hammada bir xil: nima so'raydi, qancha kutadi, ko'rinishi.
  function guest(seed, k) {
    const most = k < 3 ? 1 : k < 9 ? 2 : 3;
    const n = 1 + Math.floor(dice(seed, k * 10) * most);
    const need = Array.from({ length: n }, (_, j) => Math.floor(dice(seed, k * 10 + 1 + j) * FOOD.length));
    return { k, need, all: n, face: Math.floor(dice(seed, k * 10 + 5) * 8), long: Math.max(10500, 15000 - k * 160) + n * 3200 };
  }
  const make = (seed) => ({ seed, t: 0, next: 0, spots: Array(SPOTS).fill(null), free: [0, 1600, 4200], on: Array(FOOD.length).fill(-1), score: 0, served: 0, lost: 0, row: 0, taps: 0, news: [], count: 0 });
  function tell(s, ...what) {
    s.news.push([++s.count, ...what]);
    if (s.news.length > 8) s.news.shift();
  }
  // Shu paytgacha kelgan va kutib charchagan mijozlar, vaqt tartibida.
  function run(s, to) {
    const end = Math.min(to, TIME);
    for (;;) {
      let first = null;
      s.spots.forEach((g, i) => {
        const at = g ? g.at + g.long : s.free[i];
        if (at <= end && (!first || at < first.at)) first = { at, i };
      });
      if (!first) break;
      const { at, i } = first;
      if (s.spots[i]) {
        s.spots[i] = null;
        s.free[i] = at + EMPTY;
        s.lost++;
        s.row = 0;
        s.score = Math.max(0, s.score - LOST);
        tell(s, 'lost', i, -LOST);
      } else s.spots[i] = { ...guest(s.seed, s.next++), at };
    }
    s.t = Math.max(s.t, end);
  }
  function stage(s, a, now) {
    if (s.on[a] < 0) return 'idle';
    const [cook, burn] = FOOD[a];
    const gone = now - s.on[a];
    return gone < cook ? 'cook' : burn && gone > cook + burn ? 'burnt' : 'ready';
  }
  // Shu taomni kutayotganlardan eng shoshilinchi.
  function whom(s, a) {
    let best = -1;
    s.spots.forEach((g, i) => {
      if (g && g.need.includes(a) && (best < 0 || g.at + g.long < s.spots[best].at + s.spots[best].long)) best = i;
    });
    return best;
  }
  function tap(s, now, a) {
    run(s, now);
    s.taps++;
    const how = stage(s, a, now);
    if (how === 'idle') s.on[a] = now;
    else if (how === 'burnt') {
      s.on[a] = -1;
      tell(s, 'burnt', a, 0);
    } else if (how === 'ready') {
      const i = whom(s, a);
      if (i < 0) return;
      const g = s.spots[i];
      s.on[a] = -1;
      g.need.splice(g.need.indexOf(a), 1);
      let gain = ITEM;
      if (!g.need.length) {
        // Tez xizmat qilinsa, choychaqa ko'proq. Ketma-ket xursand mijozlar ham qo'shadi.
        gain += g.all * 6 + Math.round(12 * (1 - (now - g.at) / g.long)) + Math.min(5, s.row) * 2;
        s.row++;
        s.served++;
        s.spots[i] = null;
        s.free[i] = now + EMPTY;
        tell(s, 'happy', i, gain);
      } else tell(s, 'gave', i, gain);
      s.score += gain;
    }
  }

  const api = { TIME, FOOD, NAMES, SPOTS, dice, guest, make, run, stage, whom, tap };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.kafeSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
