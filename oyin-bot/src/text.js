// Emoji ikki belgidan iborat: slice() uni o'rtasidan kesib qo'ysa, yarmini baza ham, Telegram ham qabul qilmaydi.
const whole = (text) => text.replace(/[\ud800-\udfff]/gu, ''); // u bilan faqat juftsiz yarimlar topiladi
const cut = (text, max) => whole(text.slice(0, max));

// Odam oʻzi tanlagan ism: faqat harflar (havola, raqam va ✅ 🤖 belgisi boʻlmasin). Yaramasa null.
function properName(text) {
  const name = String(text ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!/^\p{L}[\p{L} '`ʻʼ‘’-]{1,23}$/u.test(name) || /admin|moderator|админ/i.test(name)) return null;
  return name;
}

module.exports = { whole, cut, properName };
