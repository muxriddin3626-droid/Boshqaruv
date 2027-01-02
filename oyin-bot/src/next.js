// "Keyingi oʻyin": oʻyin tugagach ekranda bitta tugma, odam menyuga qaytib oʻtirmaydi.
// Faqat tez oʻrganiladigan oʻyinlar, navbat bilan.
const KINDS = require('./davra');

const LIST = ['xokkey', 'kontra', 'avto', 'mushuk', 'meva', 'boks', 'yashirin', 'kafe', 'bomba', 'pufak', 'basket', 'penalti', 'tank', 'kubik', 'poyga', 'ilon', 'harf', 'shar'];

// /start bosgan yangi odam shulardan birini tanlaydi: eng koʻp oʻynaladiganlari.
const FIRST = { checkers: '⚫ Shashka', chess: '♟ Shaxmat', mafiya: '🕵️ Mafiya', xokkey: '🏒 Aeroxokkey' };

function after(kind) {
  const next = LIST[(LIST.indexOf(kind) + 1) % LIST.length];
  const { icon, name, sizes, usual } = KINDS[next];
  return { kind: next, icon, name, size: usual ?? sizes[0] };
}

module.exports = { LIST, FIRST, after };
