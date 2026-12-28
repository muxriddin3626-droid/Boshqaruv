// Tayyor kuylar (music/<id>.mp3, tools/make_music.py yasaydi). Dizaynga mosi themes.js dagi `music` da.
(function (root) {
  const TUNES = { umr: 'Umr (pianino va torlar)', baxmal: 'Baxmal (zamonaviy, chuqur bas)', ishq: 'Ishq (violonchel va pianino)', visol: 'Visol (pianino va torlar)', arfa: 'Arfa', pianino: 'Sokin pianino', vals: 'Vals', dutor: 'Dutor va doira', nay: 'Nay navosi', quticha: 'Musiqa qutichasi', qish: "Qo'ng'iroqchalar", tun: 'Tungi pianino' };
  if (typeof module !== 'undefined') module.exports = TUNES;
  else root.TUNES = TUNES;
})(this);
