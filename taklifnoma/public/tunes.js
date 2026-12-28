// Tayyor kuylar (music/<id>.mp3). «-asl» bilan tugaganlari boshqalarning yozuvi, ruxsati haqida README da;
// qolganlarini tools/make_music.py yasaydi. Dizaynga mosi themes.js dagi `music` da.
(function (root) {
  const TUNES = { 'nur-asl': "Oltin nur qo'shig'i", 'qirmizi-asl': "Qirmizi gul qo'shig'i", 'kino-asl': "Kino qo'shig'i", 'bantik-asl': "Bantik qo'shig'i", 'raqs-asl': "Raqs qo'shig'i", 'nafis-asl': "Nafis kapalak qo'shig'i", sahna: 'Sahna (torlar)', samarqand: 'Samarqand (nay va doira)', olmos: 'Olmos (arfa)', tolqin: "To'lqin (mayin ovoz)", zarb: 'Oltin zarb (zamonaviy)', ertak: 'Ertak (vals, musiqa qutichasi)', oydin: 'Oydin tun (nay)', bal: 'Bal valsi', alla: 'Alla (musiqa qutichasi)', bahor: 'Bahor (pianino)', nafis: 'Nafis (pianino va torlar)', raqs: 'Raqs (tungi vals)', favvora: 'Favvora (pianino va torlar)', oqqush: 'Oqqush (torlar, arfa va quticha)', dala: 'Dala (torlar va arfa)', kecha: 'Kecha (pianino va torlar)', umr: 'Umr (pianino va torlar)', baxmal: 'Baxmal (zamonaviy, chuqur bas)', ishq: 'Ishq (violonchel va pianino)', visol: 'Visol (pianino va torlar)', arfa: 'Arfa', pianino: 'Sokin pianino', vals: 'Vals', dutor: 'Dutor va doira', nay: 'Nay navosi', quticha: 'Musiqa qutichasi', qish: "Qo'ng'iroqchalar", tun: 'Tungi pianino' };
  if (typeof module !== 'undefined') module.exports = TUNES;
  else root.TUNES = TUNES;
})(this);
