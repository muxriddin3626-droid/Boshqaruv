// Bitta stolda bir necha kishi o'ynaydigan o'yinlar. Hammasi bir xil ko'rinishda:
//   start(id, n), waiting(s) - kim yurishi kerak, step(s) - bosqich raqami, legal(s, i) yoki ok(s, i, id),
//   apply(s, i, id), policy(s, i) - kompyuter, view(s, men), seat(s, i, tugadi, men), result(s) - first/safe/loser.
//   live: true - jonli o'yin: maydon limit(s) oralig'ida o'zi yuradi, odam steer(s, i, id) bilan boshqaradi, s.bots - robotlar joyi.
module.exports = {
  kubik: require('./kubik'),
  poyga: require('./poyga'),
  ilon: require('./ilon'),
  shar: require('./shar'),
  penalti: require('./penalti'),
  bilasan: require('./bilasan'),
  aybdor: require('./aybdor'),
  xona: require('./xona'),
  soz: require('./soz'),
  moda: require('./moda'),
  shirinlik: require('./shirinlik'),
  tort: require('./tort'),
  juft: require('./juft'),
  durak: require('./durak'),
  mafiya: require('./mafiya'),
  rang: require('./rang'),
  ludo: require('./ludo'),
  bilimdon: require('./bilimdon'),
  billiard: require('./billiard'),
  krokodil: require('./krokodil'),
  haqiqat: require('./haqiqat'),
};
