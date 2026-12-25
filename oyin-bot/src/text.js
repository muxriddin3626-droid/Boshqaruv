// Emoji ikki belgidan iborat: slice() uni o'rtasidan kesib qo'ysa, yarmini baza ham, Telegram ham qabul qilmaydi.
const whole = (text) => text.replace(/[\ud800-\udfff]/gu, ''); // u bilan faqat juftsiz yarimlar topiladi
const cut = (text, max) => whole(text.slice(0, max));

module.exports = { whole, cut };
