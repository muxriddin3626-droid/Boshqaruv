// So'zning o'zbekcha lotin harflarida o'qilishi (rus, yapon, koreys) va o'zbekcha so'zga o'xshashligi.
// Brauzerda ham (window.Reading), serverda ham (require) ishlaydi.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Reading = api;
})(typeof window !== 'undefined' ? window : globalThis, (root) => {
  // ---------- rus ----------
  const RU = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
    н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh',
    ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  const RU_VOWEL = /[аеёиоуыэюяъь]/;
  function ru(text) {
    const s = String(text).toLowerCase();
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === 'е' && (i === 0 || RU_VOWEL.test(s[i - 1]) || /[\s-]/.test(s[i - 1]))) out += 'ye';
      else out += Object.hasOwn(RU, c) ? RU[c] : c;
    }
    return out;
  }

  // ---------- yapon (kana → romaji) ----------
  const KANA_ROWS = [
    ['あいうえお', ['a', 'i', 'u', 'e', 'o']],
    ['かきくけこ', ['ka', 'ki', 'ku', 'ke', 'ko']],
    ['がぎぐげご', ['ga', 'gi', 'gu', 'ge', 'go']],
    ['さしすせそ', ['sa', 'shi', 'su', 'se', 'so']],
    ['ざじずぜぞ', ['za', 'ji', 'zu', 'ze', 'zo']],
    ['たちつてと', ['ta', 'chi', 'tsu', 'te', 'to']],
    ['だぢづでど', ['da', 'ji', 'zu', 'de', 'do']],
    ['なにぬねの', ['na', 'ni', 'nu', 'ne', 'no']],
    ['はひふへほ', ['ha', 'hi', 'fu', 'he', 'ho']],
    ['ばびぶべぼ', ['ba', 'bi', 'bu', 'be', 'bo']],
    ['ぱぴぷぺぽ', ['pa', 'pi', 'pu', 'pe', 'po']],
    ['まみむめも', ['ma', 'mi', 'mu', 'me', 'mo']],
    ['やゆよ', ['ya', 'yu', 'yo']],
    ['らりるれろ', ['ra', 'ri', 'ru', 're', 'ro']],
    ['わをん', ['wa', 'o', 'n']],
    ['ぁぃぅぇぉ', ['a', 'i', 'u', 'e', 'o']],
    ['ゔ', ['vu']],
  ];
  const KANA = {};
  for (const [chars, roms] of KANA_ROWS) [...chars].forEach((c, i) => (KANA[c] = roms[i]));
  const SMALL_Y = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
  const toHira = (c) => {
    const code = c.charCodeAt(0);
    return code >= 0x30a1 && code <= 0x30f6 ? String.fromCharCode(code - 0x60) : c;
  };
  function ja(text) {
    const s = [...String(text)].map(toHira);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      const next = s[i + 1];
      if (c === 'っ') {
        const r = next && KANA[next];
        if (r) out += r.startsWith('ch') ? 't' : r[0];
        continue;
      }
      if (c === 'ー') {
        out += out.slice(-1);
        continue;
      }
      let r = KANA[c];
      if (r === undefined) {
        out += c;
        continue;
      }
      if (next && SMALL_Y[next]) {
        const base = r === 'shi' ? 'sh' : r === 'chi' ? 'ch' : r === 'ji' ? 'j' : r.slice(0, -1) + 'y';
        r = base + SMALL_Y[next];
        i++;
      }
      if (c === 'ん' && next && /[あいうえおやゆよ]/.test(next)) r = "n'";
      out += r;
    }
    return out;
  }

  // ---------- koreys (brauzerda hangul.js'dan) ----------
  let hangul = null; // serverda hangul.js shu yerga ulanadi
  const useHangul = (h) => (hangul = h);
  function ko(text) {
    const H = hangul || root.Hangul;
    return H && H.translit ? H.translit(text) : '';
  }

  const READERS = { ru, ja, ko };
  const HAS = { ru: /[\u0400-\u04ff]/, ja: /[\u3040-\u30ff]/, ko: /[\uac00-\ud7a3]/ };

  // So'zning o'qilishi; lotin yozuvli tillar va o'qib bo'lmaydigan matn uchun ''.
  function reading(lang, text) {
    const f = READERS[lang];
    if (!f || !HAS[lang].test(text) || (lang === 'ja' && /[\u4e00-\u9fff]/.test(text))) return '';
    return f(text).replace(/\s+/g, ' ').trim();
  }

  // ---------- o'zbekchaga o'xshashlik ----------
  const ARTICLE = /^(der|die|das|the|to|a|an|le|la|l'|les|el|los|las|un|una|une)\s+/i;
  const FOLD = { ı: 'i', ü: 'u', ö: 'o', ş: 'sh', ç: 'ch', ğ: 'g', â: 'a', é: 'e', è: 'e', ê: 'e', á: 'a', í: 'i', ó: 'o', ú: 'u', ñ: 'n', ł: 'l', ą: 'o', ę: 'e', ś: 's', ź: 'z', ż: 'j', ć: 'ch', ń: 'n', ä: 'e', ß: 'ss', w: 'v', c: 'k', q: 'k', x: 'h' };
  function fold(s) {
    let t = String(s).toLowerCase().replace(ARTICLE, '').replace(/[’ʻʼ`]/g, "'");
    t = t.replace(/o'|g'/g, (m) => m[0]);
    t = [...t].map((c) => (Object.hasOwn(FOLD, c) ? FOLD[c] : c)).join('');
    // a/o va e/i ko'p almashinadi (kitap ~ kitob, bank ~ bank).
    return t.replace(/[^a-z]/g, '').replace(/o/g, 'a').replace(/i/g, 'e').replace(/(.)\1+/g, '$1');
  }
  function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  // So'z (yoki uning o'qilishi) tarjimadagi biror so'zga o'xshasa — o'sha o'zbekcha so'z.
  function cognate(lang, word, translation) {
    const src = fold(reading(lang, word) || word);
    if (src.length < 3) return '';
    const parts = String(translation).split(/[,;()/]|\s+/).map((x) => x.trim()).filter((x) => x.length >= 3);
    for (const p of parts) {
      const t = fold(p);
      if (t.length < 3) continue;
      const max = Math.max(src.length, t.length);
      const d = distance(src, t);
      if (src[0] !== t[0]) continue;
      if (d === 0 || (max >= 4 && d / max <= 0.3) || (t.length >= 4 && src.startsWith(t)) || (src.length >= 4 && t.startsWith(src))) return p;
    }
    return '';
  }

  return { reading, cognate, fold, distance, useHangul };
});
