// Shashka (ruscha qoida) va shaxmat qoidalari. Server ham, brauzer ham shu fayldan oladi: uzoqdagi o'yinda har bir yurishni server tekshiradi.
// Katak: 0 = a8 (chap tepa) ... 63 = h1. Tomon: 0 oq (pastda), 1 qora. Yurish: kataklar ro'yxati { yol, ... }, yozuvi "c3d4" yoki "c3e5g7", piyoda yetsa "e7e8q".
(function (root) {
  const nom = (i) => 'abcdefgh'[i % 8] + (8 - (i >> 3));
  const yozuv = (m) => m.yol.map(nom).join('') + (m.f || '');
  const ich = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
  const tomon = (c) => (c === c.toUpperCase() ? 0 : 1); // bo'sh katak uchun chaqirilmaydi
  const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const TOGRI = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const OT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const takror = (s, k) => { const r = new Map(s.r); r.set(k, (r.get(k) || 0) + 1); return r; };
  const kalit = (s) => `${s.t.join('')}${s.n}${s.q || ''}${s.e ?? ''}`;

  // ---- Shashka: o - tosh, d - dama; oqlar katta harf ----
  const shashka = {
    boshi() {
      const t = Array(64).fill('.');
      for (let i = 0; i < 64; i++) if (((i >> 3) + i) % 2) { if (i < 24) t[i] = 'o'; else if (i >= 40) t[i] = 'O'; }
      const s = { t, n: 0, j: 0, r: new Map() };
      s.r.set(kalit(s), 1);
      return s;
    },
    yurishlar(s) {
      const { t, n } = s, urish = [], oddiy = [];
      const davom = (i, c, yol, olindi) => { // bitta toshning hamma urish yo'llari
        const x = i % 8, y = i >> 3, dama = c === 'D' || c === 'd';
        const topildi = [];
        for (const [dx, dy] of DIAG) {
          let a = x + dx, b = y + dy;
          while (dama && ich(a, b) && t[b * 8 + a] === '.') { a += dx; b += dy; }
          if (!ich(a, b)) continue;
          const q = b * 8 + a;
          if (t[q] === '.' || tomon(t[q]) === n || olindi.includes(q)) continue;
          const joylar = [];
          for (a += dx, b += dy; ich(a, b) && t[b * 8 + a] === '.'; a += dx, b += dy) { joylar.push(b * 8 + a); if (!dama) break; }
          const ish = joylar.map((j) => {
            const z = !dama && (j >> 3) === (n ? 7 : 0) ? (n ? 'd' : 'D') : c;
            return [j, z, davom(j, z, [...yol, j], [...olindi, q])];
          });
          const uzun = ish.filter((w) => w[2].length); // dama davom etib ura oladigan joyga tushishi shart
          for (const [j, z, w] of uzun.length ? uzun : ish) topildi.push(...(w.length ? w : [{ yol: [...yol, j], ol: [...olindi, q], z }]));
        }
        return topildi;
      };
      for (let i = 0; i < 64; i++) {
        const c = t[i];
        if (c === '.' || tomon(c) !== n) continue;
        t[i] = '.';
        urish.push(...davom(i, c, [i], []));
        t[i] = c;
        if (urish.length) continue;
        const dama = c === 'D' || c === 'd';
        for (const [dx, dy] of DIAG) {
          if (!dama && dy !== (n ? 1 : -1)) continue;
          for (let a = (i % 8) + dx, b = (i >> 3) + dy; ich(a, b) && t[b * 8 + a] === '.'; a += dx, b += dy) {
            oddiy.push({ yol: [i, b * 8 + a], ol: [], z: !dama && b === (n ? 7 : 0) ? (n ? 'd' : 'D') : c });
            if (!dama) break;
          }
        }
      }
      return urish.length ? urish : oddiy; // urish majburiy
    },
    qil(s, m, izsiz) {
      const t = s.t.slice(), c = t[m.yol[0]];
      t[m.yol[0]] = '.';
      for (const q of m.ol) t[q] = '.';
      t[m.yol.at(-1)] = m.z;
      const jim = !m.ol.length && (c === 'd' || c === 'D');
      const u = { t, n: 1 - s.n, j: jim ? s.j + 1 : 0 };
      if (!izsiz) u.r = jim ? takror(s, kalit(u)) : new Map([[kalit(u), 1]]);
      return u;
    },
    holat(s, Y = this.yurishlar(s)) {
      if (!Y.length) return { g: 1 - s.n, sabab: 'yurish' };
      if (s.j >= 30 || s.r.get(kalit(s)) >= 3) return { g: null, sabab: 'durang' };
      return null;
    },
    baho(s) { // oqlar foydasiga musbat
      let b = 0;
      for (let i = 0; i < 64; i++) {
        const c = s.t[i], y = i >> 3, x = i % 8;
        if (c === 'O') b += 100 + (7 - y) * 3 + (x > 1 && x < 6 ? 2 : 0) + (y === 7 ? 5 : 0);
        else if (c === 'o') b -= 100 + y * 3 + (x > 1 && x < 6 ? 2 : 0) + (y === 0 ? 5 : 0);
        else if (c === 'D') b += 320;
        else if (c === 'd') b -= 320;
      }
      return b;
    },
    zarb: (s, m) => m.ol.length,
  };

  // ---- Shaxmat: harflar odatdagidek (KQRBNP oq) ----
  const QIYMAT = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const urilgan = (t, i, kim) => { // i katakka kim tomon hujum qilyaptimi
    const x = i % 8, y = i >> 3;
    const bor = (a, b, hs) => { if (!ich(a, b)) return false; const c = t[b * 8 + a]; return c !== '.' && tomon(c) === kim && hs.includes(c.toLowerCase()); };
    const d = kim ? -1 : 1; // oq piyoda pastdan uradi
    if (bor(x - 1, y + d, 'p') || bor(x + 1, y + d, 'p')) return true;
    if (OT.some(([a, b]) => bor(x + a, y + b, 'n'))) return true;
    for (const [lar, hs] of [[DIAG, 'bq'], [TOGRI, 'rq']]) for (const [dx, dy] of lar) {
      if (bor(x + dx, y + dy, 'k')) return true;
      for (let a = x + dx, b = y + dy; ich(a, b); a += dx, b += dy) if (t[b * 8 + a] !== '.') { if (bor(a, b, hs)) return true; break; }
    }
    return false;
  };
  const shaxmat = {
    boshi() {
      const s = { t: [...`rnbqkbnrpppppppp${'.'.repeat(32)}PPPPPPPPRNBQKBNR`], n: 0, q: 'KQkq', e: null, j: 0, r: new Map() };
      s.r.set(kalit(s), 1);
      return s;
    },
    shoh: (s, n = s.n) => s.t.indexOf(n ? 'k' : 'K'),
    kish(s, n = s.n) { return urilgan(s.t, this.shoh(s, n), 1 - n); },
    xom(s) {
      const { t, n } = s, M = [];
      for (let i = 0; i < 64; i++) {
        const c = t[i];
        if (c === '.' || tomon(c) !== n) continue;
        const x = i % 8, y = i >> 3, h = c.toLowerCase();
        if (h === 'p') {
          const d = n ? 1 : -1, qosh = (j, e) => { if ((j >> 3) === (n ? 7 : 0)) for (const f of 'qrbn') M.push({ yol: [i, j], f }); else M.push({ yol: [i, j], e }); };
          if (t[i + 8 * d] === '.') { qosh(i + 8 * d); if (y === (n ? 1 : 6) && t[i + 16 * d] === '.') qosh(i + 16 * d); }
          for (const a of [-1, 1]) if (ich(x + a, y + d)) { const j = i + 8 * d + a; if (t[j] !== '.' ? tomon(t[j]) !== n : j === s.e) qosh(j, j === s.e); }
          continue;
        }
        const lar = h === 'n' ? OT : h === 'b' ? DIAG : h === 'r' ? TOGRI : [...DIAG, ...TOGRI];
        for (const [dx, dy] of lar) for (let a = x + dx, b = y + dy; ich(a, b); a += dx, b += dy) {
          const j = b * 8 + a;
          if (t[j] === '.' || tomon(t[j]) !== n) M.push({ yol: [i, j] });
          if (t[j] !== '.' || h === 'n' || h === 'k') break;
        }
        if (h === 'k') for (const [hq, r, bosh, yol] of [[n ? 'k' : 'K', i + 3, [i + 1, i + 2], [i, i + 1]], [n ? 'q' : 'Q', i - 4, [i - 1, i - 2, i - 3], [i, i - 1]]]) {
          if (s.q.includes(hq) && t[r] === (n ? 'r' : 'R') && bosh.every((j) => t[j] === '.') && !yol.some((j) => urilgan(t, j, 1 - n))) M.push({ yol: [i, hq.toLowerCase() === 'k' ? i + 2 : i - 2], r: 1 });
        }
      }
      return M;
    },
    yurishlar(s) { return this.xom(s).filter((m) => !this.kish(this.qil(s, m, true), s.n)); },
    qil(s, m, izsiz) {
      const t = s.t.slice(), [i, j] = m.yol, c = t[i], p = c.toLowerCase() === 'p';
      const jim = !p && t[j] === '.';
      t[j] = m.f ? (s.n ? m.f : m.f.toUpperCase()) : c;
      t[i] = '.';
      if (m.e) t[j + (s.n ? -8 : 8)] = '.';
      if (m.r) { const [a, b] = j > i ? [j + 1, j - 1] : [j - 2, j + 1]; t[b] = t[a]; t[a] = '.'; }
      let q = s.q;
      if (q) for (const [k, hs] of [[60, 'KQ'], [4, 'kq'], [63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (i === k || j === k) for (const h of hs) q = q.replace(h, '');
      const u = { t, n: 1 - s.n, q, e: null, j: jim ? s.j + 1 : 0 };
      if (p && Math.abs(i - j) === 16) { // yo'l-yo'lakay urish: faqat yonida raqib piyodasi bo'lsa
        const yon = [j - 1, j + 1].filter((k) => k >= 0 && k < 64 && k >> 3 === j >> 3);
        if (yon.some((k) => t[k] === (s.n ? 'P' : 'p'))) u.e = (i + j) / 2;
      }
      if (!izsiz) u.r = jim ? takror(s, kalit(u)) : new Map([[kalit(u), 1]]);
      return u;
    },
    holat(s, Y = this.yurishlar(s)) {
      if (!Y.length) return this.kish(s) ? { g: 1 - s.n, sabab: 'mot' } : { g: null, sabab: 'pat' };
      const kuch = s.t.filter((c) => c !== '.' && c.toLowerCase() !== 'k');
      if (!kuch.length || (kuch.length === 1 && /[nb]/i.test(kuch[0])) || s.j >= 100 || s.r.get(kalit(s)) >= 3) return { g: null, sabab: 'durang' };
      return null;
    },
    baho(s) {
      let b = 0;
      for (let i = 0; i < 64; i++) {
        const c = s.t[i];
        if (c === '.') continue;
        const n = tomon(c), h = c.toLowerCase(), x = i % 8, y = n ? i >> 3 : 7 - (i >> 3); // y: o'z chetidan uzoqligi
        const orta = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
        const k = QIYMAT[h] + (h === 'p' ? y * 4 + (x > 2 && x < 5 ? orta * 7 : 0) : h === 'n' || h === 'b' ? orta * 9 + (y ? 6 : 0) : h === 'k' ? (y < 2 && (x < 3 || x > 5) ? 22 : 0) : h === 'r' ? (y === 6 ? 15 : 0) : orta * 2);
        b += n ? -k : k;
      }
      return b;
    },
    zarb: (s, m) => (s.t[m.yol[1]] === '.' ? (m.e ? 100 : 0) : QIYMAT[s.t[m.yol[1]].toLowerCase()] * 10 - QIYMAT[s.t[m.yol[0]].toLowerCase()] + 1000) + (m.f === 'q' ? 9000 : 0),
  };

  const OYIN = { shashka, shaxmat };
  // Kompyuter: vaqt tugaguncha chuqurlashib qidiradi; yaqin baholi yurishlardan tasodifiy tanlaydi
  function oyla(nomi, s, ms = 350) {
    const O = OYIN[nomi], oxir = Date.now() + ms, TUGADI = {};
    let tugun = 0;
    const saf = (q, Y) => Y.map((m) => [O.zarb(q, m), m]).sort((a, b) => b[0] - a[0]);
    const izla = (q, chuq, a, b) => {
      if (!(++tugun & 127) && Date.now() > oxir) throw TUGADI;
      const Y = O.yurishlar(q);
      if (!Y.length) return nomi === 'shaxmat' && !O.kish(q) ? 0 : -50000 - chuq;
      let eng = -1e9;
      const jim = chuq <= 0;
      if (jim && !(nomi === 'shashka' && Y[0].ol.length)) { // sokin holatgacha faqat urishlar
        eng = O.baho(q) * (q.n ? -1 : 1);
        if (nomi === 'shashka' || eng >= b || chuq < -4) return eng;
        a = Math.max(a, eng);
      }
      for (const [z, m] of saf(q, Y)) {
        if (jim && !z) break;
        const v = -izla(O.qil(q, m, true), chuq - 1, -b, -a);
        if (v > eng) eng = v;
        if (v > a) a = v;
        if (a >= b) break;
      }
      return eng;
    };
    let R = saf(s, O.yurishlar(s)).map(([, m]) => [0, m]);
    if (R.length < 2) return R[0] && R[0][1];
    try {
      for (let c = 1; c < 12; c++) {
        const Z = [];
        let eng = -1e9;
        for (const [, m] of R) {
          const v = -izla(O.qil(s, m, true), c - 1, -1e9, -(eng - 13));
          Z.push([v, m]);
          eng = Math.max(eng, v);
        }
        R = Z.sort((a, b) => b[0] - a[0]);
        if (Math.abs(eng) > 40000) break;
      }
    } catch (e) { if (e !== TUGADI) throw e; }
    const yaqin = R.filter(([v]) => v > R[0][0] - 12);
    return yaqin[Math.floor(Math.random() * yaqin.length)][1];
  }
  // Yozilgan yurishlardan holatni tiklaydi. Xato yurish bo'lsa null
  function tikla(nomi, yozuvlar) {
    const O = OYIN[nomi];
    let s = O.boshi(), oxirgi = null;
    for (const y of yozuvlar) {
      oxirgi = O.yurishlar(s).find((m) => yozuv(m) === y);
      if (!oxirgi || O.holat(s)) return null;
      s = O.qil(s, oxirgi);
    }
    return { s, oxirgi };
  }
  const api = { OYIN, yozuv, nom, tomon, oyla, tikla };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Taxta = api;
})(typeof self !== 'undefined' ? self : this);
